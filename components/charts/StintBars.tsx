import type { CSSProperties } from "react";
import { percent, r1 } from "@/lib/charts/scale";

/* Horizontal 100% stacked bars, one row per category (a year), drawn at
   build time (a server component: no client JavaScript).

   Each bar is an <svg> with no viewBox, so the segments are laid out in
   percentages while the 4 px corners, the 2 px gaps (a stroke in the
   surface colour, as between tyre stints) and the labels keep their real
   pixel size at every width. Every segment carries a native <title>
   ("2026 · Python · 52%") and brightens on hover (CSS). Segments are told
   apart by their labels, never by colour alone: a tint per name, fixed in
   the order the names first appear, so a name keeps its tint every year. */

export type StintRow = { label: string; parts: { name: string; share: number }[] };

type Props = {
  id: string;
  title: string;
  desc: string;
  rows: StintRow[];
  /** Names that always take the faintest tint (e.g. "Other"). */
  rest?: string;
};

/* How much of the text colour is mixed over the background, per rank. */
const TINTS = [92, 62, 42, 28, 16];
/* A label is drawn inside a segment only when it has room. */
const LABEL_MIN = 0.14;

export default function StintBars({ id, title, desc, rows, rest = "Other" }: Props) {
  const names = [...new Set(rows.flatMap((r) => r.parts.map((p) => p.name)).filter((n) => n !== rest))];
  const tint = (name: string) => (name === rest ? TINTS[TINTS.length - 1] : TINTS[Math.min(names.indexOf(name), TINTS.length - 2)]);

  return (
    <div className="stints" role="img" aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`}>
      <p id={`${id}-t`} hidden>
        {title}
      </p>
      <p id={`${id}-d`} hidden>
        {desc}
      </p>
      {rows.map((row) => {
        let at = 0;
        return (
          <div key={row.label} className="stints__row">
            <span className="stints__label">{row.label}</span>
            <svg className="stints__bar" width="100%" height="28" aria-hidden="true">
              {row.parts.map((p) => {
                const from = at;
                at += p.share;
                const t = tint(p.name);
                return (
                  <g key={p.name} className="stints__seg" style={{ "--tint": `${t}%` } as CSSProperties}>
                    <rect x={`${r1(from * 100)}%`} y="0" width={`${r1(p.share * 100)}%`} height="28" rx="4" />
                    {p.share >= LABEL_MIN ? (
                      <text x={`${r1((from + p.share / 2) * 100)}%`} y="14" className={t > 50 ? "stints__name stints__name--dark" : "stints__name"}>
                        {p.name}
                      </text>
                    ) : null}
                    <title>{`${row.label} · ${p.name} · ${percent(p.share)}`}</title>
                  </g>
                );
              })}
            </svg>
          </div>
        );
      })}
    </div>
  );
}
