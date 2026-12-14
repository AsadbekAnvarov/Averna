"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SoundEngine } from "./sound-engine";
import { SCENES, UI_PACKS, type Scene, type UiPack, type UiSound } from "./sound-library";

type SoundType = UiSound | "click";
type Playback = "idle" | "loading" | "playing" | "paused" | "error";

export interface SoundPrefs {
  ui: boolean;
  uiPack: UiPack;
  uiVolume: number;
  ambient: boolean;
  scene: Scene;
  ambientVolume: number;
}

interface SoundCtx {
  prefs: SoundPrefs;
  uiOn: boolean;
  ambientOn: boolean;
  playback: Playback;
  previewFailed: boolean;
  play: (sound: SoundType) => void;
  preview: (sound: UiSound, pack?: UiPack) => void;
  playAmbient: () => void;
  pauseAmbient: () => void;
  setPrefs: (patch: Partial<SoundPrefs>) => void;
}

const DEFAULTS: SoundPrefs = {
  ui: false,
  uiPack: "soft",
  uiVolume: 0.6,
  ambient: false,
  scene: "focus",
  ambientVolume: 0.5,
};

// Unchanged keys from the previous audio system.
const K = {
  ui: "averna_sound_ui",
  uiPack: "averna_sound_ui_pack",
  uiVolume: "averna_sound_ui_volume",
  ambient: "averna_sound_ambient",
  scene: "averna_sound_scene",
  ambientVolume: "averna_sound_ambient_volume",
} as const;

function readPrefs(): SoundPrefs {
  try {
    const volume = (k: string, d: number) => {
      const value = parseFloat(localStorage.getItem(k) ?? "");
      return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : d;
    };
    return {
      ui: localStorage.getItem(K.ui) === "1",
      uiPack: UI_PACKS.find(({ key }) => key === localStorage.getItem(K.uiPack))?.key ?? DEFAULTS.uiPack,
      uiVolume: volume(K.uiVolume, DEFAULTS.uiVolume),
      ambient: localStorage.getItem(K.ambient) === "1",
      scene: SCENES.find(({ key }) => key === localStorage.getItem(K.scene))?.key ?? DEFAULTS.scene,
      ambientVolume: volume(K.ambientVolume, DEFAULTS.ambientVolume),
    };
  } catch {
    return DEFAULTS;
  }
}

function writePrefs(p: SoundPrefs) {
  try {
    localStorage.setItem(K.ui, p.ui ? "1" : "0");
    localStorage.setItem(K.uiPack, p.uiPack);
    localStorage.setItem(K.uiVolume, String(p.uiVolume));
    localStorage.setItem(K.ambient, p.ambient ? "1" : "0");
    localStorage.setItem(K.scene, p.scene);
    localStorage.setItem(K.ambientVolume, String(p.ambientVolume));
  } catch {
    // Memory-only when browser storage is blocked.
  }
}

const noop = () => {};
const Ctx = createContext<SoundCtx | null>(null);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const portal = !!path && !/^(?:\/$|\/(?:about|auth|try)(?:\/|$))/.test(path);
  const [prefs, setPrefsState] = useState<SoundPrefs>(DEFAULTS);
  const [playback, setPlayback] = useState<Playback>("idle");
  const [previewFailed, setPreviewFailed] = useState(false);
  const engine = useRef<SoundEngine | null>(null);
  const current = useRef(prefs);
  const request = useRef(0);

  const pauseAmbient = useCallback(() => {
    request.current++;
    engine.current?.stopScene();
    setPlayback((status) => status === "idle" ? status : "paused");
  }, []);

  const apply = useCallback((next: SoundPrefs) => {
    const prev = current.current;
    current.current = next;
    setPrefsState(next);
    engine.current?.setUiVolume(next.ui ? next.uiVolume : 0);
    engine.current?.setAmbientVolume(next.ambient ? next.ambientVolume : 0);
    if (next.scene !== prev.scene || (!next.ambient && prev.ambient) || (!next.ambientVolume && prev.ambientVolume)) {
      pauseAmbient();
    }
    if (next.uiPack !== prev.uiPack || !next.ui) setPreviewFailed(false);
  }, [pauseAmbient]);

  const setPrefs = useCallback((patch: Partial<SoundPrefs>) => {
    const next = { ...current.current, ...patch };
    apply(next);
    writePrefs(next);
  }, [apply]);

  useEffect(() => {
    apply(readPrefs());
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith("averna_sound_")) apply(readPrefs());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [apply]);

  const getEngine = useCallback(() => {
    if (!engine.current) {
      const p = current.current;
      engine.current = new SoundEngine();
      engine.current.setUiVolume(p.ui ? p.uiVolume : 0);
      engine.current.setAmbientVolume(p.ambient ? p.ambientVolume : 0);
    }
    return engine.current;
  }, []);

  const preview = useCallback((sound: UiSound, pack?: UiPack) => {
    const p = current.current;
    if (!portal || !p.ui || !p.uiVolume || document.visibilityState === "hidden") return;
    setPreviewFailed(false);
    try {
      void getEngine().play(sound, pack ?? p.uiPack).catch(() => setPreviewFailed(true));
    } catch {
      setPreviewFailed(true);
    }
  }, [getEngine, portal]);

  const play = useCallback((sound: SoundType) => {
    // Toast/programmatic sounds never create or unlock audio on initial load.
    if (engine.current && current.current.ui) preview(sound === "click" ? "tap" : sound);
  }, [preview]);

  const playAmbient = useCallback(() => {
    const p = current.current;
    if (!portal || !p.ambient || !p.ambientVolume || document.visibilityState === "hidden") return;
    const id = ++request.current;
    setPlayback("loading");
    try {
      void getEngine().startScene(p.scene).then(
        (playing) => { if (id === request.current) setPlayback(playing ? "playing" : "paused"); },
        () => { if (id === request.current) setPlayback("error"); },
      );
    } catch {
      setPlayback("error");
    }
  }, [getEngine, portal]);

  useEffect(() => {
    if (!portal || !prefs.ui) return;
    const onClick = (event: MouseEvent) => {
      if (!event.isTrusted) return;
      const element = (event.target as Element | null)?.closest?.("button, a, [role='button'], [role='tab']");
      if (!element || element.matches(":disabled, [aria-disabled='true']") || element.closest("[data-no-sound]")) return;
      preview("tap");
    };
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      play(detail === "success" ? "success" : detail === "error" ? "error" : "notify");
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("averna-toast", onToast);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("averna-toast", onToast);
    };
  }, [portal, prefs.ui, play, preview]);

  useEffect(() => {
    const onHidden = () => { if (document.visibilityState === "hidden") pauseAmbient(); };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", pauseAmbient);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", pauseAmbient);
    };
  }, [pauseAmbient]);
  useEffect(() => {
    if (!portal) {
      pauseAmbient();
      engine.current?.dispose();
      engine.current = null;
    }
  }, [portal, pauseAmbient]);
  useEffect(() => () => {
    request.current++;
    engine.current?.dispose();
    engine.current = null;
  }, []);

  return (
    <Ctx.Provider value={{ prefs, uiOn: prefs.ui, ambientOn: prefs.ambient, playback, previewFailed, play, preview, playAmbient, pauseAmbient, setPrefs }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSound(): SoundCtx {
  return useContext(Ctx) ?? {
    prefs: DEFAULTS, uiOn: false, ambientOn: false, playback: "idle", previewFailed: false,
    play: noop, preview: noop, playAmbient: noop, pauseAmbient: noop, setPrefs: noop,
  };
}
