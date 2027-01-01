-- BisiCab Shifts - Sürücü telefon + OTP + parola kimlik doğrulama

create table if not exists public.shift_driver_accounts (
  id              uuid primary key default gen_random_uuid(),
  phone           text not null unique,
  driver_name     text not null,
  password_hash   text,
  is_active       boolean not null default true,
  password_set_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.shift_driver_otps (
  id           uuid primary key default gen_random_uuid(),
  phone        text not null,
  code_hash    text not null,
  purpose      text not null,
  expires_at   timestamptz not null,
  consumed_at  timestamptz,
  created_at   timestamptz not null default now(),
  constraint shift_driver_otps_purpose_check check (purpose in ('register', 'reset'))
);

comment on table public.shift_driver_accounts is 'Admin tarafından telefon ↔ çizelge adı bağlanan sürücü hesapları.';
comment on table public.shift_driver_otps is 'Netgsm OTP kodları (hash); tek kullanımlık.';

create index if not exists shift_driver_accounts_name_idx
  on public.shift_driver_accounts (driver_name);

create index if not exists shift_driver_otps_phone_created_idx
  on public.shift_driver_otps (phone, created_at desc);

alter table public.shift_driver_accounts enable row level security;
alter table public.shift_driver_otps enable row level security;

drop policy if exists shift_driver_accounts_service_all on public.shift_driver_accounts;
create policy shift_driver_accounts_service_all on public.shift_driver_accounts
  for all using (true) with check (true);

drop policy if exists shift_driver_otps_service_all on public.shift_driver_otps;
create policy shift_driver_otps_service_all on public.shift_driver_otps
  for all using (true) with check (true);
