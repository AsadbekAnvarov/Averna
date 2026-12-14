export type UiSound = "tap" | "toggle" | "success" | "error" | "notify";
export type UiPack = "soft" | "glass" | "minimal";
export type Scene = "focus" | "rain" | "ocean" | "night" | "cosmos";

export const SOUND_ROOT = "/sound/studio-v1/";
export const LOOP_SECONDS: Readonly<Record<Scene, number>> = { focus: 48, rain: 40, ocean: 50, night: 38, cosmos: 49 };
export const UI_SOUNDS: readonly UiSound[] = ["tap", "toggle", "success", "error", "notify"];
export const UI_PACKS: ReadonlyArray<{ key: UiPack; label: string; desc: string }> = [
  { key: "soft", label: "Wood", desc: "Warm desk taps and piano cues" },
  { key: "glass", label: "Glass", desc: "A light glass chime" },
  { key: "minimal", label: "Minimal", desc: "Short, discreet taps" },
];

// Keep the original IDs so saved settings survive this audio refresh.
export const SCENES: ReadonlyArray<{ key: Scene; label: string; desc: string; emoji: string }> = [
  { key: "focus", label: "Quiet Piano", desc: "A slow melody on an acoustic grand", emoji: "🎹" },
  { key: "rain", label: "Soft Rain", desc: "A recording of steady rain", emoji: "🌧️" },
  { key: "ocean", label: "Ocean Waves", desc: "Waves washing over small stones", emoji: "🌊" },
  { key: "night", label: "Quiet Library", desc: "The soft room tone of an empty library", emoji: "📖" },
  { key: "cosmos", label: "After Hours", desc: "A quieter piano piece with longer pauses", emoji: "🌙" },
];
