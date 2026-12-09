"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import Icon from "@/components/primitives/Icon";
import { PIPELINE_STEPS, RELEASE_FLOW, RELEASE_FLOW_CAPTION, RELEASE_FLOW_RETURN_PATH } from "@/lib/data/pipeline";
import { D, gsap, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { dismissOverlay, forgetOverlay, openOverlay } from "@/lib/shell/overlay";
import { useModal } from "@/lib/shell/useModal";
import { tidy } from "@/lib/text";
import "./pit.css";

/* Section 7b (§10): the release flow as a pit-crew sequence. Six stops,
   Commit → Verify; each scroll step lights one stage and shows its note.
   After Verify, a return line draws back to Commit (DrawSVG) with the
   rollback text, and holds for one beat before the pin lets go.
   Each beat is an event: the stage lights (and stays lit once passed),
   its note grows in, and one red marker travels along the stage rule to
   it. When the road starts drawing the marker hands the eye over to it.

   Resting state (no JavaScript, reduced motion, phones before the scroll
   reaches it): every stage is lit and every note is shown.

   Tapping a stage opens its full description, tools and safety check
   (PIPELINE_STEPS) in a small dialog that owns one history entry, so Back
   closes it. Copy is the data's own, tidied; the health-gate conditions
   and the retry parameters are design parameters and stay (rule 2). */

const OVERLAY = "pit-detail";

/* The health gate, from RELEASE_FLOW_CAPTION and PIPELINE_STEPS "gate":
   the four conditions it checks, and its retry/backoff parameters
   (design parameters, not outcome figures; rule 2). */
const GATE_CHECKS = ["Service state", "HTTP 200", "Load-balancer convergence", "Health-check file"];
const RETRY = { attempts: 5, delay: 2 };

export default function PitStop() {
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<number | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setupGsap();
    gsap.registerPlugin(DrawSVGPlugin);
    /* The road's viewBox follows its pixel size, so the path is never
       stretched: a stretched stroke breaks DrawSVG's dash maths. */
    const svg = el.querySelector<SVGSVGElement>(".pit__road-svg");
    const line = svg?.querySelector("path");
    const fit = () => {
      if (!svg || !line) return;
      const w = Math.max(1, Math.round(svg.getBoundingClientRect().width));
      const h = Math.max(1, Math.round(svg.getBoundingClientRect().height));
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      line.setAttribute("d", `M${w} 0V${h - 2}H0V2`);
    };
    svg?.setAttribute("preserveAspectRatio", "xMinYMin meet");
    line?.removeAttribute("vector-effect");
    /* Phones: the same road back runs up the list's left edge, from the
       Verify row to the Commit row, ending in an arrow into Commit. Drawn
       in pixels from the two rows' names, like the bracket above. */
    const rail = el.querySelector<HTMLElement>(".pit__rail");
    const lane = el.querySelector<SVGSVGElement>(".pit__lane");
    const laneLine = lane?.querySelector<SVGPathElement>(".pit__lane-line");
    const laneTip = lane?.querySelector<SVGPathElement>(".pit__lane-tip");
    const fitLane = () => {
      if (!rail || !lane || !laneLine || !laneTip) return;
      const box = lane.getBoundingClientRect();
      if (!box.width) return;
      const labels = rail.querySelectorAll<HTMLElement>(".pit__label");
      const mid = (l: HTMLElement | undefined) => {
        const r = l?.getBoundingClientRect();
        return r ? Math.round(r.top + r.height / 2 - box.top) : 0;
      };
      const w = Math.round(box.width);
      const yC = mid(labels[0]);
      const yV = mid(labels[labels.length - 1]);
      lane.setAttribute("viewBox", `0 0 ${w} ${Math.max(1, Math.round(box.height))}`);
      laneLine.setAttribute("d", `M${w} ${yV}H2V${yC}H${w - 2}`);
      laneTip.setAttribute("d", `M${w - 7} ${yC - 5}l5 5-5 5`);
    };
    /* The pit's own graphite above its title and under its caption: the
       wall above trims its foot by the first, and the resume callout below
       takes in the second, so the sections sit one --section-y apart
       (app/home.css). */
    const head = el.querySelector<HTMLElement>(".pit__head");
    const caption = el.querySelector<HTMLElement>(".pit__caption");
    const band = () => {
      if (!head || !caption || !head.parentElement) return;
      const top = Math.round(head.getBoundingClientRect().top - el.getBoundingClientRect().top);
      const foot = Math.round(head.parentElement.getBoundingClientRect().bottom - caption.getBoundingClientRect().bottom);
      el.parentElement?.style.setProperty("--pit-band", `${top}px`);
      el.style.setProperty("--pit-foot", `${Math.max(0, foot)}px`);
    };
    const refit = () => {
      fit();
      fitLane();
      band();
    };
    refit();
    const ro = new ResizeObserver(refit);
    if (svg) ro.observe(svg);
    if (rail) ro.observe(rail);
    if (head?.parentElement) ro.observe(head.parentElement);
    const mm = gsap.matchMedia();
    mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
      if (!laneLine || !laneTip || !rail) return;
      /* Drawn once Verify, the last stage, is on screen: from Verify back up
         to Commit, the tip appearing as the line arrives. */
      const tl = gsap
        .timeline({ paused: true })
        .fromTo(laneLine, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: D.cineLong, ease: "brand-in-out" })
        .fromTo(laneTip, { opacity: 0 }, { opacity: 1, duration: D.ui, ease: "brand-out" }, ">-0.1");
      const st = ScrollTrigger.create({
        trigger: rail,
        start: "bottom 80%",
        onEnter: () => tl.play(),
        onLeaveBack: () => tl.reverse(),
      });
      return () => {
        st.kill();
        tl.kill();
        gsap.set([laneLine, laneTip], { clearProps: "all" });
      };
    });
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const stages = [...el.querySelectorAll<HTMLElement>(".pit__stage")];
      const back = el.querySelector<HTMLElement>(".pit__return");
      const road = el.querySelector<SVGPathElement>(".pit__road-line");
      const marker = el.querySelector<HTMLElement>(".pit__marker");
      el.classList.add("is-live");
      band();
      stages[0]?.toggleAttribute("data-lit", true);
      stages[0]?.toggleAttribute("data-now", true);
      /* The marker sits on the current stage's top rule. Layout is read
         only when the stage changes, or when the row reflows. */
      let now = 0;
      const place = () => {
        const s = stages[now];
        if (!marker || !s) return;
        marker.style.setProperty("--x", `${s.offsetLeft}px`);
        marker.style.setProperty("--y", `${s.offsetTop}px`);
        const full = marker.parentElement?.offsetWidth || 1;
        marker.style.setProperty("--sx", (s.offsetWidth / full).toFixed(4));
      };
      place();
      const rail = new ResizeObserver(place);
      if (marker?.parentElement) rail.observe(marker.parentElement);
      if (road) gsap.set(road, { drawSVG: "0% 0%" });
      /* Eight beats: one per stage, one to draw the road back from Verify
         to Commit, and one to hold it drawn before the pin lets go. */
      const beats = stages.length + 2;
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const beat = Math.min(beats - 1, Math.floor(self.progress * beats));
          const current = Math.min(beat, stages.length - 1);
          stages.forEach((stage, i) => {
            stage.toggleAttribute("data-lit", i <= beat);
            stage.toggleAttribute("data-now", i === current);
          });
          if (current !== now) {
            now = current;
            place();
          }
          const p = gsap.utils.clamp(0, 1, self.progress * beats - stages.length);
          back?.toggleAttribute("data-lit", p > 0);
          marker?.toggleAttribute("data-off", p > 0);
          back?.style.setProperty("--back", p.toFixed(3));
          /* The path starts under Verify, so 0% → p draws it towards Commit. */
          if (road) gsap.set(road, { drawSVG: `0% ${(p * 100).toFixed(1)}%` });
        },
      });
      return () => {
        st.kill();
        rail.disconnect();
        marker?.removeAttribute("data-off");
        marker?.removeAttribute("style");
        el.classList.remove("is-live");
        band();
        stages.forEach((s) => {
          s.removeAttribute("data-lit");
          s.removeAttribute("data-now");
        });
        back?.removeAttribute("data-lit");
        back?.style.removeProperty("--back");
        if (road) gsap.set(road, { clearProps: "strokeDasharray,strokeDashoffset" });
      };
    });
    return () => {
      ro.disconnect();
      mm.revert();
      el.parentElement?.style.removeProperty("--pit-band");
      el.style.removeProperty("--pit-foot");
    };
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
        <div className="pit__rail">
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
                {stage.label === "Gate" ? (
                  <div className="pit__gate">
                    <ul className="pit__checks" aria-label="Health gate checks">
                      {GATE_CHECKS.map((check, k) => (
                        <li key={check} className="pit__check" style={{ "--k": k } as CSSProperties}>
                          <svg className="pit__tick" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                            <rect className="pit__tick-box" x="0.5" y="0.5" width="11" height="11" rx="2" />
                            <path className="pit__tick-mark" d="M3 6.2 5.1 8.3 9 4" />
                          </svg>
                          {check}
                        </li>
                      ))}
                    </ul>
                    <p className="pit__retry">
                      <span className="pit__pips" aria-hidden="true">
                        {Array.from({ length: RETRY.attempts }, (_, p) => (
                          <span key={p} className="pit__pip" style={{ "--p": p } as CSSProperties} />
                        ))}
                      </span>
                      Retry: {RETRY.attempts} attempts, {RETRY.delay} s apart
                    </p>
                  </div>
                ) : null}
                {stage.label === "Promote" ? (
                  /* The lollipop board: STOP until the gate has passed, GO at
                     the promote step (pit.css, on the pin's scroll timeline). */
                  <span className="pit__board" aria-hidden="true">
                    <span className="pit__disc">
                      <span className="pit__face pit__face--stop">Stop</span>
                      <span className="pit__face pit__face--go">Go</span>
                    </span>
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
          <span className="pit__marker" aria-hidden="true" />
          {/* Phones only: the road back up the list's left edge (see fitLane). */}
          <svg className="pit__lane" viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path className="pit__lane-line" d="M24 96H2V4H22" />
            <path className="pit__lane-tip" d="" />
          </svg>
        </div>
        <div className="pit__return">
          {/* The road back: from under Verify, round the bottom and up into
              Commit. Stretched to the row; the stroke keeps its width. */}
          <span className="pit__road" aria-hidden="true">
            <svg className="pit__road-svg" viewBox="0 0 100 32" preserveAspectRatio="none" focusable="false">
              <path className="pit__road-line" d="M100 0V30H0V2" vectorEffect="non-scaling-stroke" />
            </svg>
            <svg className="pit__road-tip" viewBox="0 0 12 8" focusable="false">
              <path d="M1 7 6 2l5 5" />
            </svg>
          </span>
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
