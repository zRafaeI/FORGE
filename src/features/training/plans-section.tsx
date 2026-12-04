"use client";

import { useState } from "react";
import { Dumbbell, Pencil, Play, Plus, Trash2 } from "lucide-react";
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
          <Button size="sm" variant={plans.length ? "ghost" : "primary"} icon={<Plus size={15} />} onClick={() => setEditing("new")}>
            Montar treino
          </Button>
        }
      >
        <span id="plans-title">Meus treinos</span>
      </SectionTitle>

      {plans.length === 0 ? (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="mt-3 flex w-full items-center gap-4 rounded-lg border border-dashed border-line p-5 text-left transition-colors hover:border-accent hover:bg-surface-2"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <Dumbbell size={20} />
          </span>
          <span>
            <span className="block text-sm font-semibold">Monte sua ficha de academia</span>
            <span className="mt-0.5 block text-sm text-muted">
              Escolha entre os aparelhos e exercícios mais comuns, com demonstração de como fazer cada um.
            </span>
          </span>
        </button>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id} className="flex flex-col rounded-lg border border-line-soft bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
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
                {p.exercises.length > 6 && <li className="text-xs text-faint">+ {p.exercises.length - 6} exercícios</li>}
              </ol>
              <Button className="mt-4" variant="primary" size="sm" icon={<Play size={14} />} onClick={() => onStart(p)}>
                Começar e registrar
              </Button>
            </li>
          ))}
        </ul>
      )}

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
