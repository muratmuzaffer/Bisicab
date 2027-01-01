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

/** Mesaj satırı için: off-route durak adına "(Durak Dışı)" ekler. Excel'e yazılmaz. */
export function formatStopForMessage(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  if (isOnRouteStop(trimmed)) return trimmed;
  return `${trimmed} (Durak Dışı)`;
}
