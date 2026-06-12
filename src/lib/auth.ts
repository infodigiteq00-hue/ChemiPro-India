import { AuthError, FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

function toAuthError(error: unknown): Error {
  if (error instanceof AuthError) {
    const msg = error.message.toLowerCase();

    if (msg.includes('invalid login credentials')) {
      return new Error('Invalid email or password. Please try again.');
    }

    if (msg.includes('email not confirmed')) {
      return new Error('Please complete email verification before signing in.');
    }

    return new Error(error.message);
  }
  if (error instanceof Error) return error;
  return new Error('Something went wrong. Please try again.');
}

export type SignupOtpResult = {
  success?: boolean;
  error?: string;
  delivery?: 'screen' | 'smtp';
  otpPreview?: string;
};

async function invokeAuthFunction<T extends { error?: string; success?: boolean }>(
  name: string,
  body: Record<string, unknown>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      try {
        const payload = await error.context.json();
        throw new Error(payload.error ?? error.message);
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== error.message) {
          throw parseErr;
        }
        throw new Error(error.message);
      }
    }
    throw new Error(error.message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data as T;
}

/** Request signup OTP — delivered via optional SMTP or shown on screen (no Resend/Brevo). */
export async function requestSignupOtp(email: string, fullName: string): Promise<SignupOtpResult> {
  return invokeAuthFunction<SignupOtpResult>('send-signup-otp', {
    email: email.trim().toLowerCase(),
    fullName: fullName.trim(),
  });
}

/** Verify OTP, create account (email marked verified), and sign in with password. */
export async function verifySignupOtpAndSignIn(
  email: string,
  otp: string,
  password: string,
  fullName: string
) {
  const normalizedEmail = email.trim().toLowerCase();

  await invokeAuthFunction('verify-signup-otp', {
    email: normalizedEmail,
    otp,
    password,
    fullName: fullName.trim(),
  });

  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (signInError) throw toAuthError(signInError);
  return signInData.session;
}

export async function signInWithPassword(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw toAuthError(error);
  return data.session;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw toAuthError(error);
}
