-- Karşılıksız alımda aynı gün boşaltılan kendi vardiyalar (kimseye aktarılmaz).
alter table public.shift_swaps
  add column if not exists vacated_shifts jsonb not null default '[]'::jsonb;

comment on column public.shift_swaps.vacated_shifts is
  'Karşılıksız alımda boşaltılan requester vardiyaları; çizelgeden düşülür';
