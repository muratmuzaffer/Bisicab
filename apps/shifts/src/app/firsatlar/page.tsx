import { hasDriverAccess } from '@/lib/driver-access';
import { DealClient } from '@/components/deal-client';
import { fetchPublicDeals } from '@/lib/deal-server';
import type { DealPublic } from '@/lib/deal-types';

export const dynamic = 'force-dynamic';

export default async function DealsPage() {
  // Giriş yoksa veri hiç gönderilmez; giriş ekranını DriverIdentityProvider gösterir.
  if (!(await hasDriverAccess())) return null;

  let deals: DealPublic[] = [];
  try {
    deals = await fetchPublicDeals(100);
  } catch {
    deals = [];
  }

  return <DealClient initialDeals={deals} />;
}
