-- Vardiya pazarı tavan fiyat: 4s = 1400 ₺, 8s = 2800 ₺

create or replace function public.check_shift_market_offer()
returns trigger
language plpgsql
as $$
declare
  listing public.shift_market_listings;
  max_price numeric(10, 2);
begin
  select * into listing
  from public.shift_market_listings
  where id = new.listing_id;

  if not found then
    raise exception 'İlan bulunamadı';
  end if;

  if listing.status <> 'open' then
    raise exception 'İlan artık teklife açık değil';
  end if;

  if new.amount < listing.min_price then
    raise exception 'Teklif en az % TL olmalı', listing.min_price;
  end if;

  max_price := case when listing.duration_hours = 4 then 1400 else 2800 end;

  if new.amount > max_price then
    raise exception 'Teklif en fazla % TL olabilir', max_price;
  end if;

  if lower(btrim(new.bidder_name)) = lower(btrim(listing.seller_name)) then
    raise exception 'Kendi ilanınıza teklif veremezsiniz';
  end if;

  return new;
end;
$$;

comment on function public.check_shift_market_offer() is
  'Teklif taban fiyatın altında ve tavanın (4s:1400 / 8s:2800) üstünde olamaz.';
