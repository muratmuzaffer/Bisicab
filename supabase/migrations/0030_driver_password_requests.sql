-- Sürücü şifre talepleri (giriş ekranı “Şifrem yok”)
-- Hesap olmasa bile telefon numarası admin paneline düşer.

create table if not exists public.shift_driver_password_requests (
  id           uuid primary key default gen_random_uuid(),
  phone        text not null,
  driver_name  text,
  status       text not null default 'open',
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz,
  constraint shift_driver_password_requests_status_check
    check (status in ('open', 'resolved'))
);

comment on table public.shift_driver_password_requests is
  'Giriş ekranından gelen şifre talepleri; admin görür, parola belirleyip iletir.';

create index if not exists shift_driver_password_requests_status_created_idx
  on public.shift_driver_password_requests (status, created_at desc);

create index if not exists shift_driver_password_requests_phone_idx
  on public.shift_driver_password_requests (phone);

alter table public.shift_driver_password_requests enable row level security;

drop policy if exists shift_driver_password_requests_service_all
  on public.shift_driver_password_requests;
create policy shift_driver_password_requests_service_all
  on public.shift_driver_password_requests
  for all using (true) with check (true);
