import type { Metadata } from 'next';
import Link from 'next/link';
import { HatListesi } from '@/components/hat-listesi';
import { PageHero } from '@/components/page-hero';

export const metadata: Metadata = {
  title: 'Güzergâh: Alsancak Limanı – Konak Saat Kulesi · BisiCab',
  description:
    'BisiCab hattının geçtiği yerler: Alsancak Limanı, Gündoğdu Meydanı, Cumhuriyet Meydanı, Pasaport ve Konak Saat Kulesi.',
  alternates: { canonical: '/guzergah' },
};

export default function RoutePage() {
  return (
    <article className="mx-auto max-w-5xl">
      <PageHero
        variant="hero-tall"
        className="max-w-3xl"
        headline="Limandan Saat Kulesi’ne"
        note="Hat, İzmir’in iki eski merkezini sahilden birbirine bağlar. Kuzeyden güneye doğru, yolda karşınıza çıkacak yerler şunlar."
      />
      <div className="mt-10">
        <HatListesi />
      </div>
      <p className="mt-14 max-w-3xl text-muted-foreground">
        Hattın tamamını gitmek zorunda değilsiniz; ineceğiniz yeri sürücüyle konuşun. Kendi yolunuzun
        tutarını{' '}
        <Link href="/ucretler" className="font-semibold text-brand underline">
          ücretler sayfasında
        </Link>{' '}
        deneyebilirsiniz.
      </p>
    </article>
  );
}
