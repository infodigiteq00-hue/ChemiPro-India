-- Custom signup OTP (not Supabase Auth magic link / confirm email)
-- Used by Edge Functions: send-signup-otp, verify-signup-otp

create table if not exists public.signup_otps (
  email text primary key,
  otp_hash text not null,
  full_name text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists signup_otps_expires_at_idx on public.signup_otps (expires_at);

alter table public.signup_otps enable row level security;
-- No client policies — only service role (Edge Functions) accesses this table.

create or replace function public.auth_user_exists(check_email text)
returns boolean
language sql
security definer
set search_path = auth, public
as $$
  select exists (
    select 1 from auth.users where lower(email) = lower(check_email)
  );
$$;

revoke all on function public.auth_user_exists(text) from public;
grant execute on function public.auth_user_exists(text) to service_role;
