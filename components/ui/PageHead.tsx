import type { ReactNode } from "react";

/* The top of every inner page: one h1 with the highlighter reveal, and one
   line under it. No eyebrow (only three exist on the site, §4). */
export default function PageHead({ title, lede, children }: { title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head band">
      <h1 className="page-head__title" data-reveal>
        {title}
      </h1>
      {lede ? <p className="page-head__lede">{lede}</p> : null}
      {children}
    </header>
  );
}
