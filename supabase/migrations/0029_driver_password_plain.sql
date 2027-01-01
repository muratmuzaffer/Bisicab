-- Admin'in sürücü parolalarını görebilmesi + şifre talebi bayrağı
-- Not: password_plain yalnızca admin API üzerinden okunmalı (uygulama katmanı).

alter table public.shift_driver_accounts
  add column if not exists password_plain text;

alter table public.shift_driver_accounts
  add column if not exists password_requested_at timestamptz;

comment on column public.shift_driver_accounts.password_plain is
  'Admin görünümü için düz parola; oluşturma/sıfırlamada güncellenir.';
comment on column public.shift_driver_accounts.password_requested_at is
  'Sürücü şifre talebinde bulunduğunda set edilir; admin ilettikten sonra temizlenir.';
