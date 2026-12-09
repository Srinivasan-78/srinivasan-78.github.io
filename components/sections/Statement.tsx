/* Section 3 (§10): the valley of the page (intensity 3). One line at
   display size in Titillium, full measure, with the keywords carried by
   full white against muted text, never by red. The helmet glyph is the SVG placeholder for
   helmet-icon.riv (input `color`). */
export default function Statement() {
  return (
    <section className="statement section band has-contours" data-theme="dark" aria-labelledby="statement-title">
      <svg className="statement__glyph" viewBox="0 0 48 48" fill="none" aria-hidden="true" data-rive="helmet-icon">
        <path
          d="M6 27C6 15 14 7 25 7c10 0 17 7 17 17 0 3-1 5-2 6l-2 7c-1 2-2 3-4 3H19C11 40 6 34 6 27Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M25 19h16c1 2 1 4 1 6H28c-3 0-5-2-5-4 0-1 1-2 2-2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <h2 className="statement__line" id="statement-title" data-reveal>
        This site works like a <strong>vending machine</strong>.
      </h2>
      <p className="statement__sub">
        Static files. <strong>Nothing to crash</strong>, nothing tracking you, and every release can{" "}
        <strong>roll back in one step</strong>.
      </p>
    </section>
  );
}
