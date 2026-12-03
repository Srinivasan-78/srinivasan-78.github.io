/* A label whose characters roll vertically on hover (PROMPT.md §7 Buttons).
   The hover listener is the static parent (.btn / .menu__link); only the
   inner track moves, so the hovered element never shifts under the pointer.
   The visible copy is the accessible name; the duplicate is aria-hidden. */
export default function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll__track">
        <span className="roll__label">{children}</span>
        <span className="roll__label" aria-hidden="true">
          {children}
        </span>
      </span>
    </span>
  );
}
