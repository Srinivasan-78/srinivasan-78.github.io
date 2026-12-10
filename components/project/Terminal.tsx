import Icon from "@/components/primitives/Icon";
import CopyCommands from "./CopyCommands";
import type { ReadmeEntry } from "./readme";

/* Usage, as the project's own README gives it: the shell blocks that
   scripts/readme-cmds.ts lifted at build time, under the README headings
   they sit beneath. Nothing is typed here by hand; with no snapshot entry
   the page does not render this panel at all. */

/** Split a trailing shell comment (" # …", outside quotes) from the command. */
function splitComment(line: string): [string, string] {
  let quote = "";
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "#" && i > 0 && /\s/.test(line[i - 1])) return [line.slice(0, i).trimEnd(), line.slice(i)];
  }
  return [line, ""];
}

export default function Terminal({ entry }: { entry: ReadmeEntry }) {
  const source = `${entry.repo}${entry.folder ? `/${entry.folder}` : ""}`;
  const all = entry.blocks.flatMap((b) => b.lines.map((l) => splitComment(l)[0])).join("\n");
  return (
    <figure className="term">
      <figcaption className="term__bar">
        <span className="term__src">
          <span className="term__file">README.md</span> <span className="term__path">{source}</span>
        </span>
        <span className="term__actions">
          <CopyCommands text={all} />
          <a className="link term__readme" href={entry.url} target="_blank" rel="noopener noreferrer">
            Full README
            <Icon name="arrowUpRight" size={16} />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </span>
      </figcaption>
      {/* A long command scrolls sideways on a phone: the region takes
          focus so the keyboard can scroll it too (WCAG 2.1.1). */}
      <div className="term__body" tabIndex={0} role="region" aria-label={`Commands from the ${source} README`}>
        {entry.blocks.map((b, i) => (
          <pre key={i} className="term__block">
            {b.heading && b.heading !== entry.blocks[i - 1]?.heading ? <span className="term__heading"># {b.heading}</span> : null}
            <code>
              {b.lines.map((line, j) => {
                const [cmd, comment] = splitComment(line);
                const continued = j > 0 && /\\$/.test(b.lines[j - 1]);
                return (
                  <span key={j} className="term__line">
                    <span className="term__prompt" aria-hidden="true">
                      {continued ? " " : "$"}
                    </span>
                    <span className="term__cmd">{cmd}</span>
                    {comment ? <span className="term__comment"> {comment}</span> : null}
                  </span>
                );
              })}
            </code>
          </pre>
        ))}
      </div>
      {entry.truncated ? <p className="term__more meta">More in the full README.</p> : null}
    </figure>
  );
}
