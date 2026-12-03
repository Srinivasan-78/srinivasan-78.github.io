import Gantry, { SpeedLines } from "./Gantry";
import LoaderController from "./LoaderController";

/* Server-rendered so the gantry is in the initial HTML (< 10 KB) and visible
   on first paint. CSS only shows it under html.js.is-loading, so a visitor
   without JavaScript never sees it and gets the page directly. */
export default function Loader() {
  return (
    <div className="loader" id="loader" data-theme="dark">
      <SpeedLines />
      <Gantry />
      <p className="loader__detail" id="loader-detail" aria-live="polite">
        Loading…
      </p>
      <div className="redflag" id="redflag" role="alertdialog" aria-labelledby="redflag-title" hidden>
        <p className="redflag__title" id="redflag-title">
          Red flag: slow connection.
        </p>
        <p>Lite mode keeps every page and skips the 3D.</p>
        <div className="redflag__actions">
          <button type="button" className="btn btn--secondary btn--compact" data-redflag="wait">
            Keep waiting
          </button>
          <button type="button" className="btn btn--primary btn--compact" data-redflag="lite">
            Enter lite mode
          </button>
        </div>
      </div>
      <LoaderController />
    </div>
  );
}
