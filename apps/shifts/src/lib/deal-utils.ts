import type {
  CreateDealInput,
  CreateDealRequestInput,
  Deal,
  DealPublic,
  DealRequestPublic,
} from './deal-types';

export function toPublicDeal(deal: Deal): DealPublic {
  const requesters: DealRequestPublic[] = [...deal.requests]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((request) => ({
      id: request.id,
      dealId: request.dealId,
      requesterName: request.requesterName,
      createdAt: request.createdAt,
    }));

  return {
    id: deal.id,
    title: deal.title,
    storeName: deal.storeName,
    discountLabel: deal.discountLabel,
    description: deal.description,
    storeUrl: deal.storeUrl,
    createdByName: deal.createdByName,
    status: deal.status,
    createdAt: deal.createdAt,
    requestCount: deal.requests.length,
    requesters,
  };
}

export function validateDealInput(input: CreateDealInput): string | null {
  if (!input.createdByName?.trim()) return 'İsminizi seçin';
  if (!input.title?.trim()) return 'Fırsat başlığı gerekli';
  if (!input.storeName?.trim()) return 'Mağaza / marka adı gerekli';
  if (!input.discountLabel?.trim()) return 'İndirim bilgisi gerekli (örn. %15)';
  if (input.title.trim().length > 120) return 'Başlık çok uzun';
  if (input.storeName.trim().length > 80) return 'Mağaza adı çok uzun';
  if (input.discountLabel.trim().length > 40) return 'İndirim metni çok uzun';
  if (input.description && input.description.trim().length > 500) {
    return 'Açıklama çok uzun';
  }
  if (input.storeUrl?.trim()) {
    try {
      const url = new URL(input.storeUrl.trim());
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return 'Mağaza linki http(s) olmalı';
      }
    } catch {
      return 'Mağaza linki geçersiz';
    }
  }
  return null;
}

export function validateDealRequestInput(input: CreateDealRequestInput): string | null {
  if (!input.requesterName?.trim()) return 'İsminizi seçin';
  if (!input.productUrl?.trim()) return 'Ürün linki gerekli';
  if (!input.address?.trim()) return 'Teslimat adresi gerekli';
  if (input.address.trim().length < 10) return 'Adres daha ayrıntılı olmalı';
  if (input.address.trim().length > 400) return 'Adres çok uzun';
  if (input.note && input.note.trim().length > 300) return 'Not çok uzun';
  try {
    const url = new URL(input.productUrl.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return 'Ürün linki http(s) olmalı';
    }
  } catch {
    return 'Ürün linki geçersiz';
  }
  return null;
}
