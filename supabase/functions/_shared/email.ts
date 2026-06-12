/** OTP delivery — no Resend/Brevo. Optional free Gmail SMTP, else show code on signup screen. */

export type OtpDeliveryResult =
  | { method: 'smtp' }
  | { method: 'screen'; otp: string };

function buildMessage(fullName: string, otp: string) {
  const subject = 'Your ChemiPro India verification code';
  const text = `Hi ${fullName},\n\nYour ChemiPro India verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not sign up, ignore this message.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px;">
      <h2 style="color: #1e3a8a;">Verify your email</h2>
      <p>Hi ${fullName},</p>
      <p>Your verification code:</p>
      <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1e40af;">${otp}</p>
      <p style="color: #64748b; font-size: 14px;">Expires in 10 minutes.</p>
    </div>
  `;
  return { subject, text, html };
}

/** Raw SMTP (e.g. Gmail app password) — optional, no third-party email API. */
async function sendViaSmtp(
  to: string,
  fullName: string,
  otp: string
): Promise<void> {
  const host = Deno.env.get('SMTP_HOST');
  const user = Deno.env.get('SMTP_USER');
  const pass = Deno.env.get('SMTP_PASS');
  if (!host || !user || !pass) return;

  const port = Number(Deno.env.get('SMTP_PORT') ?? '587');
  const secure = Deno.env.get('SMTP_SECURE') === 'true';
  const from = Deno.env.get('SMTP_FROM') ?? user;
  const { subject, text, html } = buildMessage(fullName, otp);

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

export async function deliverOtpEmail(
  to: string,
  otp: string,
  fullName: string
): Promise<OtpDeliveryResult> {
  if (isSmtpConfigured()) {
    try {
      await sendViaSmtp(to, fullName, otp);
      return { method: 'smtp' };
    } catch (err) {
      console.error('SMTP send failed, falling back to on-screen OTP:', err);
    }
  }

  // No email platform — OTP is shown on the signup page for this session only
  return { method: 'screen', otp };
}
