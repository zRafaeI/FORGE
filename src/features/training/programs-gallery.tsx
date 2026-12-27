"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronRight, Dumbbell, Footprints, Home, Plus, Timer } from "lucide-react";
import { useForge } from "@/lib/store/forge-store";
import { addProgramPlans } from "@/lib/store/actions";
import { findExercise, type CatalogExercise } from "@/lib/training/exercises";
import { PROGRAMS, programPlans, type Program } from "@/lib/training/programs";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/feedback";
import { ExerciseInfo } from "./exercise-media";

const ICON: Record<string, typeof Dumbbell> = { semana: CalendarDays, corredor: Footprints, casa: Home, rapido: Timer };

/** Treinos prontos: um destaque (para quem corre) e os outros numa lista enxuta. */
export function ProgramsGallery({ onAdded }: { onAdded?: () => void; compact?: boolean }) {
  const [open, setOpen] = useState<Program | null>(null);
  const [featured, ...rest] = PROGRAMS;
  const meta = (p: Program) => `${p.days} · ~${p.minutes} min${p.where === "Em casa" ? " · em casa" : ""}`;
  const FI = ICON[featured.id] ?? Dumbbell;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(featured)}
        className="group flex w-full items-center gap-4 rounded-lg border border-accent/40 bg-accent/[0.06] p-4 text-left transition-colors hover:border-accent/70"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-accent/15 text-accent">
          <FI size={21} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-medium text-accent">{featured.weekly ? "A semana inteira, com corrida no fim de semana" : "Recomendado pra quem corre"}</span>
          <span className="type-title block text-[16px] text-ink">{featured.name}</span>
          <span className="block text-[13px] text-muted">{meta(featured)}</span>
        </span>
        <span className="hidden shrink-0 rounded-md bg-accent px-3 py-1.5 text-[13px] font-semibold text-on-accent sm:inline">Ver treino</span>
        <ChevronRight size={18} className="shrink-0 text-faint sm:hidden" aria-hidden />
      </button>

      <p className="mt-5 text-[13px] font-medium text-muted">Outros treinos prontos</p>
      <ul className="mt-2 divide-y divide-line-soft rounded-lg border border-line-soft">
        {rest.map((p) => {
          const I = ICON[p.id] ?? Dumbbell;
          return (
            <li key={p.id}>
              <button type="button" onClick={() => setOpen(p)} className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2">
                <I size={17} className="shrink-0 text-accent" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[14.5px] text-ink">
                  {p.name}
                  {p.id === "corredor" && <span className="ml-2 rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">Pra quem corre</span>}
                </span>
                <span className="num hidden shrink-0 text-[12.5px] text-muted sm:inline">{meta(p)}</span>
                <ChevronRight size={16} className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
      <ProgramDialog program={open} onClose={() => setOpen(null)} onAdded={onAdded} />
    </>
  );
}

function ProgramDialog({ program, onClose, onAdded }: { program: Program | null; onClose: () => void; onAdded?: () => void }) {
  const { data, update } = useForge();
  const toast = useToast();
  const [viewing, setViewing] = useState<CatalogExercise | null>(null);
  const added = !!program && (data.training.plans ?? []).some((pl) => pl.programId === program.id);

  function add() {
    if (!program) return;
    const plans = programPlans(program);
    update((d) => addProgramPlans(d, plans));
    toast({ message: `${plans.length === 1 ? "Treino adicionado" : `${plans.length} treinos adicionados`}. Ajuste as cargas do seu jeito.` });
    onClose();
    onAdded?.();
  }

  return (
    <>
      <Dialog open={program !== null && viewing === null} onClose={onClose} title={program?.name ?? ""} description={program?.pitch} size="lg">
        {program && (
          <div className="flex flex-col gap-5">
            <p className="num -mt-2 text-[13px] text-muted">
              {program.level} · {program.days} · ~{program.minutes} min · {program.where}
            </p>
            <p className="rounded-md bg-surface-2 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-muted">
              <span className="font-medium text-ink">Como encaixar na semana: </span>
              {program.howTo}
            </p>
            {program.workouts.map((w) => (
              <section key={w.title}>
                <h3 className="text-[15px] font-semibold text-ink">
                  {w.title} <span className="font-normal text-muted">· {w.focus}</span>
                </h3>
                <ol className="mt-2 divide-y divide-line-soft rounded-md border border-line-soft">
                  {w.items.map(([key, sets, reps, rest], i) => {
                    const c = findExercise(key);
                    return (
                      <li key={i} className="flex items-center gap-3 px-3 py-2 text-[14px]">
                        <span className="num w-5 shrink-0 text-[12px] text-faint">{i + 1}</span>
                        {c ? (
                          <button type="button" className="min-w-0 flex-1 truncate text-left underline decoration-line-strong underline-offset-4 hover:decoration-accent" onClick={() => setViewing(c)}>
                            {c.name}
                          </button>
                        ) : (
                          <span className="min-w-0 flex-1 truncate">{key}</span>
                        )}
                        <span className="num shrink-0 text-[12.5px] text-muted">
                          {sets}×{reps}
                          {rest ? ` · ${rest}s` : ""}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
            <p className="text-[12.5px] text-faint">Os números são séries × repetições e o descanso entre séries. Toque num exercício para ver como fazer. Depois de adicionar, dá para trocar exercícios e colocar suas cargas.</p>
            <div className="flex flex-col-reverse gap-2 border-t border-line-soft pt-4 sm:flex-row sm:items-center sm:justify-end">
              {added && (
                <span className="flex items-center gap-1.5 text-[13px] text-accent sm:mr-auto">
                  <Check size={15} aria-hidden /> Já está nos seus treinos
                </span>
              )}
              <Button variant="ghost" onClick={onClose}>
                Fechar
              </Button>
              <Button variant={added ? "secondary" : "primary"} icon={<Plus size={16} />} onClick={add}>
                {added ? "Adicionar de novo" : "Adicionar aos meus treinos"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
      <Dialog open={viewing !== null} onClose={() => setViewing(null)} title="Como fazer" size="sm">
        {viewing && <ExerciseInfo exercise={viewing} />}
      </Dialog>
    </>
  );
}
