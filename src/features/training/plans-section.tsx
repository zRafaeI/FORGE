"use client";

import { useState } from "react";
import { Navigation, Pencil, Play, Plus, Sparkles, Trash2 } from "lucide-react";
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
import { findProgram, nextPlanId, todayPlanId, weekdayIndex } from "@/lib/training/programs";
import { useToday } from "@/lib/store/use-clock";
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

export function PlansSection({ onStart, onStartRun }: { onStart: (plan: WorkoutPlan) => void; onStartRun: () => void }) {
  const { data, update } = useForge();
  const toast = useToast();
  const plans = data.training.plans ?? [];
  const [editing, setEditing] = useState<WorkoutPlan | "new" | null>(null);
  const [deleting, setDeleting] = useState<WorkoutPlan | null>(null);
  const [viewing, setViewing] = useState<CatalogExercise | null>(null);
  const [gallery, setGallery] = useState(false);
  const today = useToday() ?? "";
  const next = new Set(Object.values(nextPlanId(plans, data.training.workouts)));
  const todayIds = new Set(Object.values(todayPlanId(plans, today)));
  const weekly = plans.filter((p) => findProgram(p.programId)?.weekly).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const others = plans.filter((p) => !weekly.includes(p));
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const day = pickedDay ?? (today ? weekdayIndex(today) : 0);
  const dayPlan = weekly.find((p) => p.order === day) ?? weekly[0];

  const card = (p: WorkoutPlan) => (
    <PlanCard
      key={p.id}
      plan={p}
      badge={todayIds.has(p.id) ? "Hoje" : next.has(p.id) ? "Próximo treino" : undefined}
      onView={setViewing}
      onEdit={() => setEditing(p)}
      onDelete={() => setDeleting(p)}
      onStart={() => (p.kind === "run" ? onStartRun() : onStart(p))}
    />
  );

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
          <p className="mb-3 text-[14px] text-muted">Comece por um treino pronto. Depois é só ajustar as cargas.</p>
          <ProgramsGallery />
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-5">
          {weekly.length > 0 && (
            <div>
              <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Dias da semana">
                {weekly.map((p) => {
                  const on = p.order === day;
                  const isToday = todayIds.has(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => setPickedDay(p.order ?? 0)}
                      className={cn(
                        "flex flex-col items-center gap-0.5 rounded-md border px-1 py-2 text-center transition-colors",
                        on ? "border-accent bg-accent/12" : "border-line-soft hover:border-line",
                      )}
                    >
                      <span className={cn("text-[12.5px] font-semibold", on ? "text-accent" : "text-ink")}>{WD[p.order ?? 0]}</span>
                      <span className="line-clamp-1 hidden text-[10.5px] text-muted sm:block">{shortFocus(p.title)}</span>
                      <span className={cn("size-1.5 rounded-full", isToday ? "bg-accent" : "bg-transparent")} aria-hidden />
                    </button>
                  );
                })}
              </div>
              {dayPlan && <div className="mt-3">{card(dayPlan)}</div>}
            </div>
          )}
          {others.length > 0 && <ul className="grid gap-3 sm:grid-cols-2">{others.map((p) => <li key={p.id}>{card(p)}</li>)}</ul>}
        </div>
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

const WD = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const shortFocus = (title: string) => title.split("·")[1]?.trim() ?? title;

function PlanCard({
  plan: p,
  badge,
  onView,
  onEdit,
  onDelete,
  onStart,
}: {
  plan: WorkoutPlan;
  badge?: string;
  onView: (c: CatalogExercise) => void;
  onEdit: () => void;
  onDelete: () => void;
  onStart: () => void;
}) {
  const run = p.kind === "run";
  return (
    <div className={cn("flex h-full flex-col rounded-lg border bg-surface p-4", badge ? "border-accent/60" : "border-line-soft")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {badge && <span className="mb-1 inline-block rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">{badge}</span>}
          <h3 className="type-title truncate text-base">{p.title}</h3>
          <p className="text-xs text-muted">{run ? "Corrida" : `${p.exercises.length} ${p.exercises.length === 1 ? "exercício" : "exercícios"}`}</p>
        </div>
        <Menu
          label={`Ações de ${p.title}`}
          items={[
            { label: "Editar", icon: <Pencil size={14} />, onSelect: onEdit },
            { label: "Excluir", icon: <Trash2 size={14} />, onSelect: onDelete, danger: true },
          ]}
        />
      </div>
      <ol className="mt-3 flex flex-1 flex-col gap-1.5">
        {p.exercises.map((e) => {
          const c = findExercise(e.exerciseId);
          return (
            <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
              {c ? (
                <button type="button" onClick={() => onView(c)} className="min-w-0 truncate text-left underline decoration-line-strong underline-offset-4 hover:decoration-accent">
                  {e.name}
                </button>
              ) : (
                <span className="min-w-0 truncate">{e.name}</span>
              )}
              <span className="num shrink-0 text-xs text-muted">
                {e.sets > 1 || !run ? `${e.sets}×` : ""}
                {e.reps}
                {e.loadKg !== undefined ? ` · ${String(e.loadKg).replace(".", ",")} kg` : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <Button className="mt-4" variant="primary" size="sm" icon={run ? <Navigation size={14} /> : <Play size={14} />} onClick={onStart}>
        {run ? "Começar corrida" : "Começar e registrar"}
      </Button>
    </div>
  );
}
