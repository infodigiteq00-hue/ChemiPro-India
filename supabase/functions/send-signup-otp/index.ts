import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const OTP_TTL_MS = 10 * 60 * 1000;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function optionsResponse() {
  return new Response('ok', { headers: corsHeaders });
}

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function hashOtp(email: string, otp: string): Promise<string> {
  const secret = Deno.env.get('OTP_SECRET') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const payload = new TextEncoder().encode(`${email.toLowerCase()}:${otp}:${secret}`);
  const digest = await crypto.subtle.digest('SHA-256', payload);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function otpExpiresAt(): string {
  return new Date(Date.now() + OTP_TTL_MS).toISOString();
}

function buildEmail(fullName: string, otp: string) {
  return {
    subject: 'Your ChemiPro India verification code',
    text: `Hi ${fullName},\n\nYour verification code is: ${otp}\n\nExpires in 10 minutes.`,
    html: `<div style="font-family:Arial,sans-serif"><h2>Verify your email</h2><p>Hi ${fullName},</p><p style="font-size:32px;font-weight:bold;letter-spacing:8px">${otp}</p><p>Expires in 10 minutes.</p></div>`,
  };
}

async function sendViaSmtp(to: string, fullName: string, otp: string): Promise<void> {
  const host = Deno.env.get('SMTP_HOST');
  const user = Deno.env.get('SMTP_USER');
  const pass = Deno.env.get('SMTP_PASS');
  if (!host || !user || !pass) return;

  const port = Number(Deno.env.get('SMTP_PORT') ?? '587');
  const secure = Deno.env.get('SMTP_SECURE') === 'true';
  const from = Deno.env.get('SMTP_FROM') ?? user;
  const { subject, text, html } = buildEmail(fullName, otp);

  const { default: nodemailer } = await import('npm:nodemailer@6.9.16');
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `ChemiPro India <${from}>`,
    to,
    subject,
    text,
    html,
  });
}

function isSmtpConfigured(): boolean {
  return Boolean(
    Deno.env.get('SMTP_HOST') && Deno.env.get('SMTP_USER') && Deno.env.get('SMTP_PASS')
  );
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();

  try {
    const { email, fullName } = await req.json();

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return jsonResponse({ error: 'Valid email is required.' }, 400);
    }
    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      return jsonResponse({ error: 'Full name is required.' }, 400);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: exists, error: existsError } = await supabase.rpc('auth_user_exists', {
      check_email: normalizedEmail,
    });
    if (existsError) throw existsError;
    if (exists) {
      return jsonResponse({ error: 'This email is already registered. Please sign in instead.' }, 409);
    }

    const otp = generateOtp();
    const otpHash = await hashOtp(normalizedEmail, otp);

    const { error: upsertError } = await supabase.from('signup_otps').upsert(
      {
        email: normalizedEmail,
        otp_hash: otpHash,
        full_name: trimmedName,
        expires_at: otpExpiresAt(),
        attempts: 0,
      },
      { onConflict: 'email' }
    );
    if (upsertError) throw upsertError;

    let delivery: 'smtp' | 'screen' = 'screen';

    if (isSmtpConfigured()) {
      try {
        await sendViaSmtp(normalizedEmail, trimmedName, otp);
        delivery = 'smtp';
      } catch (err) {
        console.error('SMTP failed, showing OTP on screen:', err);
      }
    }

    if (delivery === 'screen') {
      return jsonResponse({ success: true, delivery: 'screen', otpPreview: otp });
    }

    return jsonResponse({ success: true, delivery: 'smtp' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not send verification code.';
    return jsonResponse({ error: message }, 500);
  }
});
