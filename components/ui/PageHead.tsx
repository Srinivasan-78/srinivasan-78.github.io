import type { ReactNode } from "react";

/* The top of every inner page: one h1 with the highlighter reveal, and one
   line under it. No eyebrow (only three exist on the site, §4).

   `art`: a picture beside the oversized title on wide screens (a livery
   helmet render, or the calendar's track), decorative and behind the type
   where they meet. Under 1024 px the title takes the width: a helmet leans
   in from the top right edge, dimmed, with the title over its chin, and the
   track stands above the title (app/pages.css, .page-head__art). */
export default function PageHead({
  title,
  lede,
  art,
  children,
}: {
  title: ReactNode;
  lede?: ReactNode;
  art?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={art ? "page-head page-head--art band" : "page-head band"}>
      <h1 className="page-head__title" data-reveal>
        {title}
      </h1>
      {lede ? <p className="page-head__lede">{lede}</p> : null}
      {children}
      {art ? (
        <div className="page-head__art" aria-hidden="true">
          {art}
        </div>
      ) : null}
    </header>
  );
}
