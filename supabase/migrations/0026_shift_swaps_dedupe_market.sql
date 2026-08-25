-- BisiCab - Mükerrer pazar→değişim kayıtlarını temizle ve listing id geri yaz

-- Note içindeki #uuid ile market_listing_id boş olanları doldur
update public.shift_swaps s
set
  market_listing_id = (regexp_match(s.note, '#([0-9a-f-]{36})\s*$', 'i'))[1]::uuid,
  source = 'market'
where s.market_listing_id is null
  and s.note ~* '#([0-9a-f-]{36})\s*$'
  and (s.source = 'market' or s.note ~* '^Pazar\b');

-- Aynı listing için birden fazla kayıt varsa en eskisi kalsın
with ranked as (
  select
    id,
    row_number() over (
      partition by market_listing_id
      order by created_at asc, id asc
    ) as rn
  from public.shift_swaps
  where market_listing_id is not null
)
delete from public.shift_swaps s
using ranked r
where s.id = r.id
  and r.rn > 1;
