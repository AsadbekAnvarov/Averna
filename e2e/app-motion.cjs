/** Local Chromium checks. Actual app components; synthetic sessions and text only.
 * Run with Node, esbuild, Chromium, and Playwright available in NODE_PATH. */
const assert = require("node:assert/strict");
const { mkdtempSync, readFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { execFileSync } = require("node:child_process");
const { build } = require("esbuild");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const nextStub = `
  import React, {useSyncExternalStore} from 'react';
  export default function Link({href,children,prefetch,scroll,...props}) {
    return <a href={href} {...props}>{children}</a>;
  }
  const subscribe = update => {
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  };
  export function usePathname(){ useSyncExternalStore(subscribe, () => location.pathname); return location.pathname; }
  export function useSearchParams(){ return new URLSearchParams(useSyncExternalStore(subscribe, () => location.search)); }
  const route = (url, replace) => {
    history[replace ? 'replaceState' : 'pushState']({}, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  const router = { push: url => route(url, false), replace: url => route(url, true) };
  export function useRouter(){ return router; }
`;
const auth = `
  import { createContext } from "react";
  export const SessionContext = createContext(null);
  export function useSession(){
    const role = new URLSearchParams(location.search).get('role') || 'STUDENT';
    return { status: 'authenticated', data: { user: { id: 'test', name: 'Synthetic', role } } };
  }
`;
const html = `<!doctype html><html class="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link href="/tailwind.css" rel="stylesheet"><link href="/emerald-portal.css" rel="stylesheet"><link href="/fixture.css" rel="stylesheet">
<script>const p=new URLSearchParams(location.search);
document.documentElement.dataset.gfx=p.get("gfx")||"full";
if(p.get("theme")==="light") document.documentElement.className="light";
if(p.get("contrast")==="high") document.documentElement.classList.add("contrast-high");</script></head>
<body><div id="root"></div><script src="/fixture.js"></script></body></html>`;

async function verify(page, url, opt) {
  const fail = [];
  page.on("pageerror", (err) => fail.push(err.message));
  await page.route("**/*", (route) => new URL(route.request().url()).host === new URL(url).host ? route.continue() : route.abort());
  await page.goto(url);
  if (opt.focus) await page.evaluate(() => document.body.classList.add("focus-mode"));
  const tabs = page.getByRole("navigation", { name: "Dashboard sections" });
  const lessons = tabs.getByRole("link", { name: "Learn" });
  const on = opt.reduce !== "reduce" && !opt.focus && !opt.lite;
  const duration = (locator) => locator.evaluate(el => getComputedStyle(el).transitionDuration);
  assert.equal((await duration(lessons)).includes("0.15s"), on, "tab transition follows all opt-outs");
  await lessons.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(/tab=learn/);
  assert.equal(await lessons.getAttribute("aria-current"), "page");
  assert.equal(await page.getByText("Student panel content stays visible.").evaluate(el => getComputedStyle(el).opacity), "1");
  await page.goBack();
  await page.waitForURL(url);
  assert.equal(await tabs.getByRole("link", {name:"Today"}).getAttribute("aria-current"), "page");
  assert.equal(await page.getByRole("navigation", {name:"Progress sections"}).getByRole("link",{name:"Overview"}).getAttribute("aria-current"),"page");
  await page.getByRole("button", {name:"Staff insights"}).click();
  assert.equal(await page.getByRole("button", {name:"Staff insights"}).getAttribute("aria-current"), "page");
  await page.getByText("Insights content").waitFor();

  if (opt.width < 1024) {
    const trigger = page.getByRole("button", { name: "Open navigation" });
    await trigger.click();
    const aside = page.getByRole("complementary", { name: "Navigation" });
    assert.equal(await aside.getAttribute("data-open"), "true");
    assert.equal(await aside.evaluate(el => getComputedStyle(el).animationName !== "none"), on, "drawer opening follows motion settings");
    assert.equal(await page.getByRole("button", {name:"Close navigation"}).evaluate(el => el === document.activeElement), true);
    await page.keyboard.press("Escape");
    await aside.waitFor({state:"hidden"});
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
  }

  // Native answer inputs and focus rings remain in place; keyboard selection
  // and geometry must be the same in every motion mode.
  const radio = page.getByRole("radio", { name: "TRUE", exact: true });
  const label = radio.locator("..");
  const choice = label.locator("span");
  const before = await choice.boundingBox();
  assert.equal((await duration(choice)).includes("0.135s"), on, "answer transition follows all opt-outs");
  await radio.focus();
  await page.keyboard.press("Space");
  assert.equal(await radio.isChecked(), true);
  assert.equal(await radio.evaluate(el => el === document.activeElement), true);
  const after = await choice.boundingBox();
  assert.deepEqual({width:after.width,height:after.height}, {width:before.width,height:before.height});
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.getByRole("radio", {name:"FALSE",exact:true}).isChecked(), true);

  const evidence = page.getByRole("button", {name:/Show in text/});
  await evidence.click();
  const mark = page.locator("mark[data-evidence='1']");
  assert.equal(await mark.evaluate(el => getComputedStyle(el).animationName !== "none"), on);
  assert.equal(await mark.evaluate(el => el === document.activeElement), true);
  assert.match(await mark.textContent(), /reuse abandoned warehouses/);
  if (opt.width < 1024) {
    await page.getByRole("button", { name: "Back to question 1" }).click();
    await mark.waitFor({ state: "detached" });
    assert.equal(await evidence.evaluate(el => el === document.activeElement), true);
  }
  assert.deepEqual(fail, []);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
}

(async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "averna-app-motion-"));
  let server;
  let browser;
  try {
    await build({
      entryPoints: [path.join(root, "tests/fixtures/app-motion.tsx")], bundle: true, jsx: "automatic",
      platform: "browser", format: "iife", outfile: path.join(dir,"fixture.js"),
      alias: { "@":root, react: path.join(root,"node_modules/react"), "react-dom": path.join(root,"node_modules/react-dom") },
      plugins: [{ name:"synthetic-session", setup(b) {
        const fixtures = {
          "next-auth/react": auth,
          "@/lib/auth": "export async function signOut() {}",
          "@/components/notification-bell": "export function NotificationBell(){return <a href='/notifications' aria-label='Notifications'>Notifications</a>}",
        };
        b.onResolve({ filter: /^(next\/(navigation|link)|next-auth\/react|@\/lib\/auth|@\/components\/notification-bell)$/ },({path}) => ({ path, namespace:"stub" }));
        b.onLoad({filter:/.*/,namespace:"stub"},({path:p}) => ({contents:fixtures[p] ?? nextStub,loader:"tsx",resolveDir:root}));
      }}],
    });
    execFileSync(process.execPath, [
      path.join(root,"node_modules/tailwindcss/lib/cli.js"), "-i",path.join(root,"app/globals.css"),
      "-o",path.join(dir,"tailwind.css"),"--minify",
    ],{cwd:root,stdio:"pipe"});
    server = http.createServer((req,res) => {
      const pathname = new URL(req.url,"http://localhost").pathname;
      if (pathname === "/emerald-portal.css") {
        res.setHeader("Content-Type", "text/css");
        return res.end(readFileSync(path.join(root, "app/emerald-portal.css")));
      }
      if (pathname === "/logo.png") {
        res.setHeader("Content-Type","image/png");
        return res.end(readFileSync(path.join(root,"public/logo.png")));
      }
      const file = ["fixture.js","fixture.css","tailwind.css"].find(f=>pathname==="/"+f);
      res.setHeader("Content-Type",file?.endsWith(".css") ? "text/css" : file ? "application/javascript" : "text/html");
      res.end(file ? readFileSync(path.join(dir,file)) : html);
    });
    await new Promise(r => server.listen(0,"127.0.0.1",r));
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || "/usr/bin/chromium",headless:true,args:["--no-sandbox"]});
    for (const opt of [
      {width:390,reduce:"no-preference"}, {width:1440,reduce:"no-preference"},
      {width:390,reduce:"reduce"}, {width:390,reduce:"no-preference",lite:true},
      {width:390,reduce:"no-preference",focus:true},
    ]) {
      const page = await browser.newPage({viewport:{width:opt.width,height:844},reducedMotion:opt.reduce});
      const url = "http://127.0.0.1:"+server.address().port+"/progress"+(opt.lite?"?gfx=lite":"");
      try { await verify(page,url,opt); }
      finally { await page.close(); }
    }
    for (const [role, route, navLabel, label] of [
      ["TEACHER", "/teacher/reviews", "Primary", "Reviews"],
      ["ADMIN", "/admin/analytics", "Asosiy boʻlimlar", "Tahlil"],
    ]) {
      const page = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:"no-preference"});
      try {
        await page.goto("http://127.0.0.1:" + server.address().port + route + "?role=" + role);
        const current = page.getByRole("navigation", {name:navLabel}).getByRole("link", {name:label, exact:true});
        assert.equal(await current.getAttribute("aria-current"), "page");
        assert.equal(await current.locator("span[aria-hidden]").evaluate(el => getComputedStyle(el).opacity), "1");
      } finally { await page.close(); }
    }
    for (const [width, theme, contrast] of [[320, "dark", false], [1440, "dark", false], [390, "light", false], [390, "dark", true]]) {
      const page = await browser.newPage({viewport:{width,height:870}, reducedMotion:"reduce"});
      const color = (loc, property="backgroundColor") => loc.evaluate((el, prop) => getComputedStyle(el)[prop], property);
      try {
        const base = "http://127.0.0.1:"+server.address().port+"/dashboard?fixture=student-emerald&theme="+theme+(contrast?"&contrast=high":"");
        const setup = baseUrl => page.route("**/*", route => new URL(route.request().url()).host === new URL(baseUrl).host ? route.continue() : route.abort());
        await setup(base);
        for (const [key, label, cardTitle] of [
          ["home","Today","Homework"], ["learn","Learn","Practice Studio"], ["progress","Progress","Band forecast"],
          ["class","Class","My class"], ["fun","Play","Word games"],
        ]) {
          if (contrast && key !== "home") break;
          await page.goto(base+"&tab="+key);
          const preview = page.locator("[data-student-dashboard]");
          const heading = page.getByRole("heading", { name:"Study dashboard" });
          const card = page.locator("[data-ui='card']").filter({has:page.getByRole("heading",{name:cardTitle,exact:true})});
          const tabNav = page.getByRole("navigation",{name:"Dashboard sections"});
          const active = tabNav.getByRole("link",{name:label,exact:true});
          assert.equal(await active.getAttribute("aria-current"),"page");
          const bounds = await heading.boundingBox();
          assert.ok(width < 1024 ? bounds.y > 55 : bounds.x > 255, "the app chrome doesn't cover the workspace title");
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),true);
          if (contrast) {
            assert.equal(await color(card),"rgba(5, 11, 14, 0.97)","high contrast keeps the shared contrasting card surface");
            await active.focus();
            assert.equal(await color(active,"outlineWidth"),"3px","keeps the high contrast focus ring");
            continue;
          }
          const shades = await preview.evaluate(el => {
            const style = getComputedStyle(el);
            const rgb = value => value.trim().replace(/^#([0-9a-f]{6})$/i, (_, hex) =>
              "rgb(" + [0,2,4].map(i => Number.parseInt(hex.slice(i,i + 2),16)).join(", ") + ")"
            );
            return Object.fromEntries(["canvas","surface","ink","muted","accent","line"].map(
              name => [name,rgb(style.getPropertyValue("--emerald-" + name))]
            ));
          });
          assert.equal(await color(preview),shades.canvas);
          assert.equal(await color(heading,"color"),shades.ink);
          assert.equal(await color(tabNav),shades.surface);
          assert.equal(await color(active,"color"),shades.accent);
          assert.notEqual(await color(active),await color(tabNav),"active tab must have its own shade");
          assert.equal(await color(active, "textDecorationLine"),"underline","selection has a non-color cue");
          assert.equal(await color(card),shades.surface);
          assert.equal(await color(card,"borderTopColor"),shades.line);
          assert.equal(await color(card.getByText("Your next step, at a glance."),"color"),shades.muted);
          if(key==="home") {
            const session = page.getByTestId("today-session");
            const cta = session.getByRole("link", { name:/^Start:/ });
            assert.equal(await color(cta),shades.accent);
            const foreground = await color(cta,"color");
            const luminance = rgb => rgb.match(/\d+/g).slice(0,3).map(Number).map(v=>v/255)
              .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
              .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
            const ratio = (a,b) => (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
            assert.ok(ratio(foreground,shades.accent)>=4.5,"Start has sufficient label contrast");
            assert.ok(ratio(shades.muted,shades.surface)>=4.5,"muted text stays legible on cards");
            const ten = session.getByRole("radio",{name:"10 min"});
            await ten.focus();
            await page.keyboard.press("ArrowRight");
            assert.equal(await session.getByRole("radio",{name:"20 min"}).isChecked(),true);
            assert.equal(await color(session.getByRole("radio",{name:"20 min"}).locator("..").locator("span"),"textDecorationLine"),"underline");
            assert.equal(await session.locator('a[aria-current="step"]').getByText("Next:").count(),1);
            assert.match(await color(session,"backgroundImage"),/^(linear|radial)-gradient/);
            if(process.env.STUDENT_QA_OUT){
              await page.screenshot({path:path.join(process.env.STUDENT_QA_OUT,`student-${theme}-${width}.png`), fullPage:true});
            }
          }
        }
      } finally { await page.close(); }
    }
    console.log("PASS: 7 app-motion and 4 student palette scenarios. All five dashboard tabs, dark and light interiors, high contrast, history and keyboard/focus.");
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(r => server.close(r));
    rmSync(dir,{recursive:true,force:true});
  }
})().catch(e => { console.error(e); process.exitCode=1; });
