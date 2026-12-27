"use client";

import { useState } from "react";
import { Check, Clock, Dumbbell, Footprints, Home, Plus, Timer } from "lucide-react";
import { useForge } from "@/lib/store/forge-store";
import { addProgramPlans } from "@/lib/store/actions";
import { findExercise, type CatalogExercise } from "@/lib/training/exercises";
import { PROGRAMS, programPlans, type Program } from "@/lib/training/programs";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/components/ui/cn";
import { ExerciseInfo } from "./exercise-media";

const ICON: Record<string, typeof Dumbbell> = { corredor: Footprints, casa: Home, rapido: Timer };

/** Galeria de treinos prontos: escolha um programa e ele vira fichas editáveis. */
export function ProgramsGallery({ onAdded, compact = false }: { onAdded?: () => void; compact?: boolean }) {
  const [open, setOpen] = useState<Program | null>(null);
  return (
    <>
      <ul className={cn("grid gap-3", compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
        {PROGRAMS.map((p) => {
          const I = ICON[p.id] ?? Dumbbell;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpen(p)}
                className="group flex h-full w-full flex-col rounded-lg border border-line-soft bg-surface p-4 text-left transition-colors hover:border-accent/60 hover:bg-surface-2"
              >
                <span className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent">
                    <I size={19} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="type-title text-[15.5px] text-ink">{p.name}</span>
                      {p.id === "corredor" && <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">Pra quem corre</span>}
                    </span>
                    <span className="mt-1 block text-[13px] leading-snug text-muted">{p.pitch}</span>
                  </span>
                </span>
                <span className="mt-3 flex flex-wrap gap-1.5 text-[11.5px] text-muted">
                  <Tag>{p.level}</Tag>
                  <Tag>{p.days}</Tag>
                  <Tag>
                    <Clock size={11} aria-hidden /> ~{p.minutes} min
                  </Tag>
                  <Tag>{p.where}</Tag>
                </span>
                <span className="mt-3 text-[12.5px] text-faint">
                  {p.workouts.length === 1 ? "1 treino" : `${p.workouts.length} treinos`}: {p.workouts.map((w) => w.title).join(", ")}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <ProgramDialog program={open} onClose={() => setOpen(null)} onAdded={onAdded} />
    </>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5">{children}</span>;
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
