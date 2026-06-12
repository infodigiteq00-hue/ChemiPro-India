import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthFooterLink, AuthLayout } from '@/components/auth/AuthLayout';
import { OtpVerificationForm } from '@/components/auth/OtpVerificationForm';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { requestSignupOtp, verifySignupOtpAndSignIn } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';

type Step = 'details' | 'otp';

const MIN_PASSWORD_LENGTH = 6;

const Signup = () => {
  const navigate = useNavigate();
  const { session, isReady } = useAuth();

  const [step, setStep] = useState<Step>('details');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpPreview, setOtpPreview] = useState<string | null>(null);

  useEffect(() => {
    if (isReady && session) {
      navigate('/', { replace: true });
    }
  }, [isReady, session, navigate]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await requestSignupOtp(trimmedEmail, trimmedName);
      setFullName(trimmedName);
      setEmail(trimmedEmail);
      setOtpPreview(result.otpPreview ?? null);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (otp: string) => {
    await verifySignupOtpAndSignIn(email, otp, password, fullName);
    navigate('/', { replace: true });
  };

  if (!isReady || session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  return (
    <AuthLayout
      title={step === 'details' ? 'Create your account' : 'Verify your email'}
      subtitle={
        step === 'details'
          ? 'Set your password, then we will send a one-time code to verify your email.'
          : 'Enter the code we sent. After this, you can sign in anytime with email and password.'
      }
    >
      {step === 'details' ? (
        <form onSubmit={handleSendOtp} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              type="text"
              autoComplete="name"
              placeholder="Rahul Sharma"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isSubmitting}
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Work email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full h-11 gradient-primary text-primary-foreground hover:opacity-90"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending code…
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" />
                Create account
              </>
            )}
          </Button>

          <AuthFooterLink text="Already have an account?" linkText="Sign in" to="/login" />
        </form>
      ) : (
        <OtpVerificationForm
          email={email}
          otpPreview={otpPreview}
          onBack={() => {
            setStep('details');
            setError(null);
            setOtpPreview(null);
          }}
          onVerify={handleVerifyOtp}
          onResend={async () => {
            const result = await requestSignupOtp(email, fullName);
            setOtpPreview(result.otpPreview ?? null);
          }}
          submitLabel="Verify & continue"
          backLabel="Back to signup"
        />
      )}
    </AuthLayout>
  );
};

export default Signup;
