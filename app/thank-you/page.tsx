import Btn from "@/components/ui/Btn";
import { pageMetadata } from "@/lib/seo";

/* The old contact form sent people here after a message. The new form
   confirms in place, but the address still resolves (rule 7). */
export const metadata = pageMetadata({
  title: "Message received",
  description: "Your message reached my inbox.",
  path: "/thank-you/",
  noindex: true,
});

export default function ThankYou() {
  return (
    <main id="main" tabIndex={-1} className="page lost band section" data-theme="dark">
      <h1 className="lost__title" data-reveal>
        Message received.
      </h1>
      <p className="lede">I’ll get back to you soon.</p>
      <div className="lost__actions">
        <Btn href="/">Back to the home page</Btn>
      </div>
    </main>
  );
}
