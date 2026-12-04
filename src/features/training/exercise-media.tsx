"use client";

import { useEffect, useState } from "react";
import { animUrl, GROUP_LABEL, photoUrls, thumbUrl, type CatalogExercise } from "@/lib/training/exercises";
import { cn } from "@/components/ui/cn";

/**
 * Mostra como se faz o exercício: a animação 3D do FORGE quando existe;
 * senão, as fotos de início e fim alternando sozinhas.
 */
export function ExerciseMedia({ exercise, className }: { exercise: CatalogExercise; className?: string }) {
  const anim = animUrl(exercise);
  return (
    <figure className={cn("overflow-hidden rounded-lg border border-line-soft bg-[#06231a]", className)}>
      {anim ? (
        <video
          key={anim}
          src={anim}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster={thumbUrl(exercise)}
          aria-label={`Animação do exercício ${exercise.name}`}
          className="aspect-square w-full object-cover"
        />
      ) : (
        <PhotoLoop exercise={exercise} />
      )}
      <figcaption className="sr-only">Demonstração de {exercise.name}</figcaption>
    </figure>
  );
}

function PhotoLoop({ exercise }: { exercise: CatalogExercise }) {
  const [a, b] = photoUrls(exercise);
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setStep((s) => 1 - s), 1300);
    return () => window.clearInterval(id);
  }, [exercise.id]);
  return (
    <div className="relative aspect-[3/2] w-full bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a} alt={`${exercise.name}: posição inicial`} className="absolute inset-0 size-full object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={b}
        alt={`${exercise.name}: posição final`}
        className={cn("absolute inset-0 size-full object-cover transition-opacity duration-500", step ? "opacity-100" : "opacity-0")}
      />
      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white">
        {step ? "Fim" : "Início"}
      </span>
    </div>
  );
}

/** Painel com mídia, grupo, músculos e dicas. */
export function ExerciseInfo({ exercise }: { exercise: CatalogExercise }) {
  return (
    <div className="flex flex-col gap-4">
      <ExerciseMedia exercise={exercise} />
      <div>
        <p className="text-xs text-muted">
          {GROUP_LABEL[exercise.group]} · {exercise.equipment}
        </p>
        <h3 className="type-title mt-1 text-lg">{exercise.name}</h3>
        <p className="mt-1 text-sm text-muted">{exercise.muscles}</p>
      </div>
      <ol className="flex flex-col gap-2">
        {exercise.cues.map((c, i) => (
          <li key={i} className="flex gap-3 text-sm">
            <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-accent">
              {i + 1}
            </span>
            <span className="pt-0.5">{c}</span>
          </li>
        ))}
      </ol>
      {!exercise.anim && (
        <p className="text-[11px] text-faint">Fotos: free-exercise-db (domínio público).</p>
      )}
    </div>
  );
}
