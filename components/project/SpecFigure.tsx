import { diagramParts } from "@/lib/diagram";
import type { Project } from "@/lib/projects";
import { figureSvg, planCallouts } from "./figure";

/* The architecture as numbered figures (FIG. 1, FIG. 2 …), each a plate
   with a caption rule, sheet count and up to two leader-line callouts that
   name stack components the steps themselves mention (./figure.ts). The
   wide layout serves screens from 640 px and print; phones get the one
   column layout. Server-rendered: no client JS. */
export default function SpecFigure({ project }: { project: Pick<Project, "slug" | "title" | "architecture" | "stack"> }) {
  const parts = diagramParts(project.architecture);
  if (!project.architecture.length) return null;
  const callouts = planCallouts(project);
  const starts = parts.map((_, i) => 1 + parts.slice(0, i).reduce((n, p) => n + p.length, 0));
  return (
    <div className="spec-figs project-built__figs">
      {parts.map((steps, i) => {
        const from = starts[i];
        return (
          <figure key={i} className="spec-fig">
            <figcaption className="spec-fig__cap">
              <span className="spec-fig__no">FIG. {i + 1}</span>
              <span>
                Steps {String(from).padStart(2, "0")}–{String(from + steps.length - 1).padStart(2, "0")}
              </span>
              {parts.length > 1 ? (
                <span className="spec-fig__sheet">
                  Sheet {i + 1} of {parts.length}
                </span>
              ) : null}
            </figcaption>
            <div className="spec-fig__plate spec-fig__plate--wide" dangerouslySetInnerHTML={{ __html: figureSvg(project, i, callouts[i], { columns: 3, idSuffix: "-w" }) }} />
            <div className="spec-fig__plate spec-fig__plate--narrow" dangerouslySetInnerHTML={{ __html: figureSvg(project, i, callouts[i], { columns: 1, idSuffix: "-n" }) }} />
          </figure>
        );
      })}
    </div>
  );
}
