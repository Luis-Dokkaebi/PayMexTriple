"use client";

import { useCallback, useState, type ReactNode } from "react";
import { EXPERIENCE_PROFILES, type Experience } from "../../lib/onboarding/experience";
import { VIDEO_SUBTITLE, VIDEO_TITLE, resolveVideoSource } from "../../lib/onboarding/video";
import { ExplainerVideo } from "./ExplainerVideo";
import { HowToGuide } from "./HowToGuide";
import { PhoneAppModal } from "./PhoneAppModal";

/**
 * URL pública opcional del MP4 aprobado (NEXT_PUBLIC_PAYMEX_EXPLAINER_VIDEO_URL). Next la incrusta al compilar;
 * si no existe o no es un MP4 por HTTPS, se muestra «Video explicativo en preparación».
 */
const VIDEO_SRC = resolveVideoSource(process.env.NEXT_PUBLIC_PAYMEX_EXPLAINER_VIDEO_URL);

const STORY = ["Entender la operación", "Medir el riesgo", "Comparar alternativas", "Documentar la decisión"] as const;

/** Primer bloque de cada sitio: video explicativo, vista de teléfono y guía de uso, iguales en C, B y A. */
export function StartHere({ experience, incisoDemo }: { experience: Experience; incisoDemo?: ReactNode }) {
  const profile = EXPERIENCE_PROFILES[experience];
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStep, setGuideStep] = useState(0);
  // Callbacks estables: el modal reenfoca el panel si su onClose cambia en cada render.
  const closePhone = useCallback(() => setPhoneOpen(false), []);
  const closeGuide = useCallback(() => setGuideOpen(false), []);
  const openPhoneFromGuide = useCallback(() => {
    setGuideOpen(false);
    setPhoneOpen(true);
  }, []);

  return (
    <section id="empieza-aqui" aria-labelledby="empieza-aqui-title" className="relative overflow-hidden border-b border-white/10 bg-[#070B14] px-4 py-10 text-zinc-100 lg:py-14">
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-emerald-500/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 right-0 h-[420px] w-[420px] rounded-full bg-sky-500/10 blur-3xl" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-pm-gold">Empieza aquí · Experiencia {profile.id} · {profile.audience}</p>
          <h2 id="empieza-aqui-title" className="mt-3 text-balance text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{VIDEO_TITLE}</h2>
          <p className="mt-4 max-w-xl text-lg text-zinc-300">{VIDEO_SUBTITLE}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button type="button" onClick={() => setPhoneOpen(true)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-pm-accent px-6 text-base font-semibold text-pm-ink shadow-[0_10px_30px_-10px_rgba(25,195,125,0.7)] hover:brightness-110">
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" /></svg>
              Ver como aplicación del teléfono
            </button>
            <button type="button" onClick={() => setGuideOpen(true)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/25 px-6 text-base font-semibold hover:bg-white/10">
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01" /></svg>
              Cómo usar la plataforma
            </button>
          </div>
          <ol aria-label="La historia de Pay Mex en cuatro pasos" className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STORY.map((s, i) => (
              <li key={s} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <span className="font-mono text-xs text-pm-accent">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-1 text-sm font-medium leading-snug">{s}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-zinc-400"><strong className="text-zinc-200">En este sitio:</strong> {profile.goal}</p>
        </div>
        <div className="min-w-0">
          <ExplainerVideo src={VIDEO_SRC} />
        </div>
      </div>
      <PhoneAppModal open={phoneOpen} onClose={closePhone} profile={profile} incisoDemo={incisoDemo} />
      <HowToGuide open={guideOpen} onClose={closeGuide} step={guideStep} onStep={setGuideStep} profile={profile} onOpenPhone={openPhoneFromGuide} />
    </section>
  );
}
