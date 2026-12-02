import * as tanitim from './tanitim.mjs';
import * as ogrenciIndirimi from './ogrenci-indirimi.mjs';
import * as etkinlik from './etkinlik.mjs';
import * as endustriGunleri from './endustri-gunleri.mjs';

export const templates = Object.fromEntries(
  [endustriGunleri, tanitim, ogrenciIndirimi, etkinlik].map((t) => [t.meta.id, t]),
);

export function getTemplate(id) {
  const t = templates[id];
  if (!t) throw new Error(`Şablon bulunamadı: ${id}. Seçenekler: ${Object.keys(templates).join(', ')}`);
  return t;
}
