import { DealClient } from '@/components/deal-client';
import { fetchPublicDeals } from '@/lib/deal-server';
import type { DealPublic } from '@/lib/deal-types';

export const dynamic = 'force-dynamic';

export default async function DealsPage() {
  let deals: DealPublic[] = [];
  try {
    deals = await fetchPublicDeals(100);
  } catch {
    deals = [];
  }

  return <DealClient initialDeals={deals} />;
}
