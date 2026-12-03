import Btn from "@/components/ui/Btn";
import { RESUME_HREF } from "@/lib/nav";

/* Section 8 (§10): the ask. Opens with a visor-shaped wipe (HomeMotion
   animates the clip-path once, on entry). One CTA, and it is the primary. */
export default function ResumeCallout() {
  return (
    <section className="resume section band" data-theme="light" data-visor-open aria-labelledby="resume-title">
      <h2 className="resume__title" id="resume-title" data-reveal>
        The short version.
      </h2>
      <Btn href={RESUME_HREF} variant="primary" download>
        Download resume
      </Btn>
    </section>
  );
}
