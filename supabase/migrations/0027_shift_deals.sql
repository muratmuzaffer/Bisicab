-- BisiCab - Sürücü fırsatları (indirim / uygun ürün) ve talepler

create table if not exists public.shift_deals (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  store_name       text not null,
  discount_label   text not null,
  description      text,
  store_url        text,
  created_by_name  text not null,
  status           text not null default 'open',
  created_at       timestamptz not null default now(),
  constraint shift_deals_status_check check (status in ('open', 'closed'))
);

create table if not exists public.shift_deal_requests (
  id               uuid primary key default gen_random_uuid(),
  deal_id          uuid not null references public.shift_deals(id) on delete cascade,
  requester_name   text not null,
  product_url      text not null,
  address          text not null,
  note             text,
  created_at       timestamptz not null default now()
);

comment on table public.shift_deals is 'BisiCab sürücü fırsatları (indirim / uygun ürün ilanları).';
comment on table public.shift_deal_requests is 'Fırsat talepleri — ürün linki ve adres yalnızca admin görünür.';

create index if not exists shift_deals_created_at_idx on public.shift_deals (created_at desc);
create index if not exists shift_deal_requests_deal_idx on public.shift_deal_requests (deal_id);
create index if not exists shift_deal_requests_created_at_idx on public.shift_deal_requests (created_at desc);

alter table public.shift_deals enable row level security;
alter table public.shift_deal_requests enable row level security;

-- Servis rolü / API yazar; anon okuma politikası yok (API service key ile okur).
drop policy if exists shift_deals_service_all on public.shift_deals;
create policy shift_deals_service_all on public.shift_deals
  for all
  using (true)
  with check (true);

drop policy if exists shift_deal_requests_service_all on public.shift_deal_requests;
create policy shift_deal_requests_service_all on public.shift_deal_requests
  for all
  using (true)
  with check (true);

-- Seed: iki başlangıç fırsatı
insert into public.shift_deals (
  id, title, store_name, discount_label, description, store_url, created_by_name, status, created_at
) values
  (
    'a1111111-1111-4111-8111-111111111111',
    'Zara’da sürücü indirimi',
    'Zara',
    '%15',
    'BisiCab sürücüleri için Zara alışverişlerinde %15 indirim. Beğendiğiniz ürünün linkini ve teslimat adresinizi gönderin.',
    'https://www.zara.com/tr/',
    'BisiCab',
    'open',
    '2026-08-01T10:00:00Z'
  ),
  (
    'a2222222-2222-4222-8222-222222222222',
    'Seçili ürünlerde uygun fiyat',
    'Trendyol',
    'Uygun fiyat',
    'Sürücüler için uygun fiyatlı ürün desteği. Ürün linkini ve adresinizi iletin; talep admin’e düşer.',
    'https://www.trendyol.com/',
    'BisiCab',
    'open',
    '2026-08-01T10:05:00Z'
  )
on conflict (id) do nothing;
