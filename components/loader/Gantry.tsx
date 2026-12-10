/* The start-light gantry (PROMPT.md §9): a near-black beam with five pods,
   each with two rows of round red LEDs. Unlit LEDs are dark red with a faint
   glass highlight; lit ones glow (the only glows on the site are light
   sources). Pure SVG + CSS so it paints before any bundle arrives. Reused by
   the reaction test in Phase 3. */

const PODS = [0, 1, 2, 3, 4];
const POD_W = 132;
const GAP = 52;
const X0 = (1000 - (PODS.length * POD_W + (PODS.length - 1) * GAP)) / 2;

export default function Gantry({ className = "gantry" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 340" role="img" aria-label="Five start lights">
      <rect className="gantry__beam" x="0" y="28" width="1000" height="56" rx="8" />
      {PODS.map((i) => {
        const x = X0 + i * (POD_W + GAP);
        const cx = x + POD_W / 2;
        return (
          <g key={i} className="gantry__pod-group" data-pod={i}>
            <rect className="gantry__beam" x={cx - 10} y="80" width="20" height="24" />
            <rect className="gantry__pod" x={x} y="100" width={POD_W} height="228" rx="24" />
            {[160, 268].map((cy) => (
              <g key={cy}>
                <circle className="gantry__led" cx={cx} cy={cy} r="42" />
                <ellipse className="gantry__glass" cx={cx - 14} cy={cy - 16} rx="14" ry="9" />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export function SpeedLines() {
  const lines = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r1 = 180 + (i % 3) * 40;
    const r2 = 900;
    return (
      <line
        key={i}
        x1={500 + Math.cos(a) * r1}
        y1={500 + Math.sin(a) * r1}
        x2={500 + Math.cos(a) * r2}
        y2={500 + Math.sin(a) * r2}
      />
    );
  });
  return (
    <svg className="speedlines" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {lines}
    </svg>
  );
}
