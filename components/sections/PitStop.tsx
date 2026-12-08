"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/primitives/Icon";
import { PIPELINE_STEPS, RELEASE_FLOW, RELEASE_FLOW_CAPTION, RELEASE_FLOW_RETURN_PATH } from "@/lib/data/pipeline";
import { gsap, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { dismissOverlay, forgetOverlay, openOverlay } from "@/lib/shell/overlay";
import { useModal } from "@/lib/shell/useModal";
import { tidy } from "@/lib/text";

/* Section 7b (§10): the release flow as a pit-crew sequence. Six stops,
   Commit → Verify; each scroll step lights one stage and shows its note.
   After Verify, a return line draws back to Commit with the rollback text.

   Resting state (no JavaScript, reduced motion, phones before the scroll
   reaches it): every stage is lit and every note is shown.

   Tapping a stage opens its full description, tools and safety check
   (PIPELINE_STEPS) in a small dialog that owns one history entry, so Back
   closes it. Copy is the data's own, tidied; the health-gate conditions
   and the retry parameters are design parameters and stay (rule 2). */

const OVERLAY = "pit-detail";

export default function PitStop() {
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<number | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setupGsap();
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const stages = [...el.querySelectorAll<HTMLElement>(".pit__stage")];
      const back = el.querySelector<HTMLElement>(".pit__return");
      el.classList.add("is-live");
      stages[0]?.toggleAttribute("data-lit", true);
      /* Seven beats: one per stage, then the road back. */
      const beats = stages.length + 1;
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const beat = Math.min(beats - 1, Math.floor(self.progress * beats));
          stages.forEach((stage, i) => {
            stage.toggleAttribute("data-lit", i <= beat);
            stage.toggleAttribute("data-now", i === Math.min(beat, stages.length - 1));
          });
          const p = gsap.utils.clamp(0, 1, self.progress * beats - (beats - 1));
          back?.toggleAttribute("data-lit", p > 0);
          back?.style.setProperty("--back", p.toFixed(3));
        },
      });
      return () => {
        st.kill();
        el.classList.remove("is-live");
        stages.forEach((s) => {
          s.removeAttribute("data-lit");
          s.removeAttribute("data-now");
        });
        back?.removeAttribute("data-lit");
        back?.style.removeProperty("--back");
      };
    });
    return () => mm.revert();
  }, []);

  const open = useCallback((index: number) => {
    setDetail(index);
    openOverlay(OVERLAY, () => setDetail(null));
  }, []);
  const close = useCallback(() => dismissOverlay(OVERLAY), []);

  useEffect(() => () => forgetOverlay(OVERLAY), []);

  useModal(detail !== null, dialog, close, OVERLAY);

  const step = detail === null ? null : PIPELINE_STEPS[detail];

  return (
    <section className="pit section has-contours" data-theme="dark" ref={root} aria-labelledby="pit-title">
      <div className="pit__sticky">
        <header className="pit__head">
          <h2 className="pit__title" id="pit-title" data-reveal>
            Pit stop.
          </h2>
          <p className="pit__sub">How I ship: six stops, every one checked, and the same road back if anything fails.</p>
        </header>
        <ol className="pit__stages">
          {RELEASE_FLOW.map((stage, i) => (
            <li key={stage.label} className="pit__stage">
              <button
                type="button"
                className="pit__btn"
                aria-haspopup="dialog"
                onClick={() => open(i)}
              >
                <span className="pit__n">{String(i + 1).padStart(2, "0")}</span>
                <span className="pit__label">{stage.label}</span>
                <span className="sr-only">: open the full stage</span>
              </button>
              {stage.note ? <p className="pit__note">{tidy(stage.note)}</p> : null}
            </li>
          ))}
        </ol>
        <div className="pit__return">
          <span className="pit__road" aria-hidden="true" />
          <p className="pit__back">{tidy(RELEASE_FLOW_RETURN_PATH, { colon: true })}</p>
        </div>
        <p className="pit__caption">{tidy(RELEASE_FLOW_CAPTION, { colon: true })}</p>
      </div>

      {step
        ? createPortal(
            <div className="sheet-scrim" data-theme="dark" onClick={(e) => e.target === e.currentTarget && close()}>
              <div className="pit-detail" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="pit-detail-title">
                <button type="button" className="icon-btn pit-detail__close" aria-label="Close" onClick={close}>
                  <Icon name="x" size={20} />
                </button>
                <h3 className="pit-detail__title" id="pit-detail-title">
                  {tidy(step.title)}
                </h3>
                <p className="meta">
                  Stage {step.stepNumber} of {String(PIPELINE_STEPS.length).padStart(2, "0")}
                </p>
                <p className="pit-detail__body">{tidy(step.description)}</p>
                <h4 className="label">Runs on</h4>
                <ul className="tags">
                  {step.tools.map((tool) => (
                    <li key={tool} className="tag">
                      {tool}
                    </li>
                  ))}
                </ul>
                <h4 className="label">Safety check</h4>
                <p className="pit-detail__body">{tidy(step.safetyCheck)}</p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
