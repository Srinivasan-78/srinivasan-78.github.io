import Btn from "@/components/ui/Btn";
import Marquee, { MarqueeToggle } from "@/components/ui/Marquee";
import { ROLE_HISTORY } from "@/lib/data/experience";
import { CONTRIBUTIONS, changeRef } from "@/lib/projects";

/* Section 9 (§10): two type-only marquees running in opposite directions,
   employers and upstream contributions. No logos (§2).

   Copy note: the brief's subline said "merged". Checkpoint 0 (Q1) settled
   that nothing on the site says merged unless the host's API does, and
   data/github.json reports these as not merged, so it says "contributed". */
export default function Partners() {
  const employers = [...ROLE_HISTORY].reverse().map((e) => e.company);
  const upstream = CONTRIBUTIONS.map((c) => `${c.project} ${changeRef(c)}`);
  return (
    <section className="partners section has-contours" data-theme="dark" aria-labelledby="partners-title" data-marquee-group>
      <div className="partners__head band">
        <h2 className="partners__title" id="partners-title" data-reveal>
          Teams &amp; upstream.
        </h2>
        <p className="partners__sub">Where I’ve worked, and code I’ve contributed to other people’s projects.</p>
      </div>
      {/* One pause control for both strips, beside the section's action. */}
      <Marquee items={employers} label="employers strip" toggle={false} />
      <Marquee items={upstream} label="upstream contributions strip" reverse toggle={false} />
      <div className="partners__cta band">
        <Btn href="/partners/">See the partners</Btn>
        <MarqueeToggle label="employer and upstream strips" />
      </div>
    </section>
  );
}
