-- Günlük biniş / yolculuk kayıtları (Bisicab panel)
create table if not exists public.shift_boardings (
  id              uuid primary key default gen_random_uuid(),
  trip_date       date not null,
  personnel_name  text not null,
  boarding_stop   text not null,
  alighting_stop  text not null,
  off_route       text,
  women           integer not null default 0,
  men             integer not null default 0,
  children        integer not null default 0,
  payment_method  text not null default 'ONAYLANDI',
  price_try       numeric(10,2) not null default 150,
  message_text    text not null default '',
  created_at      timestamptz not null default now()
);

comment on table public.shift_boardings is 'Panelden girilen günlük biniş kayıtları';

create index if not exists shift_boardings_trip_date_idx
  on public.shift_boardings (trip_date desc, created_at desc);

alter table public.shift_boardings enable row level security;

drop policy if exists shift_boardings_public_all on public.shift_boardings;
create policy shift_boardings_public_all
  on public.shift_boardings
  for all using (true) with check (true);
