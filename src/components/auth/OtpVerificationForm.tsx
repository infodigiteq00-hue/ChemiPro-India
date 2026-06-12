import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';

interface OtpVerificationFormProps {
  email: string;
  onBack: () => void;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  otpPreview?: string | null;
  submitLabel?: string;
  backLabel?: string;
}

export function OtpVerificationForm({
  email,
  onBack,
  onVerify,
  onResend,
  otpPreview,
  submitLabel = 'Verify email',
  backLabel = 'Back',
}: OtpVerificationFormProps) {
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Please enter the 6-digit code from your email.');
      return;
    }

    setIsVerifying(true);
    setError(null);

    try {
      await onVerify(otp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired code. Please try again.');
      setOtp('');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setIsResending(true);
    setError(null);

    try {
      await onResend();
      setResendCooldown(60);
      setOtp('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend code. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <form onSubmit={handleVerify} className="space-y-6">
      <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-muted/30 p-4">
        <div className="mt-0.5 rounded-lg bg-primary/10 p-2">
          <Mail className="h-4 w-4 text-primary" />
        </div>
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-medium">Verify your email</p>
          <p className="text-sm text-muted-foreground break-all">
            {otpPreview ? (
              <>Verification code for <span className="font-medium text-foreground">{email}</span></>
            ) : (
              <>
                One-time code sent to{' '}
                <span className="font-medium text-foreground">{email}</span>
              </>
            )}
          </p>
        </div>
      </div>

      {otpPreview && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Your verification code
          </p>
          <p className="text-3xl font-bold tracking-[0.35em] text-primary tabular-nums">
            {otpPreview}
          </p>
          <p className="text-xs text-muted-foreground">
            Email delivery is not configured — use this code to verify.
          </p>
        </div>
      )}

      <div className="space-y-3">
        <label className="text-sm font-medium">Verification code</label>
        <div className="flex justify-center">
          <InputOTP maxLength={6} value={otp} onChange={setOtp} disabled={isVerifying}>
            <InputOTPGroup>
              {Array.from({ length: 6 }).map((_, i) => (
                <InputOTPSlot key={i} index={i} className="h-12 w-11 text-base" />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <p className="text-xs text-center text-muted-foreground">
          One-time verification only. Next time, sign in with your email and password.
        </p>
      </div>

      {error && (
        <p className="text-sm text-destructive text-center" role="alert">
          {error}
        </p>
      )}

      <Button
        type="submit"
        className="w-full gradient-primary text-primary-foreground hover:opacity-90"
        disabled={isVerifying || otp.length !== 6}
      >
        {isVerifying ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Verifying…
          </>
        ) : (
          submitLabel
        )}
      </Button>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </button>
        <button
          type="button"
          onClick={handleResend}
          disabled={isResending || resendCooldown > 0}
          className="text-primary font-medium hover:underline underline-offset-4 disabled:opacity-50 disabled:no-underline"
        >
          {isResending
            ? 'Sending…'
            : resendCooldown > 0
              ? `Resend in ${resendCooldown}s`
              : 'Resend code'}
        </button>
      </div>
    </form>
  );
}
