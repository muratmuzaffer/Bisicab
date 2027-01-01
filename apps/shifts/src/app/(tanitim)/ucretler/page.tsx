import type { Metadata } from 'next';
import { Article } from '@/components/article';
import { PRICING, calculateFare } from '@bisicab/shared';

export const metadata: Metadata = {
  title: 'Ücretler · BisiCab',
  description: 'BisiCab yolculuk ücreti nasıl hesaplanır? Başlangıç ücreti, kilometre ücreti ve örnekler.',
  alternates: { canonical: '/ucretler' },
};

const EXAMPLES_KM = [1, 2.5, 3, 4, 5];
const tl = (n: number) => `${n.toLocaleString('tr-TR')} TL`;
const km = (n: number) => `${n.toLocaleString('tr-TR')} km`;

export default function PricingPage() {
  const { FLAT_FEE, FLAT_DISTANCE_KM, PER_KM_FEE } = PRICING;
  return (
    <Article
      lead="Başlangıç ücreti"
      title={tl(FLAT_FEE)}
      intro={`İlk ${km(FLAT_DISTANCE_KM)} için ücret sabittir: ${tl(FLAT_FEE)}. Sonrasında her kilometre için ${tl(PER_KM_FEE)} eklenir.`}
    >
      <h2>Örnek yolculuklar</h2>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            <th className="py-2">Mesafe</th>
            <th className="py-2 text-right">Ücret</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {EXAMPLES_KM.map((d) => (
            <tr key={d} className="border-b border-border">
              <td className="py-3">{km(d)}</td>
              <td className="py-3 text-right font-bold">{tl(calculateFare(d).total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Hesap nasıl yapılıyor?</h2>
      <p>
        Açılış ücreti ayrıca alınmaz; {tl(FLAT_FEE)} içindedir. Örneğin 4 kilometrelik bir yolculukta
        ilk {km(FLAT_DISTANCE_KM)} için {tl(FLAT_FEE)}, kalan {km(4 - FLAT_DISTANCE_KM)} için{' '}
        {tl(calculateFare(4).distanceFee)} ödenir. Toplam {tl(calculateFare(4).total)} eder.
      </p>
      <h2>Binmeden önce</h2>
      <p>
        Ücretler değişebilir. Yola çıkmadan önce gideceğiniz yeri söyleyip güncel ücreti sürücüden
        teyit edin.
      </p>
    </Article>
  );
}
