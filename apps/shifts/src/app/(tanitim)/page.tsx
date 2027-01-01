import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'BisiCab · Alsancak ile Konak arasında elektrikli fayton bisiklet',
  description:
    'İzmir sahilinde Alsancak Limanı ile Konak Saat Kulesi arasında çalışan elektrikli, fayton tipi bisikletler: güzergâh, ücretler ve gezi rehberi.',
  alternates: { canonical: '/' },
};

const STOPS = [
  ['Alsancak Limanı', 'Hattın kuzey ucu. Alsancak Garı ve Kıbrıs Şehitleri Caddesi yürüme mesafesinde.'],
  ['Gündoğdu Meydanı', 'Kordon’un en geniş çim alanı; gün batımını izlemek için sevilen bir nokta.'],
  ['Cumhuriyet Meydanı', 'Ortasında 1932’de açılan Atatürk Anıtı bulunur.'],
  ['Pasaport', 'Tarihi iskelesi ve deniz kenarındaki çay bahçeleriyle bilinir.'],
  ['Konak Saat Kulesi', 'Hattın güney ucu. Kemeraltı Çarşısı’nın girişi meydanın hemen arkasında.'],
] as const;

export default function LandingPage({
  searchParams,
}: {
  searchParams: { y?: string; m?: string };
}) {
  // Eski çizelge bağlantıları (/?y=2027&m=1) çalışmaya devam etsin.
  if (searchParams.y && searchParams.m) {
    redirect(`/cizelge?${new URLSearchParams({ y: searchParams.y, m: searchParams.m })}`);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHero
        variant="hero-tall"
        className="max-w-3xl"
        headline="Alsancak’tan Konak’a, deniz kenarından"
        note="BisiCab, İzmir sahilinde Alsancak Limanı ile Konak Saat Kulesi arasında yolcu taşıyan elektrikli, fayton tipi bir bisiklettir. Pedalı sürücü çevirir, siz körfezi seyredersiniz."
        actions={
          <>
            <Link href="/guzergah" className="btn-primary">
              Güzergâhı incele
            </Link>
            <Link href="/ucretler" className="btn-secondary">
              Ücretlere bak
            </Link>
          </>
        }
      />

      <section className="mt-16">
        <h2 className="text-2xl font-bold ">Yol boyunca</h2>
        <ol className="ml-2 mt-6 border-l-2 border-brand">
          {STOPS.map(([name, text]) => (
            <li key={name} className="relative py-4 pl-6 before:absolute before:-left-2 before:top-5 before:h-4 before:w-4 before:-translate-x-px before:rounded-full before:bg-foreground before:shadow-glow before:content-['']">
              <h3 className="font-bold">{name}</h3>
              <p className="mt-1 max-w-2xl leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold ">Neden bisiklet?</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Kordon, arabayla geçip gidilecek bir yer değil. Bisiklet yürümekten hızlı, arabadan
            yavaştır: meydanları, eski binaları ve vapurları görecek vaktiniz olur. Elektrik desteği
            sayesinde motor gürültüsü ve egzoz da yoktur. Uzun yürüyemeyenler için de sahili
            görmenin rahat bir yoludur.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-bold ">Gününüzü planlayın</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Sabah Kemeraltı’nda başlayıp öğleden sonra sahile çıkmak ya da gün batımını Kordon’da
            yakalamak mümkün.{' '}
            <Link href="/gezi-rehberi" className="font-semibold text-foreground underline">
              Gezi rehberinde
            </Link>{' '}
            hat üzerindeki yerleri ve yarım günlük iki rotayı anlattık. Aklınıza takılanlar için{' '}
            <Link href="/sss" className="font-semibold text-foreground underline">
              sık sorulanlara
            </Link>{' '}
            bakabilirsiniz.
          </p>
        </div>
      </section>
    </div>
  );
}
