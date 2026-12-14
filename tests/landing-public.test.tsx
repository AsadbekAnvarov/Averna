import type { ComponentPropsWithoutRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import HomePage from "@/app/page";
import AboutPage from "@/app/about/page";
import { LANDING_COPY, LANDING_LANGS } from "@/components/landing/copy";
import { TRY_COPY } from "@/components/landing/try-copy";

const choice = vi.hoisted(() => ({ lang: "uz" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: choice.lang }) }),
  headers: async () => ({ get: () => "en" }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: (props: ComponentPropsWithoutRef<"a">) => <a {...props} />,
}));
vi.mock("@/lib/landing-stats", () => ({
  getLandingStats: async () => ({ students: null, tests: 700 }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const contacts = ["tel:+998913006600", "https://t.me/avernalcmanager", "https://maps.app.goo.gl/nrrP1TPuxxkjaiPz5"];
const networks = ["https://www.instagram.com/averna_lc/", "https://t.me/averna_lc", "https://www.facebook.com/profile.php?id=61583248401582"];

describe.each(LANDING_LANGS)("public pages in %s", (lang) => {
  it.each(["home", "about"])("separates admissions from social links on %s", async (page) => {
    choice.lang = lang;
    const { container } = render(page === "home" ? await HomePage() : await AboutPage());
    expect(container.firstElementChild?.getAttribute("lang")).toBe(lang);
    const wordmark = within(screen.getByRole("link", { name: "Averna" })).getByText("Averna");
    expect(wordmark.className).not.toMatch(/hidden|min-\[420px\]/);
    const main = screen.getByRole("main");
    const footer = screen.getByRole("contentinfo");
    for (const [area, urls] of [[main, contacts], [footer, networks]] as const) {
      for (const href of urls) {
        const link = area.querySelector(`a[href="${href}"]`);
        expect(link?.textContent?.trim()).toBeTruthy();
        expect(link?.classList.contains("min-h-11")).toBe(true);
        if (href.startsWith("https:")) {
          expect(link?.getAttribute("target")).toBe("_blank");
          expect(link?.getAttribute("rel")).toContain("noopener");
        }
      }
    }
    expect(footer.querySelector('a[href="https://t.me/avernalcmanager"]')).toBeNull();
    expect(container.querySelector('a[href="tel:+"]')).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    if (page === "about") expect(main.querySelector('a[href="/#trial"]')).not.toBeNull();
  });

  it("takes visitors directly to the full test or the form while keeping a separate warmup", async () => {
    choice.lang = lang;
    const t = LANDING_COPY[lang];
    const { container } = render(await HomePage());
    expect(screen.getByRole("heading", { level: 1, name: `${t.hero.titleLead} ${t.hero.titleAccent}` }).textContent).toContain(t.hero.titleAccent);
    expect(container.textContent).not.toMatch(/(09:00|19:00)–21:00/);
    expect(screen.getByRole("figure").textContent).toContain(t.sample.title);
    expect(screen.getByRole("link", { name: t.hero.ctaPrimary }).getAttribute("href")).toBe("#trial");
    const trial = container.querySelectorAll<HTMLElement>("#trial");
    expect(trial).toHaveLength(1);
    const warmup = container.querySelector("#reading-warmup");
    expect(warmup?.querySelector('a[href="/try"]')).toBeNull();
    const hero = screen.getByRole("region", { name: t.hero.titleLead + " " + t.hero.titleAccent });
    const art = hero.querySelector("svg:has(path)");
    expect(art?.getAttribute("aria-hidden")).toBe("true");
    expect(art?.getAttribute("focusable")).toBe("false");
    expect(hero.querySelector('[data-av-public-action="trial"]')?.getAttribute("href")).toBe("#trial");
    expect(hero.querySelector('[data-av-public-action="quiz"]')?.getAttribute("href")).toBe("/try");
    expect(hero.querySelectorAll("a.bg-brand")).toHaveLength(1);
    expect(hero.querySelector("a.bg-brand")?.getAttribute("href")).toBe("#trial");
    expect(hero.querySelector("a.bg-brand")?.classList.contains("av-press")).toBe(true);
    expect(within(hero).getByRole("link", { name: TRY_COPY[lang].link }).getAttribute("href")).toBe("/try");
    expect(hero.querySelector('a[href="#reading-warmup"]')).toBeNull();
    expect(within(warmup as HTMLElement).getByRole("status").textContent).toBe("");
    expect(warmup!.compareDocumentPosition(trial[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const name = within(trial[0]).getByLabelText(t.form.name);
    expect(name.closest("form")).not.toBeNull();
    expect(name.compareDocumentPosition(screen.getByRole("heading", { name: t.steps.title })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

it("keeps admissions contacts available through a failed trial request and retry", async () => {
  choice.lang = "ru";
  const { form } = LANDING_COPY.ru;
  const post = vi.fn()
    .mockResolvedValueOnce({ ok: false, json: async () => ({ error: "invalid_phone" }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });
  vi.stubGlobal("fetch", post);
  const { container } = render(await HomePage());
  fireEvent.change(screen.getByLabelText(form.name), { target: { value: "Test" } });
  fireEvent.change(screen.getByLabelText(form.phone), { target: { value: "123" } });
  fireEvent.click(screen.getByRole("button", { name: form.submit }));
  expect((await screen.findByRole("alert")).textContent).toContain(form.errors.invalid_phone);
  expect(container.querySelector('a[href="tel:+998913006600"]')).not.toBeNull();
  fireEvent.change(screen.getByLabelText(form.phone), { target: { value: "+998 90 123 45 67" } });
  fireEvent.click(screen.getByRole("button", { name: form.times.evening }));
  fireEvent.click(screen.getByRole("button", { name: form.submit }));
  expect((await within(container.querySelector("#trial")!).findByRole("status")).textContent).toContain(form.successTitle);
  expect(post).toHaveBeenCalledTimes(2);
  expect(post.mock.calls[1][0]).toBe("/api/public/trial");
  expect(JSON.parse(post.mock.calls[1][1].body)).toMatchObject({ name: "Test", time: "evening" });
  expect(container.querySelector('a[href="https://t.me/avernalcmanager"]')).not.toBeNull();
});
