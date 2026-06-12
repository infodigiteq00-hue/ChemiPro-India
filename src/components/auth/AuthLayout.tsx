import { FlaskConical, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden bg-gradient-to-br from-primary via-primary to-blue-400 text-primary-foreground">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/30 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-white/20 blur-3xl" />
        </div>

        <div className="relative flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shadow-lg">
            <FlaskConical className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-2xl tracking-tight">ChemiPro India</span>
              <Sparkles className="h-5 w-5 opacity-90" />
            </div>
            <p className="text-sm text-primary-foreground/80">Order Fulfillment Dashboard</p>
          </div>
        </div>

        <div className="relative space-y-4 max-w-md">
          <h2 className="text-3xl font-bold leading-tight">
            Chemical supply chain, simplified.
          </h2>
          <p className="text-primary-foreground/85 text-lg leading-relaxed">
            Track orders, dispatches, pricing compliance, and client reorder forecasts in one place.
          </p>
        </div>

        <p className="relative text-sm text-primary-foreground/70">
          © {new Date().getFullYear()} ChemiPro India. Internal use only.
        </p>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 bg-background">
        <div className="lg:hidden flex items-center gap-3 mb-10">
          <div className="h-10 w-10 rounded-xl gradient-primary flex items-center justify-center shadow-lg">
            <FlaskConical className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg">ChemiPro India</span>
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md space-y-8 animate-slide-up">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>

          <div className="glass-effect rounded-2xl p-6 sm:p-8 shadow-sm">{children}</div>

          <p className="text-center text-xs text-muted-foreground">
            By continuing, you agree to use this application for authorized business purposes only.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AuthFooterLink({
  text,
  linkText,
  to,
}: {
  text: string;
  linkText: string;
  to: string;
}) {
  return (
    <p className="text-center text-sm text-muted-foreground">
      {text}{' '}
      <Link to={to} className="font-medium text-primary hover:underline underline-offset-4">
        {linkText}
      </Link>
    </p>
  );
}
