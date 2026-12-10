import Link from "next/link";
import type { ReactElement } from "react";
import PageHead from "@/components/ui/PageHead";
import type { LegalLink, LegalSection } from "@/lib/data/profile";
import { tidy } from "@/lib/text";

/* The privacy policy and the terms are the same document twice: a lead,
   then numbered sections of prose, sometimes with a list. Both render
   through here so they cannot drift apart.

   Links are held in the data as records (a label and an href), not as
   markup inside the sentence. The label is found in the paragraph and
   swapped for a real anchor; a label that is not in the prose simply does
   not render, and the sentence is still whole. */
type Piece = string | ReactElement;

function anchor(link: LegalLink) {
  const label = link.label.replace(/\s*[↗→]$/, "");
  return link.external ? (
    <a key={link.href} href={link.href} className="link link--inline" target="_blank" rel="noopener noreferrer">
      {label}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <a key={link.href} href={link.href} className="link link--inline">
      {label}
    </a>
  );
}

function withLinks(text: string, links: LegalLink[]): Piece[] {
  let parts: Piece[] = [text];
  for (const link of links) {
    parts = parts.flatMap((part): Piece[] => {
      if (typeof part !== "string") return [part];
      const at = part.indexOf(link.label);
      if (at === -1) return [part];
      return [part.slice(0, at), anchor(link), part.slice(at + link.label.length)].filter((piece) => piece !== "");
    });
  }
  return parts.map((part) => (typeof part === "string" ? tidy(part) : part));
}

type Props = {
  title: string;
  lead: string;
  updated: string;
  sections: LegalSection[];
  cross: { label: string; href: string };
};

/* Srinivasan wants the date this rebuild is merged. Until it is pinned at
   merge (LEGAL_PINNED in lib/data/profile.ts), that is the build's date. */
export default function LegalPage({ title, lead, updated, sections, cross }: Props) {
  return (
    <main id="main" tabIndex={-1} className="page page--legal" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead title={title} lede={tidy(lead)}>
          <p className="meta">Last updated: {updated}</p>
        </PageHead>
      </section>
      <section className="section band legal" data-theme="dark">
        <ol className="legal__list">
          {sections.map((section) => (
            <li key={section.heading} className="legal__item">
              <h2 className="legal__heading">{section.heading}</h2>
              <div className="legal__body">
                {section.paragraphs.slice(0, section.bullets ? 1 : undefined).map((p) => (
                  <p key={p}>{withLinks(p, section.links ?? [])}</p>
                ))}
                {section.bullets ? (
                  <ul className="legal__bullets">
                    {section.bullets.map((b) => (
                      <li key={b.text}>
                        {b.label ? <strong>{b.label.replace(/:$/, "")}: </strong> : null}
                        {tidy(b.text)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.bullets
                  ? section.paragraphs.slice(1).map((p) => <p key={p}>{withLinks(p, section.links ?? [])}</p>)
                  : null}
              </div>
            </li>
          ))}
        </ol>
        <p>
          <Link className="link" href={cross.href.endsWith("/") ? cross.href : `${cross.href}/`}>
            {cross.label.replace(/\s*[↗→]$/, "")}
          </Link>
        </p>
      </section>
    </main>
  );
}
