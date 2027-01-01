import type { ReactNode } from 'react';

/** Tanıtım sayfalarının ortak yazı düzeni. */
export function Article({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{intro}</p>
      <div className="mt-8 space-y-4 leading-relaxed [&_a]:font-semibold [&_a]:underline [&_h2]:pt-6 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}
