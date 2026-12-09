import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import ContactForm from "@/components/sections/ContactForm";
import CopyEmail from "@/components/ui/CopyEmail";
import { CONTACT_FORM_COPY, HOME_COPY, PROFILE } from "@/lib/data/profile";
import { ROLE_HISTORY } from "@/lib/data/experience";
import { NAV_ITEMS, SOCIALS } from "@/lib/nav";
import "./uptime.css";

/* The footer, on every page (§10 section 10): the scroll ends inside the
   helmet, with contact seen through the visor like a HUD.

   The panel's top edge is the visor aperture (a clip-path; SVG-shaped
   surfaces are exempt from the radius rules): the 2D path's flat visor
   frame. On the WebGL path the helmet interior (lib/hero/interior.ts:
   padding and visor rim) frames #visor-anchor, the box around the contact
   content, and html.interior-live retires the flat frame (app/home.css).

   Red here: the availability dot, the two region dots and the Send
   button (§14). Nothing else. No phone number, and "India" only. */
const REGIONS = ["US", "India"];
/* Uptime (owned by the footer): whole months on track since the first
   role's start month, the earliest exact date the facts give (Sep 2021,
   Granite River Labs; §3). Only the month is known, so it counts years and
   months, never days or seconds. Both figures are fixed when the static
   page is built (BUILD_TIME, or the build's own clock), so there is no
   script and no hydration to disagree with; "last deploy" is an absolute
   date for the same reason. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FIRST_START = ROLE_HISTORY.flatMap((job) => job.roles.map((r) => r.start)).sort()[0];

function uptime(now: Date) {
  const [y, m] = FIRST_START.split("-").map(Number);
  const months = Math.max(0, now.getUTCFullYear() * 12 + now.getUTCMonth() - (y * 12 + m - 1));
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    since: `${MONTHS[m - 1]} ${y}`,
    sinceIso: FIRST_START,
  };
}

function buildTime(): Date {
  const env = process.env.BUILD_TIME ? new Date(process.env.BUILD_TIME) : null;
  return env && !Number.isNaN(env.getTime()) ? env : new Date();
}

const MORE = [
  { href: "/pit-wall/", label: "Pit wall" },
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms" },
];

export default function Footer() {
  return (
    <footer className="footer has-contours" id="contact" data-theme="dark" aria-labelledby="footer-title">
      <div className="footer__visor">
        <div id="visor-anchor" aria-hidden="true" />
        <div className="footer__grid">
          <div className="footer__lead">
            <h2 className="footer__title" id="footer-title" data-reveal>
              Box, box. Let’s talk.
            </h2>
            <p className="footer__signoff">{HOME_COPY.closing.body}</p>
            <p className="chip">
              <span className="chip__dot" aria-hidden="true" />
              Open to SRE &amp; AI roles
            </p>
            <p className="footer__email">
              {/* The address and its copy button read as one unit: the
                  type steps down so both fit on one line, and where they
                  cannot (a very narrow phone) the address breaks before
                  the "@" and nowhere else, with the button kept beside the
                  domain (app/home.css .footer__email). */}
              <a href={`mailto:${PROFILE.email}`}>
                {PROFILE.email.split("@")[0]}
                <wbr />@{PROFILE.email.split("@")[1]}
              </a>
              {/* A word joiner: no break between the address and the button. */}
              {"⁠"}
              <CopyEmail email={PROFILE.email} />
            </p>
            <div className="regions">
              <h3 className="label">Deployment regions</h3>
              <ul className="regions__list">
                {REGIONS.map((region) => (
                  <li key={region} className="chip">
                    <span className="chip__dot" aria-hidden="true" />
                    {region} · operational
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ContactForm endpoint={CONTACT_FORM_COPY.endpoint} email={PROFILE.email} />
        </div>
        <div className="footer__base">
          <nav aria-label="Footer">
            <ul className="footer__links">
              {[...NAV_ITEMS, ...MORE].map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="footer__socials">
            {SOCIALS.map((s) => (
              <li key={s.href}>
                <a href={s.href} className="icon-btn" target="_blank" rel="noopener noreferrer me" aria-label={`${s.label} (opens in a new tab)`}>
                  <Icon name={s.icon} size={20} />
                </a>
              </li>
            ))}
          </ul>
          <p className="footer__privacy">No analytics. No cookies. No trackers.</p>
          <Uptime />
          <p className="footer__copy">
            © {new Date().getFullYear()} {PROFILE.name} · {PROFILE.location}
          </p>
        </div>
      </div>
    </footer>
  );
}

function Uptime() {
  const built = buildTime();
  const up = uptime(built);
  return (
    <dl className="uptime">
      <div className="uptime__row">
        <dt>On track</dt>
        <dd>
          <time dateTime={`P${up.years}Y${up.months}M`}>
            {up.years}y {up.months}m
          </time>{" "}
          <span className="uptime__since">
            since <time dateTime={up.sinceIso}>{up.since}</time>
          </span>
        </dd>
      </div>
      <div className="uptime__row">
        <dt>Last deploy</dt>
        <dd>
          <time dateTime={built.toISOString().slice(0, 10)}>
            {built.getUTCDate()} {MONTHS[built.getUTCMonth()]} {built.getUTCFullYear()}
          </time>
        </dd>
      </div>
    </dl>
  );
}
