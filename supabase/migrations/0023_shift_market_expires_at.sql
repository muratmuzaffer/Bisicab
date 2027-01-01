-- BisiCab - İlan panoda kalma süresi (satıcı belirler)

alter table public.shift_market_listings
  add column if not exists expires_at timestamptz;

comment on column public.shift_market_listings.expires_at is
  'İlanın panoda açık kalacağı son an; dolunca son teklif satılır veya ilan kapanır. Yoksa vardiya başlangıcı kullanılır.';

create index if not exists shift_market_listings_expires_at_idx
  on public.shift_market_listings (expires_at)
  where status = 'open';
