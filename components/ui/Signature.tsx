import { SIGNATURE_VARIANTS, SIGNATURE_VIEW, signaturePath, type SignatureVariant } from "@/lib/signature";

/* The generated signature, inline so DrawSVG can draw it (HomeMotion.tsx
   scrubs any `[data-draw] path` with scroll). Without JavaScript or with
   reduced motion it is simply drawn. Colour is currentColor. */
export default function Signature({ variant = "srinivasan", draw = false }: { variant?: SignatureVariant; draw?: boolean }) {
  const text = SIGNATURE_VARIANTS[variant];
  return (
    <svg
      className="signature"
      viewBox={`0 0 ${SIGNATURE_VIEW.w} ${SIGNATURE_VIEW.h}`}
      fill="none"
      role="img"
      aria-label={`Signature: ${text}`}
      data-draw={draw ? "" : undefined}
      data-placeholder="signature"
    >
      <path d={signaturePath(text).d} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
