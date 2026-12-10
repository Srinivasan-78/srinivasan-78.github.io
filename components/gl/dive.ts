/* What the stage needs only further down the page: the visor dive
   (PROMPT.md §10 section 6) and the footer's helmet interior (section 10).
   Its own chunk, which HeadRig imports on the first scroll, several screens
   before either is reached, so neither counts against home's first load. */
export { default as HelmetInterior } from "./HelmetInterior";
export { interiorInk, placeInterior } from "@/lib/hero/interior";
export { buildVisor, disposeVisor, unlit, visorUniforms } from "@/lib/hero/visorDive";
export { driveVisor } from "@/lib/hero/visorRig";
