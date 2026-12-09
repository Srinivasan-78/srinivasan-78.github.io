import { expect, test } from "@playwright/test";
import { FACTS } from "../lib/term/facts";
import { termFacts } from "../lib/term/source";

/* The team radio (components/egg/Terminal.tsx): a hidden console opened
   with ` or by typing "radio". It answers from repo facts only, and closes
   like every other dialog: Esc, focus back where it was. */

test("the radio's facts match the content modules", () => {
  /* lib/term/facts.ts is a generated copy; regenerate with
     `npx tsx lib/term/gen.ts` when this fails. */
  expect(FACTS).toEqual(termFacts());
});

test("the team radio opens with `, answers and closes back to the page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/", { waitUntil: "load" });
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-loading"), null, { timeout: 30_000 });

  const mark = page.locator("[data-s78-mark]");
  await mark.focus();
  await page.keyboard.press("Backquote");

  const radio = page.getByRole("dialog", { name: "Team radio" });
  await expect(radio).toBeVisible();
  const input = radio.getByLabel("Radio command");
  await expect(input).toBeFocused();
  await expect(page.locator("#app")).toHaveAttribute("inert", "");

  await input.pressSequentially("whoami");
  await input.press("Enter");
  const log = radio.getByRole("log");
  await expect(log).toContainText(FACTS.name);
  await expect(log).toContainText(FACTS.role);
  await expect(log).toContainText(FACTS.location);

  await input.pressSequentially("help");
  await input.press("Enter");
  await expect(log.getByRole("table", { name: "Commands" })).toBeVisible();
  await expect(log).toContainText("kubectl get projects");

  /* History: up recalls the last command. */
  await input.press("ArrowUp");
  await expect(input).toHaveValue("help");

  await input.press("Escape");
  await expect(radio).toHaveCount(0);
  await expect(mark).toBeFocused();
  await expect(page.locator("#app")).not.toHaveAttribute("inert", "");
  expect(errors).toEqual([]);
});
