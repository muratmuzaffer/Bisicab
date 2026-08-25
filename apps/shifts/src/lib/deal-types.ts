export type DealStatus = 'open' | 'closed';

export interface DealRequest {
  id: string;
  dealId: string;
  requesterName: string;
  productUrl: string;
  address: string;
  note: string | null;
  createdAt: string;
}

/** Herkese açık talep özeti — içerik (link/adres) yok. */
export interface DealRequestPublic {
  id: string;
  dealId: string;
  requesterName: string;
  createdAt: string;
}

export interface Deal {
  id: string;
  title: string;
  storeName: string;
  discountLabel: string;
  description: string | null;
  storeUrl: string | null;
  createdByName: string;
  status: DealStatus;
  createdAt: string;
  requests: DealRequest[];
}

/** API / UI için: taleplerde sadece isim. */
export interface DealPublic {
  id: string;
  title: string;
  storeName: string;
  discountLabel: string;
  description: string | null;
  storeUrl: string | null;
  createdByName: string;
  status: DealStatus;
  createdAt: string;
  requestCount: number;
  requesters: DealRequestPublic[];
}

export interface CreateDealInput {
  title: string;
  storeName: string;
  discountLabel: string;
  description?: string | null;
  storeUrl?: string | null;
  createdByName: string;
}

export interface CreateDealRequestInput {
  requesterName: string;
  productUrl: string;
  address: string;
  note?: string | null;
}

/** Admin: tam talep + fırsat özeti. */
export interface AdminDealRequestRow {
  requestId: string;
  dealId: string;
  requesterName: string;
  productUrl: string;
  address: string;
  note: string | null;
  createdAt: string;
  dealTitle: string;
  storeName: string;
  discountLabel: string;
  dealStatus: DealStatus;
}
