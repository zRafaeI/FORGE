"use client";

import { animUrl, GROUP_LABEL, thumbUrl, type CatalogExercise } from "@/lib/training/exercises";
import { cn } from "@/components/ui/cn";

/** Animação 3D do exercício, em loop e sem som. */
export function ExerciseMedia({ exercise, className }: { exercise: CatalogExercise; className?: string }) {
  return (
    <figure className={cn("overflow-hidden rounded-lg border border-line-soft bg-[#06231a]", className)}>
      <video
        key={exercise.id}
        src={animUrl(exercise)}
        poster={thumbUrl(exercise)}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-label={`Animação do exercício ${exercise.name}`}
        className="aspect-square w-full object-cover"
      />
      <figcaption className="sr-only">Demonstração de {exercise.name}</figcaption>
    </figure>
  );
}

/** Painel com animação, grupo, músculos e dicas. */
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
    </div>
  );
}
