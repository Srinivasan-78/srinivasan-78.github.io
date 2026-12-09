import Link from "next/link";
import GameLibrary from "@/components/pages/GameLibrary";
import LiveryWall from "@/components/sections/LiveryWall";
import HelmetArt from "@/components/ui/HelmetArt";
import PageHead from "@/components/ui/PageHead";
import TimingTower from "@/components/ui/TimingTower";
import { BY_GENRE, FAVOURITES, GAME_COUNT, PURSUITS } from "@/lib/data/gaming";
import { HOME_COPY } from "@/lib/data/profile";
import { PROJECT_GROUPS, PROJECTS } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { tidy } from "@/lib/text";
import { wallProjects } from "@/lib/wall";

/* /garage: side projects, homelab and hobbies (PROMPT.md §11).

   The full catalogue in its four groups, with the same helmet cards,
   diagrams and drawer as the home wall; every project appears once. Then
   #hobbies, which is what /hobby used to be: favourites (iRacing first),
   sim racing, the other pursuits and the game library as a type-only list. */
export const metadata = pageMetadata({
  title: "Garage",
  description: "Side projects, homelab, sim racing and the rest.",
  path: "/garage/",
});

const SIM_RACING = ["iRacing", "F1 25", "Assetto Corsa", "Assetto Corsa Competizione"];
const slug = (text: string) => text.replace(/\W+/g, "-").replace(/^-|-$/g, "").toLowerCase();

export default function Garage() {
  const racing = BY_GENRE.flatMap((g) => g.titles).filter((t) => SIM_RACING.includes(t));
  const { before, link, after } = HOME_COPY.bioSecondary;
  return (
    <main id="main" tabIndex={-1} className="page page--garage" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead
          title={
            /* The home Split's pattern: THE in Mona Sans, the name in Titillium 900. */
            <>
              <span className="page-head__sans">The</span> <span className="page-head__display">Garage</span>
            </>
          }
          lede={
            <>
              Side projects, homelab, sim racing and the rest. {before}
              <Link className="link link--inline" href={`${link.href}/`}>
                {link.label}
              </Link>
              {tidy(after)}
            </>
          }
          art={<HelmetArt slug="repo2graph" className="page-head__helmet" />}
        />
      </section>

      {PROJECT_GROUPS.map((group, i) => {
        const list = PROJECTS.filter((p) => p.group === group);
        if (!list.length) return null;
        return (
          <section key={group} className="wall section" data-theme="dark" aria-labelledby={`group-${slug(group)}`}>
            <header className="wall__head">
              <h2 className="h-section" id={`group-${slug(group)}`} data-reveal>
                {group}
              </h2>
              <p className="meta">
                {list.length} {list.length === 1 ? "project" : "projects"}
              </p>
            </header>
            <LiveryWall projects={wallProjects(list, { featureFirst: false })} filter={false} />
          </section>
        );
      })}

      <section className="section hobbies band" id="hobbies" data-theme="dark" aria-labelledby="hobbies-title">
        <h2 className="h-section" id="hobbies-title" data-reveal>
          Hobbies
        </h2>

        <h3 className="h-sub" id="favourites-title">
          Favourites
        </h3>
        <ul className="favs" aria-labelledby="favourites-title">
          {FAVOURITES.map((f) => (
            <li key={f.id} className="fav">
              <span className="fav__title">{tidy(f.title)}</span>
              <span className="meta">{f.kind}</span>
            </li>
          ))}
        </ul>

        <h3 className="h-sub" id="racing-title">
          Sim racing
        </h3>
        <ul className="favs" aria-labelledby="racing-title">
          {racing.map((title) => (
            <li key={title} className="fav">
              <span className="fav__title">{tidy(title)}</span>
            </li>
          ))}
        </ul>

        <h3 className="h-sub" id="pursuits-title">
          Other pursuits
        </h3>
        <ul className="pursuits" aria-labelledby="pursuits-title">
          {PURSUITS.map((p) => (
            <li key={p.id} className="pursuit">
              <h4 className="pursuit__title">{p.title}</h4>
              <p>{tidy(p.body)}</p>
            </li>
          ))}
        </ul>

        <h3 className="h-sub">Game library</h3>
        <GameLibrary genres={BY_GENRE} total={GAME_COUNT} />
      </section>
      <TimingTower />
    </main>
  );
}
