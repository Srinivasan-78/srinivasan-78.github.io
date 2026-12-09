import { PROFILE } from "@/lib/data/profile";
import { RESUME_HREF, SITE_URL } from "@/lib/nav";
import { qrSvg } from "./qr";

/* Print only (app/print.css): the head and foot of the "classification
   sheet". The QR code is drawn at build time (./qr.ts) and links the live
   canonical URL of the printed page. Hidden on screen. */
const host = SITE_URL.replace(/^https?:\/\//, "");

export function PrintSheetHead({ path, index, total }: { path: string; index: number; total: number }) {
  const url = `${SITE_URL}${path}`;
  return (
    <div className="print-sheet">
      <div className="print-sheet__text">
        <p className="print-sheet__kind">Classification sheet · No. {String(index).padStart(2, "0")} of {total}</p>
        <p className="print-sheet__url">
          {host}
          {path}
        </p>
      </div>
      <div className="print-sheet__qr" dangerouslySetInnerHTML={{ __html: qrSvg(url, { label: `QR code: ${url}` }) }} />
    </div>
  );
}

export function PrintSheetFoot() {
  return (
    <footer className="print-foot">
      <p>
        {host} · {host}
        {RESUME_HREF} · {PROFILE.email}
      </p>
    </footer>
  );
}
