import type { Metadata } from 'next';
import Link from 'next/link';
import { Article } from '@/components/article';

export const metadata: Metadata = {
  title: 'Hakkında · BisiCab',
  description: 'Bu site ne işe yarar, içinde neler var ve reklamlar nerede gösterilir?',
  alternates: { canonical: '/hakkinda' },
};

export default function AboutPage() {
  return (
    <Article
      title="Bu site hakkında"
      intro="Site iki işe yarar: BisiCab hattını merak edenlere bilgi vermek ve sürücülerin vardiyalarını takip etmesini kolaylaştırmak."
    >
      <h2>Ziyaretçiler için</h2>
      <p>
        <Link href="/guzergah">Güzergâh</Link>, <Link href="/ucretler">ücretler</Link> ve{' '}
        <Link href="/gezi-rehberi">gezi rehberi</Link> sayfaları herkese açıktır. Amacımız, Alsancak ile
        Konak arasındaki sahili gezmek isteyenlere işe yarar, kısa ve doğru bilgi vermek.
      </p>
      <h2>Sürücüler için</h2>
      <p>
        Aylık çizelge, vardiya değişimi ve pazar bölümleri yalnızca sürücüler içindir; telefon ve parola
        ile girilir.
      </p>
      <h2>Reklamlar</h2>
      <p>
        Herkese açık sayfalarda reklam gösterilebilir. Sürücü bölümünde reklam yoktur. Çerezler ve
        tercihleriniz için <Link href="/gizlilik">gizlilik sayfasına</Link> bakın.
      </p>
    </Article>
  );
}
