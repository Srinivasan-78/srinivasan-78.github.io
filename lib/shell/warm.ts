"use client";

/* Decode a section's images before it scrolls into view. Measured on the
   reference laptop (Intel UHD), the first pass through the horizontal track
   stalled for up to 417 ms while its screenshots were decoded and uploaded
   to the GPU in the frame they entered; a second pass had no stall. So
   each section's images are fetched and decoded once it is within 1.5
   viewports, which moves that work off the scroll frames. */
export function warmImages(sections: Iterable<Element>, margin = "150% 0px"): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        entry.target.querySelectorAll("img").forEach((img) => {
          if (img.loading === "lazy") img.loading = "eager";
          img.decode().catch(() => {
            /* not loaded yet or broken: the browser decodes it on paint as usual */
          });
        });
      }
    },
    { rootMargin: margin },
  );
  for (const s of sections) io.observe(s);
  return () => io.disconnect();
}
