"use client";

import { useEffect, useRef, useState } from "react";

/* Telemetry (§11): two charts styled like a timing screen, not a dashboard.

   1. Speed trace: weekly public GitHub contributions since 2021 as one red
      line, with the career eras shaded as sectors.
   2. Stint chart: one bar per year, split by language like tyre stints.

   ECharts is loaded as its own chunk the first time the section comes near
   the viewport (lib/echarts.ts: only the parts used, SVG renderer), so it
   costs the rest of the site nothing. Until it arrives, and without
   JavaScript, each chart is a static SVG outline drawn from the same build
   data (§7: real loading states). If the chunk fails to load the outline
   stays, with a line saying so and a Retry button. Each chart has ECharts'
   aria description and a visually hidden data table.

   Colour: the line is the one red mark. The stints are tints of the text
   colour, told apart by their labels (never by colour alone), with a 2 px
   gap in the surface colour between them. Colour follows the language, not
   its rank in a given year. */

export type Week = { week: string; count: number };
export type Stint = { year: number; parts: { name: string; share: number }[] };
export type Sector = { name: string; start: string; end: string | null };

type Props = { weeks: Week[] | null; stints: Stint[]; sectors: Sector[] };

const TINTS = [0.92, 0.62, 0.42, 0.28, 0.16];
const pct = (share: number) => `${Math.round(share * 100)}%`;

/* A tint as a solid colour: `amount` of the text colour over the surface.
   Solid, not opacity, so the label inside a bar keeps its full contrast. */
function mix(text: string, bg: string, amount: number) {
  const rgb = (hex: string) => /^#[0-9a-f]{6}$/i.test(hex) && [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = rgb(text);
  const b = rgb(bg);
  if (!a || !b) return text;
  return `#${a.map((v, i) => Math.round(v * amount + b[i] * (1 - amount)).toString(16).padStart(2, "0")).join("")}`;
}

export default function Telemetry({ weeks, stints, sectors }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const trace = useRef<HTMLDivElement>(null);
  const stint = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let dead = false;
    const cleanup: (() => void)[] = [];

    const draw = async () => {
      const { init } = await import("@/lib/echarts");
      if (dead) return;

      const css = getComputedStyle(el);
      const token = (name: string) => css.getPropertyValue(name).trim();
      const text = token("--text");
      const muted = token("--text-muted");
      const line = token("--line");
      const surface = token("--surface");
      const bg = token("--bg");
      const red = token("--red");
      const font = css.fontFamily;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const tooltip = {
        backgroundColor: surface,
        borderColor: line,
        borderWidth: 1,
        padding: [8, 12],
        textStyle: { color: text, fontFamily: font, fontSize: 14 },
        extraCssText: "box-shadow:none;border-radius:8px;",
      };
      const axisLabel = { color: muted, fontFamily: font, fontSize: 12 };
      const mount = (node: HTMLDivElement, option: Parameters<ReturnType<typeof init>["setOption"]>[0]) => {
        const chart = init(node, undefined, { renderer: "svg" });
        chart.setOption(option);
        const watch = new ResizeObserver(() => chart.resize());
        watch.observe(node);
        cleanup.push(() => {
          watch.disconnect();
          chart.dispose();
        });
      };

      if (weeks?.length && trace.current) {
        const last = weeks[weeks.length - 1].week;
        mount(trace.current, {
          aria: { enabled: true, label: { description: `Weekly public GitHub contributions from ${weeks[0].week} to ${last}, with the career eras shaded.` } },
          animation: !still,
          animationDuration: 600,
          grid: { left: 4, right: 12, top: 32, bottom: 4, containLabel: true },
          tooltip: { ...tooltip, trigger: "axis", axisPointer: { type: "line", lineStyle: { color: muted, width: 1 } } },
          xAxis: { type: "time", axisLine: { lineStyle: { color: line } }, axisTick: { show: false }, axisLabel, splitLine: { show: false } },
          yAxis: { type: "value", splitNumber: 2, axisLabel, splitLine: { lineStyle: { color: line } } },
          series: [
            {
              type: "line",
              name: "Public contributions per week",
              data: weeks.map((w) => [w.week, w.count]),
              showSymbol: false,
              lineStyle: { width: 2, color: red },
              itemStyle: { color: red },
              emphasis: { disabled: true },
              markArea: {
                silent: true,
                label: { color: muted, fontFamily: font, fontSize: 12, position: "insideTopLeft" },
                data: sectors.map((s, i) => [
                  { name: s.name, xAxis: s.start, itemStyle: { color: text, opacity: i % 2 ? 0.04 : 0.08 } },
                  { xAxis: s.end ?? last },
                ]),
              },
            },
          ],
        });
      }

      if (stints.length && stint.current) {
        /* A fixed tint per language, in the order they first appear. */
        const names = [...new Set(stints.flatMap((s) => s.parts.map((p) => p.name)).filter((n) => n !== "Other")), "Other"];
        const tint = (name: string) => (name === "Other" ? TINTS[TINTS.length - 1] : TINTS[Math.min(names.indexOf(name), TINTS.length - 2)]);
        mount(stint.current, {
          aria: { enabled: true, label: { description: "Share of public code by language, one bar per year." } },
          animation: !still,
          animationDuration: 600,
          grid: { left: 4, right: 12, top: 8, bottom: 4, containLabel: true },
          tooltip: {
            ...tooltip,
            trigger: "item",
            formatter: (p: unknown) => {
              const item = p as { seriesName: string; name: string; value: number };
              return `${item.name} · ${item.seriesName} · ${pct(item.value)}`;
            },
          },
          xAxis: { type: "value", max: 1, show: false },
          yAxis: { type: "category", inverse: true, data: stints.map((s) => String(s.year)), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { ...axisLabel, fontSize: 14 } },
          series: names.map((name) => ({
            type: "bar" as const,
            name,
            stack: "year",
            barWidth: 28,
            data: stints.map((s) => s.parts.find((p) => p.name === name)?.share ?? 0),
            itemStyle: { color: mix(text, bg, tint(name)), borderColor: bg, borderWidth: 2, borderRadius: 4 },
            emphasis: { itemStyle: { color: mix(text, bg, Math.min(1, tint(name) + 0.08)) } },
            label: {
              show: true,
              position: "inside" as const,
              fontFamily: font,
              fontSize: 12,
              fontWeight: 600,
              color: tint(name) > 0.5 ? bg : text,
              formatter: (p: unknown) => {
                const item = p as { value: number; seriesName: string };
                return item.value >= 0.14 ? item.seriesName : "";
              },
            },
          })),
        });
      }
      el.dataset.ready = "";
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        draw().catch(() => {
          if (!dead) setFailed(true);
        });
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => {
      dead = true;
      io.disconnect();
      cleanup.forEach((fn) => fn());
      delete el.dataset.ready;
    };
  }, [weeks, stints, sectors, attempt]);

  /* The static outlines. The trace is thinned to at most 160 points. */
  const step = weeks?.length ? Math.max(1, Math.ceil(weeks.length / 160)) : 1;
  const thin = weeks?.filter((_, i) => i % step === 0) ?? [];
  const peak = Math.max(1, ...thin.map((w) => w.count));
  const points = thin.map((w, i) => `${((i / Math.max(1, thin.length - 1)) * 1000).toFixed(1)},${(232 - (w.count / peak) * 216).toFixed(1)}`).join(" ");
  const order = [...new Set(stints.flatMap((s) => s.parts.map((p) => p.name)).filter((n) => n !== "Other")), "Other"];
  const tintOf = (name: string) => (name === "Other" ? TINTS[TINTS.length - 1] : TINTS[Math.min(order.indexOf(name), TINTS.length - 2)]);

  return (
    <div className="charts" ref={root}>
      {failed ? (
        <div className="charts__failed" role="alert">
          <p>The interactive charts did not load. The outlines below show the same data.</p>
          <button
            type="button"
            className="btn btn--secondary btn--compact"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            <span className="btn__inner">Retry</span>
          </button>
        </div>
      ) : null}
      <figure className="chart">
        <figcaption className="chart__title">Speed trace: public contributions per week</figcaption>
        {weeks?.length ? (
          <>
            <div className="chart__frame chart__frame--trace">
              <svg className="chart__outline" viewBox="0 0 1000 240" preserveAspectRatio="none" fill="none" aria-hidden="true">
                <path d="M0 239.5h1000" stroke="currentColor" opacity="0.14" vectorEffect="non-scaling-stroke" />
                <polyline points={points} stroke="var(--red)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="chart__plot" ref={trace} />
            </div>
            <div className="sr-only">
              <table>
                <caption>Public GitHub contributions per week</caption>
                <thead>
                  <tr>
                    <th scope="col">Week starting</th>
                    <th scope="col">Contributions</th>
                  </tr>
                </thead>
                <tbody>
                  {weeks.map((w) => (
                    <tr key={w.week}>
                      <th scope="row">{w.week}</th>
                      <td>{w.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="chart__todo">
            TODO(srini): the weekly contribution data needs a GitHub token. Run <code>scripts/fetch-github.ts</code> with <code>GITHUB_TOKEN</code> set on the main PC.
          </p>
        )}
      </figure>
      <figure className="chart">
        <figcaption className="chart__title">Stints: public code by language, per year</figcaption>
        {stints.length ? (
          <>
            <div className="chart__frame" style={{ height: `${stints.length * 56 + 16}px` }}>
              <ul className="chart__outline chart__stints" aria-hidden="true">
                {stints.map((s) => (
                  <li key={s.year}>
                    <span className="chart__year">{s.year}</span>
                    <span className="chart__bar">
                      {s.parts.map((p) => (
                        <i key={p.name} style={{ flexGrow: p.share, opacity: tintOf(p.name) }} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="chart__plot" ref={stint} />
            </div>
            <div className="sr-only">
              <table>
                <caption>Share of public code by language, per year</caption>
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Language</th>
                    <th scope="col">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {stints.flatMap((s) =>
                    s.parts.map((p) => (
                      <tr key={`${s.year}-${p.name}`}>
                        <th scope="row">{s.year}</th>
                        <td>{p.name}</td>
                        <td>{pct(p.share)}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="chart__todo">TODO(srini): no language data in the GitHub snapshot yet.</p>
        )}
      </figure>
    </div>
  );
}
