import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function optionsResponse() {
  return new Response('ok', { headers: corsHeaders });
}

const MAX_ATTEMPTS = 5;

async function hashOtp(email: string, otp: string): Promise<string> {
  const secret = Deno.env.get('OTP_SECRET') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const payload = new TextEncoder().encode(`${email.toLowerCase()}:${otp}:${secret}`);
  const digest = await crypto.subtle.digest('SHA-256', payload);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();

  try {
    const { email, otp, password, fullName } = await req.json();

    if (!email || !otp || !password) {
      return jsonResponse({ error: 'Email, OTP, and password are required.' }, 400);
    }
    if (typeof otp !== 'string' || otp.length !== 6) {
      return jsonResponse({ error: 'OTP must be a 6-digit code.' }, 400);
    }
    if (typeof password !== 'string' || password.length < 6) {
      return jsonResponse({ error: 'Password must be at least 6 characters.' }, 400);
    }

    const normalizedEmail = email.trim().toLowerCase();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: row, error: fetchError } = await supabase
      .from('signup_otps')
      .select('*')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!row) {
      return jsonResponse({ error: 'No verification pending for this email. Request a new code.' }, 400);
    }

    if (new Date(row.expires_at) < new Date()) {
      await supabase.from('signup_otps').delete().eq('email', normalizedEmail);
      return jsonResponse({ error: 'Code expired. Please request a new one.' }, 400);
    }

    if (row.attempts >= MAX_ATTEMPTS) {
      await supabase.from('signup_otps').delete().eq('email', normalizedEmail);
      return jsonResponse({ error: 'Too many attempts. Please request a new code.' }, 400);
    }

    const expectedHash = await hashOtp(normalizedEmail, otp);
    if (expectedHash !== row.otp_hash) {
      await supabase
        .from('signup_otps')
        .update({ attempts: row.attempts + 1 })
        .eq('email', normalizedEmail);
      return jsonResponse({ error: 'Invalid verification code.' }, 400);
    }

    const displayName = (fullName?.trim() || row.full_name) as string;

    const { error: createError } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: displayName },
    });

    if (createError) {
      if (createError.message.toLowerCase().includes('already')) {
        return jsonResponse({ error: 'This email is already registered. Please sign in instead.' }, 409);
      }
      throw createError;
    }

    await supabase.from('signup_otps').delete().eq('email', normalizedEmail);

    return jsonResponse({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Verification failed.';
    return jsonResponse({ error: message }, 500);
  }
});
