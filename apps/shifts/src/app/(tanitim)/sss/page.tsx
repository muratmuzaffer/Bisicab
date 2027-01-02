import type { Metadata } from 'next';
import { ChevronDown } from 'lucide-react';
import { Article } from '@/components/article';
import { PRICING, calculateFare } from '@bisicab/shared';

export const metadata: Metadata = {
  title: 'Sık sorulan sorular · BisiCab',
  description: 'BisiCab nedir, nereden nereye gider, ücreti nasıl hesaplanır? Sık sorulan sorular ve yanıtları.',
  alternates: { canonical: '/sss' },
};

const QA = [
  [
    'BisiCab nedir?',
    'Elektrik destekli, fayton tipi bir yolcu bisikletidir. Sürücü önde pedal çevirir, yolcular arkada oturur.',
  ],
  ['Nerede çalışıyor?', 'İzmir’de, Alsancak Limanı ile Konak Saat Kulesi arasındaki sahil hattında.'],
  [
    'Ücret nasıl hesaplanıyor?',
    `İlk ${PRICING.FLAT_DISTANCE_KM.toLocaleString('tr-TR')} kilometre için ${PRICING.FLAT_FEE} TL, sonraki her kilometre için ${PRICING.PER_KM_FEE} TL. 4 kilometrelik bir yolculuk ${calculateFare(4).total.toLocaleString('tr-TR')} TL tutar. Hesabı bisikletteki taksimetre yapar; tutarı yolculuk boyunca ekranda görürsünüz.`,
  ],
  [
    'Ayrıca açılış ücreti var mı?',
    `Hayır. Açılış, ${PRICING.FLAT_FEE} TL’lik başlangıç ücretinin içindedir.`,
  ],
  [
    'Hattın tamamını gitmek zorunda mıyım?',
    'Hayır. Hat üzerinde nerede inmek istediğinizi binerken sürücüye söyleyin.',
  ],
  [
    'Yağmurda çalışıyor mu?',
    'Kötü havada seferler değişebilir. Yağışlı veya çok rüzgârlı günlerde durumu sahildeki sürücülere sorun.',
  ],
  [
    'Bu siteden rezervasyon yapabilir miyim?',
    'Hayır, sitede rezervasyon yok. Site, hattı tanıtır ve sürücülerin kendi vardiyalarını görmesini sağlar.',
  ],
  [
    'Sürücüyüm, çizelgeme nasıl bakarım?',
    'Sağ üstteki “Sürücü girişi” düğmesine basın, telefonunuz ve parolanızla girin.',
  ],
] as const;

export default function FaqPage() {
  return (
    <Article title="Sık sorulan sorular" intro="Yolculuk, ücret ve site hakkında en çok merak edilenler.">
      <div className="space-y-2">
        {QA.map(([q, a], i) => (
          <details key={q} open={i === 0} className="card group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-4 [&::-webkit-details-marker]:hidden">
              <h2 className="!p-0 !text-base">{q}</h2>
              <ChevronDown
                aria-hidden
                className="h-6 w-6 shrink-0 text-brand transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="animate-fade-in px-4 pb-4 text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
    </Article>
  );
}
