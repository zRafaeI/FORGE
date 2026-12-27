"use client";

import { useState } from "react";
import { Pencil, Play, Plus, Sparkles, Trash2 } from "lucide-react";
import type { StrengthWorkout, WorkoutPlan } from "@/lib/domain/types";
import { deletePlan, restorePlan } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { findExercise, type CatalogExercise } from "@/lib/training/exercises";
import { SectionTitle } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/feedback";
import { Menu } from "@/components/ui/menu";
import { ExerciseInfo } from "./exercise-media";
import { PlanFormDialog } from "./plan-form";
import { ProgramsGallery } from "./programs-gallery";
import { nextPlanId } from "@/lib/training/programs";
import { cn } from "@/components/ui/cn";

/** Converte a ficha num treino para registrar hoje: uma série por série planejada. */
export function planToTemplate(plan: WorkoutPlan, today: string): StrengthWorkout {
  return {
    id: `plan-${plan.id}`,
    date: today,
    title: plan.title,
    createdAt: plan.updatedAt,
    exercises: plan.exercises.map((e) => {
      const reps = Number.parseInt(e.reps, 10);
      return {
        name: e.name,
        sets: Array.from({ length: e.sets }, () => ({ reps: Number.isFinite(reps) && reps > 0 ? reps : 10, loadKg: e.loadKg })),
      };
    }),
  };
}

export function PlansSection({ onStart }: { onStart: (plan: WorkoutPlan) => void }) {
  const { data, update } = useForge();
  const toast = useToast();
  const plans = data.training.plans ?? [];
  const [editing, setEditing] = useState<WorkoutPlan | "new" | null>(null);
  const [deleting, setDeleting] = useState<WorkoutPlan | null>(null);
  const [viewing, setViewing] = useState<CatalogExercise | null>(null);
  const [gallery, setGallery] = useState(false);
  const next = new Set(Object.values(nextPlanId(plans, data.training.workouts)));

  function confirmDelete() {
    if (!deleting) return;
    const p = deleting;
    update((d) => deletePlan(d, p.id));
    toast({ message: `${p.title} excluído.`, action: { label: "Desfazer", run: () => update((d) => restorePlan(d, p)) } });
  }

  return (
    <section aria-labelledby="plans-title">
      <SectionTitle
        aside={
          <div className="flex items-center gap-1">
            {plans.length > 0 && (
              <Button size="sm" variant="ghost" icon={<Sparkles size={15} />} onClick={() => setGallery(true)}>
                Treinos prontos
              </Button>
            )}
            <Button size="sm" variant="ghost" icon={<Plus size={15} />} onClick={() => setEditing("new")}>
              {plans.length ? "Montar" : "Montar do zero"}
            </Button>
          </div>
        }
      >
        <span id="plans-title">Meus treinos</span>
      </SectionTitle>

      {plans.length === 0 ? (
        <div className="mt-3">
          <p className="mb-3 text-[14px] text-muted">Escolha um treino pronto para começar. Ele entra nos seus treinos já montado; você só ajusta as cargas.</p>
          <ProgramsGallery />
        </div>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id} className={cn("flex flex-col rounded-lg border bg-surface p-4", next.has(p.id) ? "border-accent/60" : "border-line-soft")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {next.has(p.id) && <span className="mb-1 inline-block rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">Próximo treino</span>}
                  <h3 className="type-title truncate text-base">{p.title}</h3>
                  <p className="text-xs text-muted">
                    {p.exercises.length} {p.exercises.length === 1 ? "exercício" : "exercícios"}
                  </p>
                </div>
                <Menu
                  label={`Ações de ${p.title}`}
                  items={[
                    { label: "Editar", icon: <Pencil size={14} />, onSelect: () => setEditing(p) },
                    { label: "Excluir", icon: <Trash2 size={14} />, onSelect: () => setDeleting(p), danger: true },
                  ]}
                />
              </div>
              <ol className="mt-3 flex flex-1 flex-col gap-1.5">
                {p.exercises.slice(0, 6).map((e) => {
                  const c = findExercise(e.exerciseId);
                  return (
                    <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
                      {c ? (
                        <button type="button" onClick={() => setViewing(c)} className="min-w-0 truncate text-left underline decoration-line-strong underline-offset-4 hover:decoration-accent">
                          {e.name}
                        </button>
                      ) : (
                        <span className="min-w-0 truncate">{e.name}</span>
                      )}
                      <span className="num shrink-0 text-xs text-muted">
                        {e.sets}×{e.reps}
                        {e.loadKg !== undefined ? ` · ${String(e.loadKg).replace(".", ",")} kg` : ""}
                      </span>
                    </li>
                  );
                })}
                {p.exercises.length > 6 && <li className="text-xs text-faint">+ {p.exercises.length - 6} {p.exercises.length - 6 === 1 ? "exercício" : "exercícios"}</li>}
              </ol>
              <Button className="mt-4" variant="primary" size="sm" icon={<Play size={14} />} onClick={() => onStart(p)}>
                Começar e registrar
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={gallery} onClose={() => setGallery(false)} title="Treinos prontos" description="Escolha um programa. As fichas entram nos seus treinos e dá para editar tudo." size="lg">
        <ProgramsGallery compact onAdded={() => setGallery(false)} />
      </Dialog>
      <PlanFormDialog open={editing !== null} onClose={() => setEditing(null)} plan={editing && editing !== "new" ? editing : undefined} />
      <Dialog open={viewing !== null} onClose={() => setViewing(null)} title="Como fazer" size="sm">
        {viewing && <ExerciseInfo exercise={viewing} />}
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Excluir treino?"
        description="A ficha sai da lista. Os treinos já registrados continuam no histórico."
        confirmLabel="Excluir"
      />
    </section>
  );
}
