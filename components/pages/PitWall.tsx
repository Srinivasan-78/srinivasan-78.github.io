"use client";

import { useCallback, useEffect, useState } from "react";

/* The pit wall's monitors (§11). The numbers come from /pit-wall.json, a
   same-origin file the build writes after its checks (scripts/pit-wall.ts);
   nothing here is estimated or filled in.

   States are the true ones (§7): reading, no file ("No telemetry for this
   build"), a failed read with Retry, or the monitors. Each root carries
   data-state ("loading" | "empty" | "ready"): the wall holds its height
   only while loading (app/pages.css .pitwall-wrap). Status is a label
   and a tint, with the one red accent for "within budget". There are no
   red, amber or green lights. */

type Route = { route: string; gzipBytes: number; budgetBytes: number; measure: string };
type Audit = { ok: boolean; detail: string } | null;
type Lighthouse = { route: string; form: "desktop" | "mobile"; performance: number | null; accessibility: number | null; bestPractices: number | null; seo: number | null; machine?: string };
type Report = {
  schemaVersion: 1;
  sha: string;
  builtAt: string;
  routes: Route[];
  echarts: { gzipBytes: number; budgetBytes: number } | null;
  loader: { bytes: number; files: number; budgetDesktopBytes: number; budgetMobileBytes: number };
  lighthouse: Lighthouse[] | null;
  /** Set when the Lighthouse rows come from an earlier build's CI checks. */
  lighthouseFrom?: { sha: string; builtAt: string } | null;
  audits: { tells: Audit; scroll: Audit; links: Audit };
};

type State = { status: "reading" } | { status: "missing" } | { status: "failed" } | { status: "ready"; report: Report };

const kb = (bytes: number) => `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : kb(bytes));
const WHEN = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" });

function Gauge({ label, note, value, budget }: { label: string; note?: string; value: number; budget: number }) {
  const within = value <= budget;
  const fill = Math.min(1, value / budget);
  return (
    <li className="monitor" data-within={within || undefined}>
      <h3 className="monitor__label">{label}</h3>
      <p className="monitor__value">{size(value)}</p>
      <svg className="monitor__bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
        <rect width="100" height="4" rx="2" className="monitor__track" />
        <rect width={fill * 100} height="4" rx="2" className="monitor__fill" />
      </svg>
      <p className="monitor__status">
        <span className="monitor__dot" aria-hidden="true" />
        {within ? "Within budget" : "Over budget"} · limit {size(budget)}
        {note ? ` · ${note}` : ""}
      </p>
    </li>
  );
}

function Check({ label, audit }: { label: string; audit: Audit }) {
  return (
    <li className="monitor" data-within={audit?.ok || undefined}>
      <h3 className="monitor__label">{label}</h3>
      <p className="monitor__value monitor__value--word">{audit ? (audit.ok ? "Passed" : "Failed") : "Not run"}</p>
      <p className="monitor__status">
        <span className="monitor__dot" aria-hidden="true" />
        {audit ? audit.detail : "This check did not run for this build."}
      </p>
    </li>
  );
}

/* Race control: one line per gate, the count read from the check's own
   detail line (scripts/audit-tells.ts, link-check.ts, scroll-audit.ts). */
function count(audit: Audit, pattern: RegExp, zero: RegExp) {
  if (!audit) return null;
  const n = audit.detail.match(pattern)?.[1];
  if (n) return Number(n);
  return zero.test(audit.detail) || audit.ok ? 0 : null;
}

function RaceControl({ report }: { report: Report }) {
  const over = report.routes.filter((r) => r.gzipBytes > r.budgetBytes).length;
  const line = (gate: string, audit: Audit, n: number | null, unit: string) =>
    !audit ? `${gate}: NOT RUN` : n == null ? `${gate}: ${audit.ok ? "PASSED" : "FAILED"}` : `${gate}: ${n} ${unit}`;
  const lines = [
    { key: "tells", ok: report.audits.tells?.ok, text: line("AUDIT", report.audits.tells, count(report.audits.tells, /^(\d+) tells/, /^0 tells/), "tells") },
    { key: "links", ok: report.audits.links?.ok, text: line("LINK CHECK", report.audits.links, count(report.audits.links, /(\d+) broken/, /none broken/), "broken") },
    { key: "scroll", ok: report.audits.scroll?.ok, text: line("SCROLL AUDIT", report.audits.scroll, count(report.audits.scroll, /^(\d+) findings/, /no dead scroll/), "findings") },
    { key: "budgets", ok: over === 0, text: `JS BUDGETS: ${over} of ${report.routes.length} routes over` },
  ];
  const time = new Date(report.builtAt).toISOString().slice(11, 16);
  return (
    <ol className="racecontrol" aria-label="Race control: this build's gate results">
      {lines.map((l) => (
        <li key={l.key} className="racecontrol__line" data-within={l.ok || undefined}>
          <time className="racecontrol__time" dateTime={report.builtAt}>
            {time}
          </time>
          <span>{l.text}</span>
        </li>
      ))}
    </ol>
  );
}

export default function PitWall() {
  const [state, setState] = useState<State>({ status: "reading" });

  const read = useCallback(async () => {
    try {
      const res = await fetch("/pit-wall.json", { cache: "no-store" });
      if (res.status === 404) return setState({ status: "missing" });
      if (!res.ok) throw new Error(String(res.status));
      const report = (await res.json()) as Report;
      if (report?.schemaVersion !== 1 || !Array.isArray(report.routes)) return setState({ status: "missing" });
      setState({ status: "ready", report });
    } catch {
      setState({ status: "failed" });
    }
  }, []);

  useEffect(() => {
    void read();
  }, [read]);

  if (state.status === "reading") {
    return (
      <p className="lede" role="status" data-state="loading">
        Reading this build’s telemetry.
      </p>
    );
  }
  if (state.status === "missing") {
    return (
      <p className="lede" role="status" data-state="empty">
        No telemetry for this build.
      </p>
    );
  }
  if (state.status === "failed") {
    return (
      <div role="alert" className="pitwall__failed" data-state="empty">
        <p className="lede">The telemetry file did not load.</p>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => {
            setState({ status: "reading" });
            void read();
          }}
        >
          <span className="btn__inner">Retry</span>
        </button>
      </div>
    );
  }

  const { report } = state;
  return (
    <div className="pitwall" data-state="ready">
      <dl className="pitwall__build">
        <div>
          <dt className="label">Commit</dt>
          <dd>
            <code>{report.sha.slice(0, 7)}</code>
          </dd>
        </div>
        <div>
          <dt className="label">Built</dt>
          <dd>
            <time dateTime={report.builtAt}>{WHEN.format(new Date(report.builtAt))}</time>
          </dd>
        </div>
      </dl>

      <h2 className="h-sub">Race control</h2>
      <RaceControl report={report} />

      <h2 className="h-sub">JavaScript per route, gzip</h2>
      <ul className="monitors">
        {report.routes.map((r) => (
          <Gauge key={r.route} label={r.route} note={r.measure} value={r.gzipBytes} budget={r.budgetBytes} />
        ))}
        {report.echarts ? <Gauge label="Charts (loaded on demand)" value={report.echarts.gzipBytes} budget={report.echarts.budgetBytes} /> : null}
      </ul>

      <h2 className="h-sub">Loader payload</h2>
      <ul className="monitors">
        <Gauge label="Desktop" note={`${report.loader.files} files`} value={report.loader.bytes} budget={report.loader.budgetDesktopBytes} />
        <Gauge label="Mobile" note={`${report.loader.files} files`} value={report.loader.bytes} budget={report.loader.budgetMobileBytes} />
      </ul>

      <h2 className="h-sub">Lighthouse</h2>
      {report.lighthouse?.length ? (
        <div className="pitwall__scroll">
          <table className="pitwall__table">
            <thead>
              <tr>
                <th scope="col">Page</th>
                <th scope="col">Form</th>
                <th scope="col">Performance</th>
                <th scope="col">Accessibility</th>
                <th scope="col">Best practices</th>
                <th scope="col">SEO</th>
              </tr>
            </thead>
            <tbody>
              {report.lighthouse.map((l) => (
                <tr key={`${l.route}-${l.form}`}>
                  <th scope="row">{l.route}</th>
                  <td>{l.form === "desktop" ? "Desktop" : "Mobile"}</td>
                  <td>{l.performance ?? "Not scored"}</td>
                  <td>{l.accessibility ?? "Not scored"}</td>
                  <td>{l.bestPractices ?? "Not scored"}</td>
                  <td>{l.seo ?? "Not scored"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.lighthouseFrom ? (
            <p className="meta">
              Lighthouse runs in the CI checks, not in the deploy build. These scores are from build <code>{report.lighthouseFrom.sha.slice(0, 7)}</code>,{" "}
              <time dateTime={report.lighthouseFrom.builtAt}>{WHEN.format(new Date(report.lighthouseFrom.builtAt))}</time>.
            </p>
          ) : null}
          {report.lighthouse[0].machine ? <p className="meta">Measured on: {report.lighthouse[0].machine}. Scores change with the machine.</p> : null}
        </div>
      ) : (
        <p className="meta">Lighthouse did not run for this build.</p>
      )}

      <h2 className="h-sub">Checks</h2>
      <ul className="monitors">
        <Check label="Copy and design audit" audit={report.audits.tells} />
        <Check label="Scroll audit" audit={report.audits.scroll} />
        <Check label="Link check" audit={report.audits.links} />
      </ul>
    </div>
  );
}
