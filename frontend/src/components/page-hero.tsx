import type { ReactNode } from 'react';

export function PageHero({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="page-hero">
      <p className="eyebrow">KathaFit</p>
      <h1>{title}</h1>
      <div className="page-copy">{children}</div>
    </section>
  );
}
