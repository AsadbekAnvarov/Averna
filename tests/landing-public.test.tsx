import type { ComponentPropsWithoutRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import HomePage, { generateMetadata } from "@/app/page";
import publicTheme from "@/components/landing/public-theme.module.css";
import AboutPage from "@/app/about/page";
import { LANDING_COPY, LANDING_LANGS } from "@/components/landing/copy";

const choice = vi.hoisted(() => ({ lang: "uz" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: choice.lang }) }),
  headers: async () => ({ get: () => "en" }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: (props: ComponentPropsWithoutRef<"a">) => <a {...props} />,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const contacts = ["tel:+998913006600", "https://t.me/avernalcmanager", "https://maps.app.goo.gl/nrrP1TPuxxkjaiPz5"];
const networks = ["https://www.instagram.com/averna_lc/", "https://t.me/averna_lc", "https://www.facebook.com/profile.php?id=61583248401582"];

describe.each(LANDING_LANGS)("public pages in %s", (lang) => {
  it.each(["home", "about"])("keeps verified social links in the %s footer", async (page) => {
    choice.lang = lang;
    const { container } = render(page === "home" ? await HomePage() : await AboutPage());
    expect(container.firstElementChild?.getAttribute("lang")).toBe(lang);
    expect(within(screen.getByRole("link", { name: "Averna" })).getByText("Averna").className).not.toContain("hidden");
    const footer = screen.getByRole("contentinfo");
    for (const href of networks) {
      const link = footer.querySelector(`a[href="${href}"]`);
      expect(link?.textContent?.trim()).toBeTruthy();
      expect(link?.classList.contains("min-h-11")).toBe(true);
      expect(link?.getAttribute("target")).toBe("_blank");
      expect(link?.getAttribute("rel")).toContain("noopener");
    }
    expect(footer.querySelector('a[href="https://t.me/avernalcmanager"]')).toBeNull();
  });

  it("presents just one registration and one sign-in action plus centre information", async () => {
    choice.lang = lang;
    const t = LANDING_COPY[lang];
    const { container } = render(await HomePage());
    expect(screen.getByRole("heading", { level: 1, name: `${t.hero.titleLead} ${t.hero.titleAccent}` })).toBeTruthy();
    const main = screen.getByRole("main");
    const register = within(main).getByRole("link", { name: t.nav.signUp });
    const signIn = within(main).getByRole("link", { name: t.nav.signIn });
    expect(register.getAttribute("href")).toBe("/auth/signup");
    expect(signIn.getAttribute("href")).toBe("/auth/signin");
    expect(register.classList.contains(publicTheme.primary)).toBe(true);
    expect(signIn.classList.contains(publicTheme.primary)).toBe(false);
    expect(within(main).getAllByRole("link")).toHaveLength(2);
    expect(container.querySelectorAll('a[href="/auth/signin"]')).toHaveLength(1);
    expect(container.querySelectorAll('a[href="/auth/signup"]')).toHaveLength(1);
    expect(within(main).getByRole("heading", { name: t.about.title })).toBeTruthy();
    expect(within(main).getByText(t.about.groupBody)).toBeTruthy();
    expect(within(main).getByText(t.about.personalBody)).toBeTruthy();
    expect(container.querySelector("form, figure, #trial, #reading-warmup, a[href^='/try'], a[href*='#trial'], a[href*='releases']"))
      .toBeNull();
    expect(within(screen.getByRole("contentinfo")).getByRole("link", { name: t.nav.about }).getAttribute("href")).toBe("/about");
    expect((await generateMetadata()).description).toBe(t.hero.subtitle);
  });

  it("keeps the trial form and contacts in a directly linkable section of About", async () => {
    choice.lang = lang;
    const t = LANDING_COPY[lang];
    const { container } = render(await AboutPage());
    const section = within(screen.getByRole("region", { name: t.free.title }));
    const target = container.querySelector("#trial");
    expect(target?.querySelector("form")).toBeTruthy();
    expect(section.getByLabelText(t.form.name)).toBeTruthy();
    expect(section.getByLabelText(t.form.phone)).toBeTruthy();
    expect(section.getByRole("button", { name: t.form.submit })).toBeTruthy();
    for (const href of contacts) expect(target?.querySelector(`a[href="${href}"]`)).toBeTruthy();
    expect(container.querySelector('a[href="/#trial"]')).toBeNull();
  });
});

it("keeps admissions contacts available through a failed trial request and retry", async () => {
  choice.lang = "ru";
  const { form } = LANDING_COPY.ru;
  const post = vi.fn()
    .mockResolvedValueOnce({ ok: false, json: async () => ({ error: "invalid_phone" }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });
  vi.stubGlobal("fetch", post);
  const { container } = render(await AboutPage());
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
