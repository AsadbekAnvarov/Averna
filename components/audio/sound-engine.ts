import { LOOP_SECONDS, SOUND_ROOT, UI_SOUNDS, type Scene, type UiPack, type UiSound } from "./sound-library";

const unit = (v: number) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;

/** Locally hosted recordings. Construct only inside the first relevant user gesture. */
export class SoundEngine {
  private readonly ctx: AudioContext;
  private readonly ui: GainNode;
  private readonly ambient: GainNode;
  private readonly effects = new Map<UiPack, Promise<AudioBuffer>>();
  private recent: { key: Scene; buffer: AudioBuffer } | null = null;
  private source: { node: AudioBufferSourceNode; level: GainNode; start: number; offset: number } | null = null;
  private pending: AbortController | null = null;
  private paused: { key: Scene; offset: number } | null = null;
  private uiLevel = 0;
  private uiRequest = 0;

  constructor() {
    const Ctx = window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) throw new Error("Web Audio is unavailable");
    this.ctx = new Ctx();
    this.ui = this.ctx.createGain();
    this.ambient = this.ctx.createGain();
    this.ui.gain.value = 0;
    this.ambient.gain.value = 0;
    this.ui.connect(this.ctx.destination);
    this.ambient.connect(this.ctx.destination);
  }

  // Call synchronously from the click, before a fetch, to unlock Safari/iOS.
  private async unlock() {
    if (this.ctx.state !== "running") await this.ctx.resume();
  }

  setUiVolume(value: number) {
    this.uiLevel = unit(value);
    if (!this.uiLevel) this.uiRequest++;
    this.ui.gain.setTargetAtTime(this.uiLevel, this.ctx.currentTime, 0.018);
  }

  setAmbientVolume(value: number) {
    this.ambient.gain.setTargetAtTime(unit(value), this.ctx.currentTime, 0.035);
  }

  private async buffer(paths: string[], signal?: AbortSignal): Promise<AudioBuffer> {
    for (const path of paths) {
      try {
        const res = await fetch(SOUND_ROOT + path, { signal, credentials: "omit", redirect: "error" });
        if (!res.ok || res.headers.get("content-type")?.includes("text/html")) throw new Error("Missing recording");
        return await this.ctx.decodeAudioData(await res.arrayBuffer());
      } catch (error) {
        if (signal?.aborted) throw error;
      }
    }
    throw new Error("Recording couldn't be played");
  }

  /** A five-slot sprite keeps each interface pack to one tiny, on-demand file. */
  async play(sound: UiSound, pack: UiPack) {
    if (!this.uiLevel) return;
    const request = ++this.uiRequest;
    const resumed = this.unlock();
    let recorded = this.effects.get(pack);
    if (!recorded) {
      recorded = this.buffer([`ui-${pack}.mp3`]);
      this.effects.set(pack, recorded);
      void recorded.catch(() => this.effects.delete(pack));
    }
    const [, sample] = await Promise.all([resumed, recorded]);
    // Don't play a queue of stale clicks when a sample finally downloads.
    if (request !== this.uiRequest || !this.uiLevel || document.visibilityState === "hidden") return;
    const source = this.ctx.createBufferSource();
    source.buffer = sample;
    source.connect(this.ui);
    source.onended = () => source.disconnect();
    source.start(0, UI_SOUNDS.indexOf(sound), 0.85);
  }

  async startScene(key: Scene): Promise<boolean> {
    this.stopScene();
    const request = new AbortController();
    this.pending = request;
    const resumed = this.unlock();
    try {
      const [, buffer] = await Promise.all([
        resumed,
        this.recent?.key === key ? this.recent.buffer : this.buffer([`${key}.mp3`, `${key}.ogg`], request.signal),
      ]);
      if (request.signal.aborted || document.visibilityState === "hidden") return false;
      const node = this.ctx.createBufferSource();
      const level = this.ctx.createGain();
      const start = this.ctx.currentTime;
      const length = Math.min(LOOP_SECONDS[key], buffer.duration);
      const offset = this.paused?.key === key ? this.paused.offset % length : 0;
      node.buffer = buffer;
      node.loop = true;
      // Some Vorbis decoders append block padding after the mastered seam.
      node.loopEnd = length;
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(1, start + 0.18);
      node.connect(level).connect(this.ambient);
      node.onended = () => { node.disconnect(); level.disconnect(); };
      node.start(start, offset);
      this.recent = { key, buffer }; // only one long decoded scene is retained
      this.source = { node, level, start, offset };
      return true;
    } catch (error) {
      if (request.signal.aborted) return false;
      request.abort();
      throw error;
    } finally {
      if (this.pending === request) this.pending = null;
    }
  }

  stopScene() {
    this.pending?.abort();
    this.pending = null;
    const active = this.source;
    this.source = null;
    if (!active || !this.recent) return;
    const time = this.ctx.currentTime;
    this.paused = { key: this.recent.key, offset: active.offset + Math.max(0, time - active.start) };
    const stop = time + 0.08;
    active.level.gain.cancelScheduledValues(time);
    active.level.gain.setTargetAtTime(0, time, 0.015);
    active.node.stop(stop);
  }

  dispose() {
    this.stopScene();
    this.uiRequest++;
    void this.ctx.close().catch(() => {});
  }
}
