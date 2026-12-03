import { ROLE_HISTORY } from "@/lib/data/experience";

/* The end of section 6 (§10): out of the visor into the onboard view, then
   the season so far as one drawn line with three stops (uniform
   connectedness, §14). HomeMotion draws the line with scroll; without it
   the line is simply there.

   The cockpit is a static SVG frame on both paths for now. On the 3D path
   the brief wants a Theatre camera move through an onboard scene; that
   needs the fitted helmet and is a Part B task. */
const grl = ROLE_HISTORY.find((e) => e.company === "Granite River Labs");

const STOPS = [
  { label: "Madras Institute of Technology, 2017–21", note: "B.E. Electronics & Communication" },
  { label: "Granite River Labs, 2021–23", note: grl?.recognition ? `DevOps Engineer. ${grl.recognition[0].toUpperCase()}${grl.recognition.slice(1)}.` : "DevOps Engineer" },
  { label: "Thomson Reuters, 2023–now", note: "DevOps Engineer, then Site Reliability & AI Engineer from Jul 2026." },
];

export default function Season() {
  return (
    <section className="season section" data-theme="dark" aria-labelledby="season-title">
      <svg className="season__cockpit" viewBox="0 0 1200 300" fill="none" aria-hidden="true" data-placeholder="cockpit">
        <path d="M0 300V190c120-60 300-96 600-96s480 36 600 96v110" stroke="currentColor" strokeWidth="1.5" />
        <path d="M600 94v70M520 300c0-60 36-108 80-136 44 28 80 76 80 136" stroke="currentColor" strokeWidth="1.5" />
        <rect x="470" y="230" width="260" height="70" rx="24" stroke="currentColor" strokeWidth="1.5" />
        <path d="M60 170h90v36H60zM1050 170h90v36h-90z" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <h2 className="season__title" id="season-title" data-reveal>
        The season so far.
      </h2>
      <div className="season__track">
        <svg className="season__line" viewBox="0 0 1000 120" fill="none" aria-hidden="true" data-draw="">
          <path d="M8 96C120 96 150 28 280 28s150 68 250 68 130-72 240-72 120 40 222 40" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <ol className="season__stops">
          {STOPS.map((stop) => (
            <li key={stop.label} className="season__stop">
              <span className="season__dot" aria-hidden="true" />
              <p className="season__label">{stop.label}</p>
              <p className="season__note">{stop.note}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
