import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import ContactForm from "@/components/sections/ContactForm";
import CopyEmail from "@/components/ui/CopyEmail";
import { CONTACT_FORM_COPY, HOME_COPY, PROFILE } from "@/lib/data/profile";
import { NAV_ITEMS, SOCIALS } from "@/lib/nav";

/* The footer, on every page (§10 section 10): the scroll ends inside the
   helmet, with contact seen through the visor like a HUD.

   The panel's top edge is the visor aperture (a clip-path; SVG-shaped
   surfaces are exempt from the radius rules). This is the 2D path's flat
   visor frame on both paths for now: the WebGL helmet interior (padding
   and visor edge, 6 px depth-of-field) needs the fitted helmet and is a
   Part B task.

   Blue here: the availability dot, the two region dots and the Send
   button (§14). Nothing else. No phone number, and "India" only. */
const REGIONS = ["US", "India"];
const MORE = [
  { href: "/pit-wall/", label: "Pit Wall" },
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms" },
];

export default function Footer() {
  return (
    <footer className="footer has-contours" id="contact" data-theme="dark" aria-labelledby="footer-title">
      <div className="footer__visor">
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
              <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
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
          <p className="footer__copy">
            © {new Date().getFullYear()} {PROFILE.name} · {PROFILE.location}
          </p>
        </div>
      </div>
    </footer>
  );
}
