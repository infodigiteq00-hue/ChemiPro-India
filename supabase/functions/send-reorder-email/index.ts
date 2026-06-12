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

function buildHtml(body: string) {
  const escaped = body
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');
  return `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1e293b">${escaped}</div>`;
}

async function sendViaSmtp(to: string, subject: string, text: string, html: string): Promise<boolean> {
  const host = Deno.env.get('SMTP_HOST');
  const user = Deno.env.get('SMTP_USER');
  const pass = Deno.env.get('SMTP_PASS');
  if (!host || !user || !pass) return false;

  const port = Number(Deno.env.get('SMTP_PORT') ?? '587');
  const secure = Deno.env.get('SMTP_SECURE') === 'true';
  const from = Deno.env.get('SMTP_FROM') ?? user;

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

  return true;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse({ error: 'You must be signed in to send emails.' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return jsonResponse({ error: 'Invalid session. Please sign in again.' }, 401);
    }

    const { to, subject, body, clientName } = await req.json();

    if (!to || typeof to !== 'string' || !to.includes('@')) {
      return jsonResponse({ error: 'A valid recipient email is required.' }, 400);
    }
    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return jsonResponse({ error: 'Email subject is required.' }, 400);
    }
    if (!body || typeof body !== 'string' || !body.trim()) {
      return jsonResponse({ error: 'Email body is required.' }, 400);
    }

    const recipient = to.trim().toLowerCase();
    const emailSubject = subject.trim();
    const emailBody = body.trim();
    const html = buildHtml(emailBody);

    const sent = await sendViaSmtp(recipient, emailSubject, emailBody, html);
    if (!sent) {
      return jsonResponse(
        {
          error:
            'SMTP is not configured. Add SMTP_HOST, SMTP_USER, SMTP_PASS (and optionally SMTP_PORT, SMTP_SECURE, SMTP_FROM) as Edge Function secrets.',
        },
        503
      );
    }

    if (clientName && typeof clientName === 'string') {
      const admin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );
      await admin
        .from('clients')
        .update({ contact_email: recipient })
        .eq('name', clientName.trim());
    }

    return jsonResponse({ success: true, delivery: 'smtp' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not send email.';
    console.error('send-reorder-email error:', err);
    return jsonResponse({ error: message }, 500);
  }
});
