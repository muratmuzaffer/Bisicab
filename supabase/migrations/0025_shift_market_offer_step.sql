-- Teklifler aynı tutarda olamaz; her yeni teklif en az +50 ₺ olmalı.

create or replace function public.check_shift_market_offer()
returns trigger
language plpgsql
as $$
declare
  listing public.shift_market_listings;
  max_price numeric(10, 2);
  best_amount numeric(10, 2);
  min_next numeric(10, 2);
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

  if exists (
    select 1
    from public.shift_market_offers o
    where o.listing_id = new.listing_id
      and o.amount = new.amount
      and (tg_op = 'INSERT' or o.id is distinct from new.id)
  ) then
    raise exception 'Bu tutarda teklif zaten var';
  end if;

  select max(o.amount) into best_amount
  from public.shift_market_offers o
  where o.listing_id = new.listing_id
    and (tg_op = 'INSERT' or o.id is distinct from new.id);

  if best_amount is not null then
    min_next := best_amount + 50;
    if new.amount < min_next then
      raise exception 'Yeni teklif en az % TL olmalı (+50)', min_next;
    end if;
  end if;

  if lower(btrim(new.bidder_name)) = lower(btrim(listing.seller_name)) then
    raise exception 'Kendi ilanınıza teklif veremezsiniz';
  end if;

  return new;
end;
$$;

comment on function public.check_shift_market_offer() is
  'Teklif: taban ≤ tutar ≤ tavan; aynı tutar yok; her artış en az +50 ₺.';
