import { PROFILE } from "@/lib/data/profile";

/* The interim footer for Phase 1. Subagent F replaces it in Phase 2 with
   the contact form inside the helmet (PROMPT.md §10.10). It already carries
   what every page must end with: a way to make contact, as readable text,
   and the privacy line. */
export default function FooterMin() {
  return (
    <footer className="footer-min section" id="contact" data-theme="dark">
      <p>
        <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
      </p>
      <p className="footer-min__note">No analytics. No cookies. No trackers.</p>
    </footer>
  );
}
