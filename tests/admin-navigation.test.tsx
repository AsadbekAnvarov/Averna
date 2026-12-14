import { cleanup,fireEvent,render,screen,waitFor } from "@testing-library/react";
import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
const m=vi.hoisted(()=>({query:""}));
vi.mock("next/navigation",()=>({useSearchParams:()=>new URLSearchParams(m.query)}));
import { PanelTabs } from "@/components/panel-tabs";
import { ADMIN_DASHBOARD_TABS,ADMIN_TAB_ALIASES } from "@/components/admin/dashboard-navigation";
const content={overview:<p>Overview content</p>,people:<p>People content</p>,insights:<p>Tools content</p>};
function shell(){return <PanelTabs tabs={ADMIN_DASHBOARD_TABS} aliases={ADMIN_TAB_ALIASES} wrapOnMobile content={content} storageKey="admin-test"/>}
describe("simplified admin navigation",()=>{
 beforeEach(()=>{sessionStorage.clear();m.query="";history.replaceState(null, "", "/")});afterEach(()=>{cleanup();vi.restoreAllMocks();history.replaceState(null, "", "/")});
 it("keeps three distinct primary tasks instead of a duplicate manage tab",()=>{render(shell());expect(screen.getAllByRole("button")).toHaveLength(3);expect(screen.queryByRole("button",{name:"Boshqarish"})).toBeNull();expect(screen.getByRole("button",{name:"Oʻquvchilar va qabul"})).toBeTruthy()});
 it("preserves old manage deep links through the tools alias",async()=>{m.query="tab=manage";render(shell());await waitFor(()=>expect(screen.getByRole("button",{name:"Tahlil va vositalar"}).getAttribute("aria-current")).toBe("page"));expect(sessionStorage.getItem("admin-test")).toBe("insights")});
 it("restores a remembered manage tab to the retained tools section",async()=>{sessionStorage.setItem("admin-test","manage");render(shell());await waitFor(()=>expect(screen.getByRole("button",{name:"Tahlil va vositalar"}).getAttribute("aria-current")).toBe("page"))});
 it("does not overlay mobile forms with the two-row primary tab bar",()=>{const {container}=render(shell());expect(container.querySelector('div[class*="sm:sticky"]')?.className).toContain("relative sm:sticky")});

 it("routes an old finance deep link to the non-financial overview",async()=>{m.query="tab=finance";render(shell());await waitFor(()=>expect(sessionStorage.getItem("admin-test")).toBe("overview"));expect(screen.queryByText("Moliya")).toBeNull()});
 it("replaces a remembered finance tab with overview",async()=>{sessionStorage.setItem("admin-test","finance");render(shell());await waitFor(()=>expect(sessionStorage.getItem("admin-test")).toBe("overview"))});
 it("switches tabs when browser storage is unavailable", () => {
   vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("Read disabled", "SecurityError"); });
   vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Write disabled", "SecurityError"); });
   render(shell());
   fireEvent.click(screen.getByRole("button", { name: "Oʻquvchilar va qabul" }));
   expect(screen.getByText("People content")).toBeTruthy();
 });
 it("scrolls to the literal ID in an encoded bookmark", async () => {
   m.query = "tab=people";
   history.replaceState(null, "", "/?tab=people#Class%20Notes");
   const el = document.createElement("div");
   el.id = "Class Notes";
   el.scrollIntoView = vi.fn();
   document.body.append(el);
   try {
     render(shell());
     await waitFor(() => expect(el.scrollIntoView).toHaveBeenCalledOnce());
     expect(screen.getByText("People content")).toBeTruthy();
   } finally {
     el.remove();
   }
 });
});
