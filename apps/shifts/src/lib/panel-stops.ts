export interface PanelStop {
  id: string;
  name: string;
  emojis: string;
  /** true = ana güzergah; mesajda "(Durak Dışı)" yazılmaz */
  onRoute?: boolean;
  quick?: boolean;
}

/**
 * Sıra: Liman Kapısı → … → Saat Kulesi
 * onRoute (Liman, Vasıf Çınar, Lozan, Montrö, Basmane) hariç tümü mesajda "(Durak Dışı)".
 * Excel: Liman/Vasıf/Lozan/Montrö/Basmane + Alsancak İskele + Konak → BİNİŞ/İNİŞ
 *   (yalnızca 2 noktalı doğrudan yolculukta).
 * Ara durak varsa veya hub dışı durak varsa → GÜZERGAH DIŞI (İNİŞ boş).
 */
export const PANEL_STOPS: PanelStop[] = [
  { id: 'liman-kapisi', name: 'Liman Kapısı', emojis: '🚪⚓🏙️' },
  { id: 'liman', name: 'Liman', emojis: '⚓🚢🌊', onRoute: true },
  { id: 'alsancak-iskele', name: 'Alsancak İskele', emojis: '🚢🌊🏙️', quick: true },
  { id: 'gundogdu', name: 'Gündoğdu Meydanı', emojis: '🌅🏛️📍' },
  { id: 'kordon', name: 'Kordon Turu', emojis: '🌊🚶☕' },
  { id: 'ordu-evi', name: 'Ordu Evi', emojis: '🏛️🌳📍' },
  { id: 'gul-sokak', name: 'Gül Sokak', emojis: '🌹🚶🏙️' },
  { id: 'vasif-cinar', name: 'Vasıf Çınar', emojis: '🌳📍🏙️', onRoute: true, quick: true },
  { id: 'cumhuriyet', name: 'Cumhuriyet Meydanı', emojis: '🏛️📍🌳' },
  { id: 'sevgi-yolu', name: 'Sevgi Yolu Girişi', emojis: '💚🚶🌳' },
  { id: 'fuar-evlendirme', name: 'Fuar Evlendirme Dairesi', emojis: '💒🌳🏛️' },
  { id: 'lozan', name: 'Lozan', emojis: '🌳🗿🚶', onRoute: true },
  { id: 'kulturpark', name: 'Kültürpark Turu', emojis: '🎡🌳🎠' },
  { id: 'montro', name: 'Montrö', emojis: '⛲🏙️🌿', onRoute: true },
  { id: 'basmane', name: 'Basmane', emojis: '🚂🏙️☕', onRoute: true },
  { id: 'pasaport', name: 'Pasaport İskelesi', emojis: '⛵🏛️🌉' },
  { id: 'konak-pier', name: 'Konak Pier', emojis: '🛍️🌊☕' },
  { id: 'konak-iskele', name: 'Konak İskele', emojis: '⛴️🕌💧', quick: true },
  { id: 'saat-kulesi', name: 'Saat Kulesi', emojis: '🕰️🕌🕊️' },
];

export const PANEL_FARE_TRY = 150;
export const PANEL_MAX_PASSENGERS = 3;

export function findStopByName(name: string): PanelStop | undefined {
  const n = name.trim().toLocaleLowerCase('tr');
  return PANEL_STOPS.find((s) => s.name.toLocaleLowerCase('tr') === n);
}

/** Ana güzergah durakları: Liman, Vasıf Çınar, Lozan, Montrö, Basmane */
export function isOnRouteStop(name: string): boolean {
  const stop = findStopByName(name);
  if (stop) return Boolean(stop.onRoute);
  const n = name.trim().toLocaleLowerCase('tr');
  return ['liman', 'vasıf çınar', 'lozan', 'montrö', 'basmane'].includes(n);
}

/**
 * Excel BİNİŞ / GÜZERGAH DIŞI için kısaltma:
 * Konak İskele / Konak Pier → "Konak"; Alsancak İskele aynen kalır.
 */
export function excelStopLabel(name: string): string {
  const n = name.trim().toLocaleLowerCase('tr');
  if (n === 'konak iskele' || n === 'konak pier' || n === 'konak') return 'Konak';
  return name.trim();
}

/**
 * Excel’de BİNİŞ / İNİŞ sayılan duraklar:
 * ana güzergah + Alsancak İskele + Konak (İskele/Pier).
 * Mesajdaki "(Durak Dışı)" bundan bağımsızdır.
 */
export function isExcelRouteStop(name: string): boolean {
  if (isOnRouteStop(name)) return true;
  const n = name.trim().toLocaleLowerCase('tr');
  return (
    n === 'alsancak iskele' ||
    n === 'konak' ||
    n === 'konak iskele' ||
    n === 'konak pier'
  );
}

/**
 * Güzergah dışı mı?
 * - Araya herhangi bir durak eklendiyse (hub olsa bile) → evet
 * - veya listede Excel hub’ı olmayan bir durak varsa → evet
 * Biniş/iniş hub olsa bile ara durak → GÜZERGAH DIŞI sütunu dolu, İNİŞ boş.
 */
export function isOffRouteTrip(stops: string[]): boolean {
  const cleaned = stops.map((s) => s.trim()).filter(Boolean);
  if (cleaned.length > 2) return true;
  return cleaned.some((s) => !isExcelRouteStop(s));
}

/** Mesaj satırı için: off-route durak adına "(Durak Dışı)" ekler. Excel'e yazılmaz. */
export function formatStopForMessage(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  if (isOnRouteStop(trimmed)) return trimmed;
  return `${trimmed} (Durak Dışı)`;
}

/** Excel GÜZERGAH DIŞI: hub etiketleriyle düz metin yol (Durak Dışı yok). */
export function plainRoutePath(stops: string[]): string {
  return stops
    .map((s) => excelStopLabel(s))
    .filter(Boolean)
    .join(' - ');
}

export function shouldStoreRoutePath(stops: string[]): boolean {
  return isOffRouteTrip(stops);
}

/** Excel satırı: güzergah dışıysa BİNİŞ hub, İNİŞ boş, GÜZERGAH DIŞI dolu. */
export function excelBoardingColumns(row: {
  boardingStop: string;
  alightingStop: string;
  viaStops?: string[] | null;
  offRoute?: string | null;
}): { boarding: string; alighting: string; offRoute: string } {
  const stops = [
    row.boardingStop,
    ...(row.viaStops ?? []),
    row.alightingStop,
  ]
    .map((s) => s?.trim())
    .filter(Boolean) as string[];

  const offStored = row.offRoute?.trim() || '';
  // Duraklara göre yeniden hesapla (eski kayıtlarda yanlış off_route olsa bile)
  const offTrip = isOffRouteTrip(stops);

  if (!offTrip) {
    return {
      boarding: excelStopLabel(row.boardingStop),
      alighting: excelStopLabel(row.alightingStop),
      offRoute: '',
    };
  }

  return {
    boarding: excelStopLabel(row.boardingStop),
    alighting: '',
    offRoute: offStored || plainRoutePath(stops),
  };
}

/** Kayıttan durak id listesi (düzenleme formu için). */
export function stopIdsFromBoarding(row: {
  boardingStop: string;
  alightingStop: string;
  offRoute?: string | null;
}): string[] {
  const labels =
    row.offRoute && row.offRoute.includes(' - ')
      ? row.offRoute.split(/\s*-\s*/).map((s) => s.trim()).filter(Boolean)
      : [row.boardingStop, row.alightingStop];

  const ids = labels
    .map((label) => {
      const n = label.toLocaleLowerCase('tr');
      if (n === 'konak') return 'konak-iskele';
      const exact = findStopByName(label);
      if (exact) return exact.id;
      const byExcel = PANEL_STOPS.find(
        (s) => excelStopLabel(s.name).toLocaleLowerCase('tr') === n
      );
      return byExcel?.id ?? null;
    })
    .filter((id): id is string => Boolean(id));

  if (ids.length >= 2) return ids;

  const boarding = findStopByName(row.boardingStop)?.id;
  const alighting = findStopByName(row.alightingStop)?.id;
  return [boarding, alighting].filter((id): id is string => Boolean(id));
}
