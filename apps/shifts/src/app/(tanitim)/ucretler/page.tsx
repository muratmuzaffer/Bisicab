import type { Metadata } from 'next';
import { Article } from '@/components/article';
import { UcretHesapla } from '@/components/ucret-hesapla';
import { PRICING, calculateFare } from '@bisicab/shared';

export const metadata: Metadata = {
  title: 'Ücretler · BisiCab',
  description: 'BisiCab yolculuk ücreti nasıl hesaplanır? Mesafeyi seçin, taksimetrenin yazacağı tutarı görün.',
  alternates: { canonical: '/ucretler' },
};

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
      <UcretHesapla />
      <h2>Hesap nasıl yapılıyor?</h2>
      <p>
        Açılış ücreti ayrıca alınmaz; {tl(FLAT_FEE)} içindedir. Örneğin 4 kilometrelik bir yolculukta
        ilk {km(FLAT_DISTANCE_KM)} için {tl(FLAT_FEE)}, kalan {km(4 - FLAT_DISTANCE_KM)} için{' '}
        {tl(calculateFare(4).distanceFee)} ödenir. Toplam {tl(calculateFare(4).total)} eder.
      </p>
      <h2>Yolculuk sırasında</h2>
      <p>
        Bisiklette taksimetre var: tutar ve gidilen mesafe yolculuk boyunca karşınızdaki ekranda yazar.
        Buradaki hesap yaklaşıktır, ödeyeceğiniz tutar taksimetrede yazandır.
      </p>
    </Article>
  );
}
