import type { ReactNode } from 'react';
import { PageHero } from '@/components/page-hero';

/** Tanıtım sayfalarının ortak yazı düzeni. */
export function Article({
  title,
  lead,
  intro,
  children,
}: {
  title: string;
  lead?: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl">
      <PageHero variant="hero-tall" lead={lead} headline={title} note={intro} />
      <div className="mt-12 space-y-4 text-base [&_a]:font-semibold [&_a]:text-brand [&_a]:underline [&_h2]:pt-6 [&_h2]:text-lg [&_ul>li]:ml-6 [&_ul>li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}
