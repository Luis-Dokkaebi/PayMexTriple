"use client";

import { useEffect, useRef, useState } from "react";
import { MARK_PATH, MARK_VIEWBOX } from "../Brand";
import { VIDEO_PLACEHOLDER, VIDEO_SCENES, VIDEO_TITLE, toWebVTT, totalDuration, transcript } from "../../lib/onboarding/video";
import { ModalButton } from "../ModalButton";

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const CTRL = "grid h-10 min-w-10 place-items-center rounded-full px-2 text-sm font-semibold text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-sky-300";

/** Portada propia en SVG: línea de tiempo de las 8 escenas del guion. */
function Cover() {
  const total = totalDuration();
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label={`Portada: ${VIDEO_TITLE}`} className="h-full w-full">
      <defs>
        <linearGradient id="pmv-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0B3D2E" />
          <stop offset="1" stopColor="#070B14" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#pmv-bg)" />
      <path d="M0 250 C 120 230, 200 290, 320 240 S 520 170, 640 190" fill="none" stroke="#C8A24A" strokeWidth="2" opacity=".55" />
      <path d="M0 250 L 640 250" stroke="#19C37D" strokeWidth="2" strokeDasharray="6 8" opacity=".55" />
      <svg x="560" y="36" width="40" height="54" viewBox={MARK_VIEWBOX} aria-hidden>
        <path fillRule="evenodd" d={MARK_PATH} fill="#F7F7F5" />
      </svg>
      <text x="40" y="70" fill="#C8A24A" fontFamily="monospace" fontSize="13" letterSpacing="2">PAY MEX · VIDEO EXPLICATIVO</text>
      <text x="40" y="112" fill="#F7F7F5" fontFamily="sans-serif" fontSize="30" fontWeight="700">Cómo Pay Mex calcula</text>
      <text x="40" y="148" fill="#F7F7F5" fontFamily="sans-serif" fontSize="30" fontWeight="700">el riesgo cambiario</text>
      {VIDEO_SCENES.map((s) => {
        const x = 40 + (s.start / total) * 560;
        const w = ((s.end - s.start) / total) * 560 - 4;
        return (
          <g key={s.n}>
            <rect x={x} y="296" width={w} height="8" rx="4" fill="#19C37D" opacity={0.35 + s.n * 0.07} />
            <text x={x} y="322" fill="#A1A1AA" fontFamily="monospace" fontSize="10">{s.n}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Transcript() {
  return (
    <details className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <summary className="cursor-pointer text-sm font-semibold text-zinc-100">Transcripción completa</summary>
      <ol className="mt-3 space-y-3 text-sm">
        {transcript().map((t) => (
          <li key={t.time}>
            <p className="font-mono text-xs text-sky-300">{t.time} · {t.title}</p>
            <p className="text-zinc-300">{t.text}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}

function Storyboard() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-300">Guion y storyboard aprobables. Duración objetivo: {fmtTime(totalDuration())} (rango 1:30–2:00). Los valores de ejemplo deben rotularse «SIMULACIÓN» en pantalla.</p>
      <ol className="grid gap-3 md:grid-cols-2">
        {VIDEO_SCENES.map((s) => (
          <li key={s.n} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="font-mono text-xs text-zinc-500">Escena {s.n} · {fmtTime(s.start)}–{fmtTime(s.end)}</p>
            <p className="mt-1 font-semibold">{s.title}</p>
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
              {s.visuals.map((v) => <li key={v}>{v}</li>)}
            </ul>
            <p className="mt-2 text-sm italic">«{s.narration}»</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Reproductor con controles propios: reproducir/pausar, avance, subtítulos, volumen y pantalla completa. */
function Player({ src }: { src: string }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [vtt, setVtt] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [captions, setCaptions] = useState(true);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);

  // Subtítulos derivados del guion: válidos solo si el MP4 se grabó con ese guion.
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([toWebVTT()], { type: "text/vtt" }));
    setVtt(url);
    return () => URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    const track = video.current?.textTracks[0];
    if (track) track.mode = captions ? "showing" : "hidden";
  }, [captions, vtt]);

  useEffect(() => {
    if (!video.current) return;
    video.current.volume = volume;
    video.current.muted = muted;
  }, [volume, muted]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setFailed(true));
    else v.pause();
  };
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen?.();
  };

  if (failed) return <p role="alert" className="rounded-2xl border border-red-400/60 p-4 text-sm text-red-200">No se pudo cargar el video. Lee la transcripción mientras tanto.</p>;

  return (
    <div ref={box} className="group relative overflow-hidden rounded-2xl bg-black">
      <video
        ref={video}
        src={src}
        preload="metadata"
        playsInline
        crossOrigin="anonymous"
        aria-label={VIDEO_TITLE}
        className="aspect-video w-full"
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => setFailed(true)}
      >
        {vtt && <track kind="captions" src={vtt} srcLang="es" label="Español" default />}
      </video>
      <div className="flex flex-wrap items-center gap-1 bg-gradient-to-t from-black/90 to-black/60 px-2 py-1.5">
        <button type="button" onClick={toggle} aria-label={playing ? "Pausar" : "Reproducir"} className={CTRL}>{playing ? "❚❚" : "▶"}</button>
        <label className="flex min-w-[120px] flex-1 items-center gap-2 text-xs text-zinc-300">
          <span className="sr-only">Posición del video</span>
          <input type="range" min={0} max={duration || 0} step={0.5} value={time} onChange={(e) => { if (video.current) video.current.currentTime = Number(e.target.value); }} className="w-full accent-sky-400" />
          <span className="font-mono">{fmtTime(time)} / {fmtTime(duration)}</span>
        </label>
        <button type="button" onClick={() => setCaptions((c) => !c)} aria-pressed={captions} aria-label="Subtítulos" className={`${CTRL} ${captions ? "bg-white/20" : ""}`}>CC</button>
        <button type="button" onClick={() => setMuted((m) => !m)} aria-pressed={muted} aria-label={muted ? "Activar sonido" : "Silenciar"} className={CTRL}>{muted || volume === 0 ? "🔇" : "🔊"}</button>
        <label className="flex items-center"><span className="sr-only">Volumen</span>
          <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(e) => { setVolume(Number(e.target.value)); setMuted(false); }} className="w-20 accent-sky-400" />
        </label>
        <button type="button" onClick={fullscreen} aria-label="Pantalla completa" className={CTRL}>⛶</button>
      </div>
    </div>
  );
}

/**
 * Bloque del video. Sin un MP4 aprobado muestra un aviso honesto, nunca una animación muda como si fuera el video final.
 */
export function ExplainerVideo({ src }: { src: string | null }) {
  return (
    <div className="space-y-3">
      {src ? (
        <Player src={src} />
      ) : (
        <figure className="relative overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_80px_-30px_rgba(25,195,125,0.35)]">
          <div className="aspect-video"><Cover /></div>
          <figcaption className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-4 pb-3 pt-10">
            <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-[#070B14]">{VIDEO_PLACEHOLDER}</span>
            <span className="font-mono text-xs text-zinc-300">Duración objetivo {fmtTime(totalDuration())}</span>
          </figcaption>
        </figure>
      )}
      {!src && (
        <p className="text-xs leading-relaxed text-zinc-400">
          Todavía no hay un video grabado y aprobado. El reproductor (reproducir/pausar, subtítulos, volumen y pantalla completa) ya está listo y se activa cuando se cargue el MP4. Mientras tanto, lee la transcripción o el guion.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <ModalButton label="Ver guion y storyboard" title={`Guion · ${VIDEO_TITLE}`} wide className="min-h-10 rounded-full border border-white/20 px-4 text-sm font-semibold text-zinc-100 hover:bg-white/10">
          <Storyboard />
        </ModalButton>
      </div>
      <Transcript />
    </div>
  );
}
