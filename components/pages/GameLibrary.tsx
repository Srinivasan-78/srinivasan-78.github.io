"use client";

import { useState } from "react";
import type { GameGenre } from "@/lib/data/gaming";
import { tidy } from "@/lib/text";

/* The game library (§11): a type-only list, filterable by genre. These are
   games in the library, never "completed"; no hours, no achievements, no
   cover art or logos (rule 4).

   Without JavaScript every genre is listed in full. The chips reserve their
   bold width, so choosing one never moves its neighbours. */
export default function GameLibrary({ genres, total }: { genres: GameGenre[]; total: number }) {
  const [on, setOn] = useState<string>("all");
  const shown = on === "all" ? genres : genres.filter((g) => g.id === on);
  const count = shown.reduce((sum, g) => sum + g.titles.length, 0);
  return (
    <div className="library">
      <div className="library__filter" role="group" aria-label="Filter the library by genre">
        {[{ id: "all", genre: "All" }, ...genres].map((g) => (
          <button key={g.id} type="button" className="tab" data-text={g.genre} data-on={on === g.id || undefined} aria-pressed={on === g.id} onClick={() => setOn(g.id)}>
            {g.genre}
          </button>
        ))}
      </div>
      <p className="meta" role="status">
        {on === "all" ? `${total} games in my library, across ${genres.length} genres.` : `${count} of ${total} games.`}
      </p>
      <div className="library__genres">
        {shown.map((g) => (
          <section key={g.id} className="genre" aria-labelledby={`genre-${g.id}`}>
            <h4 className="genre__name" id={`genre-${g.id}`}>
              {g.genre} <span className="meta">{g.titles.length}</span>
            </h4>
            <ul className="genre__titles">
              {g.titles.map((t) => (
                <li key={t}>{tidy(t)}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
