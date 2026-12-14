import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SoundProvider, useSound } from "@/components/audio/sound-provider";

let pathname = "/settings";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

const buses: Array<ReturnType<typeof gain>> = [];
const nodes: Array<ReturnType<typeof player>> = [];
const contexts: MockContext[] = [];
const decode = vi.fn(async () => ({ duration: 60 }));
const connect = vi.fn((node: unknown) => node);
function gain() {
  return { value: -1, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() };
}
function player() {
  return { connect, disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), loop: false, loopEnd: 0 };
}
class MockContext {
  state = "suspended";
  destination = {};
  currentTime = 0;
  resume = vi.fn(async () => { this.state = "running"; });
  close = vi.fn(async () => { this.state = "closed"; });
  decodeAudioData = decode;
  constructor() { contexts.push(this); }
  createGain() {
    const control = gain();
    buses.push(control);
    return { gain: control, connect, disconnect: vi.fn() };
  }
  createBufferSource() {
    const node = player();
    nodes.push(node);
    return node;
  }
}
const fetchMock = vi.fn();
const ok = () => new Response(new Uint8Array([1, 2, 3]), { headers: { "Content-Type": "audio/mpeg" } });

function Probe() {
  const sound = useSound();
  return (
    <>
      <output aria-label="playback">{sound.playback}</output>
      <output aria-label="interface volume">{sound.prefs.uiVolume}</output>
      <output aria-label="background volume">{sound.prefs.ambientVolume}</output>
      <button onClick={sound.playAmbient}>Play background</button>
      <button onClick={sound.pauseAmbient}>Pause</button>
      <button onClick={() => sound.setPrefs({ ambientVolume: 0 })}>Mute background</button>
      <button onClick={() => sound.setPrefs({ scene: "rain" })}>Choose rain</button>
      <button onClick={() => sound.setPrefs({ uiVolume: 0 })}>Mute interface</button>
      <button onClick={() => sound.preview("notify")}>Preview</button>
    </>
  );
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const status = () => screen.getByLabelText("playback").textContent;
const mount = () => render(<SoundProvider><Probe /></SoundProvider>);

beforeEach(() => {
  pathname = "/settings";
  localStorage.clear();
  localStorage.setItem("averna_sound_ambient", "1");
  localStorage.setItem("averna_sound_scene", "focus");
  localStorage.setItem("averna_sound_ui", "1");
  localStorage.setItem("averna_sound_ui_volume", "0.43");
  localStorage.setItem("averna_sound_ambient_volume", "0.31");
  nodes.length = 0;
  buses.length = 0;
  contexts.length = 0;
  fetchMock.mockReset().mockImplementation(async () => ok());
  decode.mockReset().mockImplementation(async () => ({ duration: 60 }));
  vi.stubGlobal("AudioContext", MockContext);
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("keeps persisted settings silent until Play, and pauses rather than autoplaying on reload", async () => {
  const root = mount();
  expect(status()).toBe("idle");
  expect(screen.getByLabelText("background volume").textContent).toBe("0.31");
  expect(contexts).toHaveLength(0);
  expect(fetchMock).not.toHaveBeenCalled();
  press("Choose rain");
  expect(localStorage.getItem("averna_sound_scene")).toBe("rain");
  expect(fetchMock).not.toHaveBeenCalled();
  press("Play background");
  await waitFor(() => expect(status()).toBe("playing"));
  expect(contexts[0].resume).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith("/sound/studio-v1/rain.mp3", expect.objectContaining({ credentials: "omit" }));
  expect(nodes[0]).toMatchObject({ loop: true, loopEnd: 40 });
  press("Pause");
  expect(status()).toBe("paused");
  expect(nodes[0].stop).toHaveBeenCalledTimes(1);
  contexts[0].currentTime = 3;
  press("Play background");
  await waitFor(() => expect(status()).toBe("playing"));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  root.unmount();
  expect(contexts[0].close).toHaveBeenCalledTimes(1);
  mount();
  expect(status()).toBe("idle");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("uses separate buses and makes both zero-volume controls silent without new downloads", async () => {
  mount();
  press("Play background");
  await waitFor(() => expect(status()).toBe("playing"));
  expect(buses[0].setTargetAtTime).toHaveBeenLastCalledWith(0.43, 0, expect.any(Number));
  expect(buses[1].setTargetAtTime).toHaveBeenLastCalledWith(0.31, 0, expect.any(Number));
  press("Mute interface");
  press("Preview");
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(nodes[0].stop).not.toHaveBeenCalled();
  press("Mute background");
  press("Play background");
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(buses[0].setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number));
  expect(buses[1].setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number));
  expect(status()).toBe("paused");
});

it("chooses the alternate format only after the primary fails, with a truthful retry state", async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
  mount();
  press("Play background");
  await waitFor(() => expect(status()).toBe("playing"));
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    "/sound/studio-v1/focus.mp3", "/sound/studio-v1/focus.ogg",
  ]);
  press("Choose rain");
  fetchMock.mockImplementation(async () => new Response(null, { status: 404 }));
  press("Play background");
  await waitFor(() => expect(status()).toBe("error"));
  fetchMock.mockImplementation(async () => ok());
  press("Play background");
  await waitFor(() => expect(status()).toBe("playing"));
});

it("aborts a pending sound when paused and does not start a stale decode after changing scene", async () => {
  let finish: (response: Response) => void = () => {};
  fetchMock.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  mount();
  press("Play background");
  expect(status()).toBe("loading");
  const signal = fetchMock.mock.calls[0][1].signal as AbortSignal;
  press("Choose rain");
  expect(signal.aborted).toBe(true);
  press("Play background");
  await waitFor(() => expect(status()).toBe("playing"));
  finish(ok());
  await waitFor(() => expect(nodes).toHaveLength(1));
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  fireEvent(document, new Event("visibilitychange"));
  expect(status()).toBe("paused");
  expect(nodes[0].stop).toHaveBeenCalled();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  fireEvent(document, new Event("visibilitychange"));
  expect(status()).toBe("paused");
  expect(nodes).toHaveLength(1);
});

it("lazily plays only the active pack and never downloads audio on public routes, even when stored on", async () => {
  const root = mount();
  press("Preview");
  await waitFor(() => expect(nodes[0]?.start).toHaveBeenCalledWith(0, 4, 0.85));
  expect(fetchMock.mock.calls.map(([path]) => path)).toEqual(["/sound/studio-v1/ui-soft.mp3"]);
  root.unmount();
  pathname = "/";
  mount();
  press("Preview");
  press("Play background");
  expect(contexts).toHaveLength(1);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(status()).toBe("idle");
});
