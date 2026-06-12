-- Optional contact email for client reorder reminders
alter table public.clients
  add column if not exists contact_email text;

create index if not exists clients_contact_email_idx
  on public.clients (contact_email)
  where contact_email is not null;
