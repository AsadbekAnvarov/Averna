"use client";

import { useRef, useState } from "react";
import { Minus, Plus, RefreshCw, X, ZoomIn } from "lucide-react";

const control = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-2 text-sm font-medium hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-40";

/** Keep the learner in the same exam tab. No new window, navigation or clock reset. */
export function Task1Image({ src, alt }: { src: string; alt: string }) {
  return <Diagram key={src} src={src} alt={alt} />;
}

function Diagram({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [opened, setOpened] = useState(false);
  const [zoom, setZoom] = useState(100);
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const image = attempt && src.startsWith("/api/writing/charts/") ? src + "?retry=" + attempt : src;

  const reset = () => {
    setZoom(100);
    if (viewport.current) { viewport.current.scrollTop = 0; viewport.current.scrollLeft = 0; }
  };
  const close = () => { dialog.current?.close(); setOpened(false); };
  const open = () => {
    reset();
    setOpened(true);
    dialog.current?.showModal();
  };

  if (failed) return (
    <div role="alert" className="mt-5 rounded-xl border border-amber-400/40 p-4 text-sm text-gray-200">
      The original Task 1 diagram couldn’t load. Retry without leaving your answer.
      <button type="button" className="mt-2 flex min-h-11 items-center gap-2 rounded-lg border border-white/20 px-4"
        onClick={() => { setAttempt(n => n + 1); setFailed(false); }}>
        <RefreshCw size={16} aria-hidden /> Retry diagram
      </button>
    </div>
  );

  return <figure className="mt-5 min-w-0">
    <button type="button" className="block w-full cursor-zoom-in overflow-hidden rounded-lg border border-white/15 bg-[#fff] p-2 text-[#18242e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
      aria-label={"Enlarge " + alt} aria-haspopup="dialog" onClick={open}>
      {/* Original supplied bytes. Never crop an axis, transform a scan or invent replacement data. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={attempt} src={image} alt={alt} referrerPolicy="no-referrer" className="mx-auto h-auto max-h-[70vh] w-auto max-w-full"
        onError={() => { if (opened) close(); setFailed(true); }} />
      <span className="mt-1 inline-flex min-h-9 items-center gap-2 text-sm font-medium"><ZoomIn size={16} aria-hidden /> Enlarge diagram</span>
    </button>
    <dialog ref={dialog} aria-label={alt} onClose={() => setOpened(false)}
      className="m-auto w-[96vw] max-w-[1100px] overflow-hidden rounded-lg border-0 bg-[#fff] p-0 text-[#18242e] backdrop:bg-black/75">
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-black/15 p-1">
        <div className="flex items-center">
          <button type="button" aria-label="Zoom out" className={control} disabled={zoom <= 100} onClick={() => setZoom(z => z - 50)}><Minus size={18} aria-hidden /></button>
          <button type="button" aria-label="Reset zoom" className={control} onClick={reset}><span aria-live="polite">{zoom}%</span></button>
          <button type="button" aria-label="Zoom in" className={control} disabled={zoom >= 300} onClick={() => setZoom(z => z + 50)}><Plus size={18} aria-hidden /></button>
        </div>
        <button type="button" className={control} onClick={close}><X size={18} aria-hidden /> Close</button>
      </div>
      <div ref={viewport} className="max-h-[72dvh] overflow-auto overscroll-contain" tabIndex={0} aria-label="Diagram, scroll to pan">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {opened && <img src={image} alt={alt} referrerPolicy="no-referrer" className="block h-auto max-w-none" style={{ width: zoom + "%" }}
          onError={() => { close(); setFailed(true); }} />}
      </div>
    </dialog>
  </figure>;
}
