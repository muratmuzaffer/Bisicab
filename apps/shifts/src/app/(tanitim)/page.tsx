import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { Yolculuk } from '@/components/yolculuk';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'BisiCab · Alsancak ile Konak arasında elektrikli fayton bisiklet',
  description:
    'İzmir sahilinde Alsancak Limanı ile Konak Saat Kulesi arasında çalışan elektrikli, fayton tipi bisikletler: güzergâh, ücretler ve gezi rehberi.',
  alternates: { canonical: '/' },
};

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

      <section className="mt-14">
        <h2 className="text-2xl font-bold">Bir durak seçin, yola çıkalım</h2>
        <p className="mb-6 mt-2 text-muted-foreground">
          Bisiklet limanda bekliyor. Gitmek istediğiniz durağa dokunun, taksimetre yol boyunca işlesin.
        </p>
        <Yolculuk />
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
