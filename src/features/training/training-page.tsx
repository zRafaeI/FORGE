"use client";

import { useMemo, useState } from "react";
import { Copy, Dumbbell, Footprints, Lock, Medal, Moon, Pencil, Plus, Share2, Trash2, TrendingUp, Trophy, Zap } from "lucide-react";
import type { TrainingData } from "@/lib/domain/types";
import { deleteTrainingEntry, restoreTrainingEntry } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { useToday } from "@/lib/store/use-clock";
import { formatDuration, formatLongDate, formatShortDate } from "@/lib/logic/dates";
import {
  exerciseProgress,
  formatClock,
  formatKg,
  formatKm,
  formatPace,
  paceOf,
  bestForDistance,
  runRecords,
  summarizeSets,
  topLoad,
  trainingWeeks,
  workoutSets,
  workoutVolume,
  type TrainingEntry,
} from "@/lib/logic/training";
import { PageHeader, SectionTitle } from "@/components/layout/page-header";
import { BarChart } from "@/components/ui/bar-chart";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState, useToast } from "@/components/ui/feedback";
import { Segmented } from "@/components/ui/form";
import { Menu } from "@/components/ui/menu";
import { cn } from "@/components/ui/cn";
import { EFFORT_LABEL } from "./effort";
import { RunFormDialog } from "./run-form";
import { RunShareDialog, type ShareableRun } from "./run-share";
import { RunProgress } from "./run-progress";
import { RestFormDialog } from "./rest-form";
import { WorkoutFormDialog } from "./workout-form";
import { PlansSection, planToTemplate } from "./plans-section";

type Mode = "musculacao" | "corrida";
type Sub = "sessoes" | "progressao";
const MODE_KEY = "forge:training-tab";
type Collection = Exclude<keyof TrainingData, "plans">;

const collectionOf = (e: TrainingEntry): Collection =>
  e.kind === "run" ? "runs" : e.kind === "workout" ? "workouts" : "restDays";

export function TrainingPage() {
  const today = useToday();
  if (!today) return null;
  return <TrainingContent today={today} />;
}

function TrainingContent({ today }: { today: string }) {
  const { data, update } = useForge();
  const toast = useToast();
  const t = data.training;
  const [mode, setModeState] = useState<Mode>(() => {
    try {
      return localStorage.getItem(MODE_KEY) === "corrida" ? "corrida" : "musculacao";
    } catch {
      return "musculacao";
    }
  });
  function setMode(m: Mode) {
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {}
  }
  const [sub, setSub] = useState<Sub>("sessoes");
  const [editingRun, setEditingRun] = useState<TrainingData["runs"][number] | "new" | null>(null);
  const [editingWorkout, setEditingWorkout] = useState<TrainingData["workouts"][number] | "new" | null>(null);
  const [repeating, setRepeating] = useState<TrainingData["workouts"][number] | null>(null);
  const [restOpen, setRestOpen] = useState(false);
  const [sharing, setSharing] = useState<ShareableRun | null>(null);
  const [deleting, setDeleting] = useState<TrainingEntry | null>(null);

  const weeks = useMemo(() => trainingWeeks(t, today, 8), [t, today]);
  const thisWeek = weeks[weeks.length - 1];
  const weekRange = `${formatShortDate(thisWeek.start)} a ${formatShortDate(thisWeek.end)}`;
  const chartLabel = (w: (typeof weeks)[number]) => `${Number(w.start.slice(8))}/${Number(w.start.slice(5, 7))}`;

  function confirmDelete() {
    if (!deleting) return;
    const col = collectionOf(deleting);
    const entry = deleting.item;
    update((d) => deleteTrainingEntry(d, col, entry.id));
    toast({
      message: "Registro excluído.",
      action: { label: "Desfazer", run: () => update((d) => restoreTrainingEntry(d, col, entry as never)) },
    });
  }

  return (
    <>
      <PageHeader
        title="Treinamento"
        actions={
          <>
            {mode === "musculacao" ? (
              <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditingWorkout("new")}>
                Novo treino
              </Button>
            ) : (
              <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditingRun("new")}>
                Nova corrida
              </Button>
            )}
            <Button variant="ghost" icon={<Moon size={16} />} onClick={() => setRestOpen(true)}>
              Descanso
            </Button>
          </>
        }
      />

      <Segmented
        label="Tipo de treino"
        value={mode}
        onChange={setMode}
        className="mb-10 max-w-md"
        options={[
          {
            value: "musculacao",
            label: (
              <span className="inline-flex items-center gap-2">
                <Dumbbell size={16} aria-hidden /> Musculação
              </span>
            ),
          },
          {
            value: "corrida",
            label: (
              <span className="inline-flex items-center gap-2">
                <Footprints size={16} aria-hidden /> Corrida
              </span>
            ),
          },
        ]}
      />

      {mode === "musculacao" ? (
        <div className="flex flex-col gap-12">
          <PlansSection onStart={(p) => setRepeating(planToTemplate(p, today))} />

          {t.workouts.length > 0 && (
            <>
              <section aria-labelledby="week-strength">
                <SectionTitle aside={weekRange}>
                  <span id="week-strength">Esta semana</span>
                </SectionTitle>
                <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line-soft bg-line-soft sm:grid-cols-3">
                  <WeekStat
                    label="Sessões"
                    value={`${thisWeek.strengthCount} ${thisWeek.strengthCount === 1 ? "sessão" : "sessões"}`}
                    sub="de musculação"
                  />
                  <WeekStat label="Volume" value={thisWeek.strengthVolume ? formatKg(thisWeek.strengthVolume) : "—"} sub={thisWeek.strengthVolume ? "séries × reps × carga" : "Sem carga registrada"} />
                  <WeekStat label="Descanso" value={`${thisWeek.restDays} ${thisWeek.restDays === 1 ? "dia" : "dias"}`} sub="Recuperação conta" />
                </dl>
              </section>

              <section aria-labelledby="evo-strength">
                <h2 id="evo-strength" className="type-title mb-6 text-[15px]">
                  Sessões nas últimas 8 semanas
                </h2>
                <BarChart
                  title="Sessões de musculação por semana"
                  format={(v) => String(Math.round(v))}
                  data={weeks.map((w, i) => ({
                    key: w.start,
                    label: chartLabel(w),
                    value: w.strengthCount,
                    highlight: i === weeks.length - 1,
                    detail: `Semana de ${formatShortDate(w.start)}: ${w.strengthCount} ${w.strengthCount === 1 ? "sessão" : "sessões"}${w.strengthVolume ? `, ${formatKg(w.strengthVolume)} de volume` : ""}`,
                  }))}
                />
                <p className="mt-3 text-xs text-faint">Sessões de musculação em cada semana (segunda a domingo). A barra clara é a semana atual.</p>
              </section>
            </>
          )}

          <div>
            {t.workouts.length > 0 && (
              <Segmented
                label="Ver"
                value={sub}
                onChange={setSub}
                className="mb-6 max-w-sm"
                options={[
                  { value: "sessoes", label: `Sessões (${t.workouts.length})` },
                  { value: "progressao", label: "Progressão" },
                ]}
              />
            )}
            {sub === "progressao" && t.workouts.length > 0 ? (
              <Progression workouts={t.workouts} onNew={() => setEditingWorkout("new")} />
            ) : (
              <Strength
                workouts={t.workouts}
                onNew={() => setEditingWorkout("new")}
                onEdit={(w) => setEditingWorkout(w)}
                onRepeat={(w) => setRepeating(w)}
                onDelete={(w) => setDeleting({ kind: "workout", date: w.date, item: w } as TrainingEntry)}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-12">
          {t.runs.length > 0 && (
            <>
              <RunProgress runs={t.runs} restDays={t.restDays.map((d) => d.date)} today={today} />
            </>
          )}
          <Runs runs={t.runs} onNew={() => setEditingRun("new")} onEdit={(r) => setEditingRun(r)} onShare={(r) => setSharing(r)} />
        </div>
      )}

      <RunShareDialog run={sharing} onClose={() => setSharing(null)} />
      <RunFormDialog
        onShare={(r) => setSharing(r)}
        open={editingRun !== null}
        onClose={() => setEditingRun(null)}
        run={editingRun && editingRun !== "new" ? editingRun : undefined}
        today={today}
      />
      <WorkoutFormDialog
        open={editingWorkout !== null || repeating !== null}
        onClose={() => {
          setEditingWorkout(null);
          setRepeating(null);
        }}
        workout={editingWorkout && editingWorkout !== "new" ? editingWorkout : undefined}
        template={repeating ?? undefined}
        today={today}
      />
      <RestFormDialog open={restOpen} onClose={() => setRestOpen(false)} today={today} />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Excluir registro?"
        description="Este registro sai do histórico e das estatísticas. Você poderá desfazer por alguns segundos."
        confirmLabel="Excluir"
      />
    </>
  );
}

function WeekStat({ label, value, sub, onOpen }: { label: string; value: string; sub: string; onOpen?: () => void }) {
  const body = (
    <>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="type-title num mt-2 text-xl">{value}</dd>
      <dd className="mt-1 text-xs text-faint">{sub}</dd>
    </>
  );
  if (!onOpen) return <div className="bg-surface px-5 py-4">{body}</div>;
  return (
    <div className="bg-surface">
      <dt className="sr-only">{label}</dt>
      <dd className="h-full">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${label}: ${value}, ${sub}. Ver ${label.toLowerCase()}`}
          className="group block h-full w-full px-5 py-4 text-left transition-colors hover:bg-surface-2"
        >
          <span className="block text-xs text-muted">{label}</span>
          <span className="type-title num mt-2 block text-xl">{value}</span>
          <span className="mt-1 block text-xs text-faint">{sub}</span>
          <span className="mt-2 block text-[11px] text-accent opacity-80 group-hover:opacity-100">Ver {label.toLowerCase()}</span>
        </button>
      </dd>
    </div>
  );
}

/* ---------- Corrida ---------- */

function Runs({
  runs,
  onNew,
  onEdit,
  onShare,
}: {
  runs: TrainingData["runs"];
  onNew: () => void;
  onEdit: (r: TrainingData["runs"][number]) => void;
  onShare: (r: TrainingData["runs"][number]) => void;
}) {
  const rec = runRecords(runs);
  if (!rec)
    return (
      <EmptyState
        icon={<Footprints size={18} />}
        title="Nenhuma corrida ainda"
        description="Ao registrar corridas, você verá aqui sua maior distância, seu melhor ritmo e o histórico completo."
        action={
          <Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={onNew}>
            Registrar corrida
          </Button>
        }
      />
    );
  const sorted = [...runs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const b5 = bestForDistance(runs, 5);
  const b10 = bestForDistance(runs, 10);
  const badgeOf = (r: TrainingData["runs"][number]) =>
    runs.length > 1 && r === rec.longest ? "Maior distância" : runs.length > 1 && r === rec.fastest ? "Melhor ritmo" : null;
  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="run-records">
        <SectionTitle aside={`${formatKm(Math.round(rec.totalKm * 10) / 10)} desde o início`}>
          <span id="run-records">Seus recordes</span>
        </SectionTitle>
        <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <RecordCard icon={<Trophy size={16} />} label="Maior distância" value={formatKm(rec.longest.distanceKm)} sub={formatShortDate(rec.longest.date)} />
          <RecordCard
            icon={<Zap size={16} />}
            label="Melhor ritmo"
            value={rec.fastest ? formatPace(paceOf(rec.fastest)) : "—"}
            sub={rec.fastest ? `${formatKm(rec.fastest.distanceKm)} · ${formatShortDate(rec.fastest.date)}` : "Corridas a partir de 1 km"}
          />
          <RecordCard
            icon={<Medal size={16} />}
            label="Melhor 5 km"
            value={b5 ? formatClock(b5.sec) : null}
            sub={b5 ? `pela corrida de ${formatShortDate(b5.run.date)}` : "Corra 5 km para desbloquear"}
          />
          <RecordCard
            icon={<Medal size={16} />}
            label="Melhor 10 km"
            value={b10 ? formatClock(b10.sec) : null}
            sub={b10 ? `pela corrida de ${formatShortDate(b10.run.date)}` : "Corra 10 km para desbloquear"}
          />
        </ul>
      </section>

      <section aria-labelledby="run-list">
        <SectionTitle aside={`${runs.length} ${runs.length === 1 ? "corrida" : "corridas"}`}>
          <span id="run-list">Suas corridas</span>
        </SectionTitle>
        <ul className="mt-3 flex flex-col gap-2.5">
          {sorted.map((r) => {
            const badge = badgeOf(r);
            return (
              <li key={r.id} className="surface flex items-center gap-4 rounded-lg px-4 py-3.5 sm:px-5">
                <div className="flex w-11 shrink-0 flex-col items-center rounded-md bg-surface-2 py-1.5 text-center">
                  <span className="num text-[18px] font-semibold leading-none text-ink">{Number(r.date.slice(8))}</span>
                  <span className="mt-1 text-[10.5px] text-muted">{MONTH_SHORT[Number(r.date.slice(5, 7)) - 1]}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="num text-[18px] font-semibold text-ink">{formatKm(r.distanceKm)}</span>
                    {badge && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">
                        <Trophy size={11} aria-hidden /> {badge}
                      </span>
                    )}
                  </p>
                  <p className="num mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                    <span>{formatClock(r.durationSec)}</span>
                    <span aria-hidden className="text-faint">·</span>
                    <span>{formatPace(paceOf(r))}</span>
                    {r.effort && (
                      <span className="inline-flex basis-full items-center gap-2 sm:basis-auto">
                        <span aria-hidden className="hidden text-faint sm:inline">·</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden className="size-2 rounded-full" style={{ background: EFFORT_COLOR[r.effort] }} />
                          {EFFORT_LABEL[r.effort]}
                        </span>
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    aria-label={`Compartilhar corrida de ${formatShortDate(r.date)}`}
                    onClick={() => onShare(r)}
                    className="inline-flex size-10 items-center justify-center rounded-md text-faint hover:bg-surface-2 hover:text-accent"
                  >
                    <Share2 size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Editar corrida de ${formatShortDate(r.date)}`}
                    onClick={() => onEdit(r)}
                    className="inline-flex size-10 items-center justify-center rounded-md text-faint hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const MONTH_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const EFFORT_COLOR: Record<number, string> = {
  1: "#7cc9a3",
  2: "#3fb87c",
  3: "#e3b341",
  4: "#e8833a",
  5: "#e0533d",
};

function RecordCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string | null; sub: string }) {
  const locked = value === null;
  return (
    <li className={cn("surface flex flex-col rounded-lg p-4 sm:p-5", locked && "opacity-75")}>
      <span
        className={cn(
          "mb-3 inline-flex size-8 items-center justify-center rounded-full",
          locked ? "bg-surface-2 text-faint" : "bg-accent/12 text-accent",
        )}
        aria-hidden
      >
        {locked ? <Lock size={14} /> : icon}
      </span>
      <span className="text-[12.5px] text-muted">{label}</span>
      <span className={cn("num mt-1 text-[20px] font-semibold leading-tight sm:text-[22px]", locked ? "text-faint" : "text-ink")}>
        {value ?? "—"}
      </span>
      <span className="mt-1 text-[12px] text-faint">{sub}</span>
    </li>
  );
}

/* ---------- Musculação ---------- */

function Strength({
  workouts,
  onNew,
  onEdit,
  onRepeat,
  onDelete,
}: {
  workouts: TrainingData["workouts"];
  onNew: () => void;
  onEdit: (w: TrainingData["workouts"][number]) => void;
  onRepeat: (w: TrainingData["workouts"][number]) => void;
  onDelete: (w: TrainingData["workouts"][number]) => void;
}) {
  const [limit, setLimit] = useState(10);
  if (!workouts.length)
    return (
      <EmptyState
        icon={<Dumbbell size={18} />}
        title="Nenhum treino de musculação ainda"
        description="Registre exercícios, séries, repetições e cargas. Aqui aparecem todas as suas sessões, e em Progressão você acompanha a evolução das cargas."
        action={
          <Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={onNew}>
            Registrar treino
          </Button>
        }
      />
    );

  const sorted = [...workouts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const month = sorted[0].date.slice(0, 7);
  const thisMonth = workouts.filter((w) => w.date.startsWith(month));
  const exercisesCount = new Set(workouts.flatMap((w) => w.exercises.map((e) => e.name.trim().toLocaleLowerCase("pt-BR")))).size;

  return (
    <section aria-label="Musculação" className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <dl className="grid min-w-0 flex-1 basis-[420px] grid-cols-3 gap-px overflow-hidden rounded-lg border border-line-soft bg-line-soft">
          <WeekStat label="Sessões" value={String(workouts.length)} sub="no total" />
          <WeekStat label="No mês" value={String(thisMonth.length)} sub={`${formatKg(thisMonth.reduce((t, w) => t + workoutVolume(w), 0))} de volume`} />
          <WeekStat label="Exercícios" value={String(exercisesCount)} sub="diferentes" />
        </dl>
      </div>

      <ol className="flex flex-col gap-4">
        {sorted.slice(0, limit).map((w) => {
          const vol = workoutVolume(w);
          return (
            <li key={w.id} className="surface rounded-lg p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface-2 text-accent">
                  <Dumbbell size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="type-title truncate text-[16px]">{w.title}</h3>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-faint">
                    <span>{formatLongDate(w.date)}</span>
                    <span>
                      {w.exercises.length} exercício{w.exercises.length > 1 ? "s" : ""}, {workoutSets(w)} séries
                    </span>
                    {vol > 0 && <span className="num">{formatKg(vol)} de volume</span>}
                    {w.durationMin && <span>{formatDuration(w.durationMin)}</span>}
                  </p>
                </div>
                <Menu
                  label={`Ações do treino ${w.title}`}
                  items={[
                    { label: "Repetir treino", icon: <Copy size={14} />, onSelect: () => onRepeat(w) },
                    { label: "Editar", icon: <Pencil size={14} />, onSelect: () => onEdit(w) },
                    { label: "Excluir", icon: <Trash2 size={14} />, onSelect: () => onDelete(w), danger: true },
                  ]}
                />
              </div>

              <ul className="mt-4 flex flex-col divide-y divide-line-soft border-t border-line-soft">
                {w.exercises.map((e, i) => {
                  const top = topLoad(e.sets);
                  return (
                    <li key={`${e.name}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-3">
                      <p className="min-w-0 text-[15px]">{e.name}</p>
                      <p className="num text-xs text-faint">{top ? `até ${formatKg(top)}` : "peso corporal"}</p>
                      <p className="num col-span-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
                        {summarizeSets(e.sets).map((line, k) => (
                          <span key={k}>{line}</span>
                        ))}
                      </p>
                    </li>
                  );
                })}
              </ul>
              {w.notes && <p className="mt-3 text-sm text-muted">{w.notes}</p>}
              <Button size="sm" variant="ghost" icon={<Copy size={14} />} className="mt-3 -ml-2" onClick={() => onRepeat(w)}>
                Repetir treino
              </Button>
            </li>
          );
        })}
      </ol>
      {sorted.length > limit && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setLimit((l) => l + 10)}>
          Mostrar mais treinos
        </Button>
      )}
    </section>
  );
}

/* ---------- Progressão de cargas ---------- */

function Progression({ workouts, onNew }: { workouts: TrainingData["workouts"]; onNew: () => void }) {
  const list = useMemo(() => exerciseProgress(workouts), [workouts]);
  if (!list.length)
    return (
      <EmptyState
        icon={<TrendingUp size={18} />}
        title="Sem progressão para mostrar"
        description="Registre treinos de musculação com cargas. Cada exercício ganha seu histórico de carga máxima por sessão."
        action={
          <Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={onNew}>
            Registrar musculação
          </Button>
        }
      />
    );
  return (
    <section aria-label="Progressão por exercício">
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((ex) => {
          const last = ex.sessions[ex.sessions.length - 1];
          const first = ex.sessions[0];
          const delta = last.topLoadKg !== null && first.topLoadKg !== null && ex.sessions.length > 1 ? last.topLoadKg - first.topLoadKg : null;
          return (
            <li key={ex.key} className="surface rounded-lg p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{ex.name}</p>
                  <p className="mt-0.5 text-xs text-faint">
                    {ex.sessions.length} {ex.sessions.length === 1 ? "sessão" : "sessões"}, última em {formatShortDate(last.date)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="num text-sm">{ex.bestLoadKg !== null ? formatKg(ex.bestLoadKg) : "Peso corporal"}</p>
                  <p className="text-[11px] text-faint">{ex.bestLoadKg !== null ? "Melhor carga" : `${last.topReps} reps na última`}</p>
                </div>
              </div>
              <Sparkline values={ex.sessions.map((s) => s.topLoadKg ?? s.topReps)} label={`Evolução de ${ex.name}`} />
              <p className="mt-2 text-xs text-muted">
                Última: {last.sets} séries, melhor série {last.topLoadKg !== null ? `${last.topReps} × ${formatKg(last.topLoadKg)}` : `${last.topReps} repetições`}
                {delta !== null && delta !== 0 && (
                  <span className={delta > 0 ? "text-accent" : ""}>
                    {" "}
                    ({delta > 0 ? "+" : ""}
                    {formatKg(delta)} desde o início)
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-faint">
        A linha mostra a maior carga de cada sessão (ou as repetições, para exercícios com peso corporal). Exercícios com o mesmo nome são agrupados.
      </p>
    </section>
  );
}

function Sparkline({ values, label }: { values: number[]; label: string }) {
  const w = 280;
  const h = 44;
  if (values.length < 2)
    return <p className="mt-4 h-11 text-xs leading-[44px] text-faint">A linha aparece a partir da segunda sessão.</p>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => [4 + (i / (values.length - 1)) * (w - 8), 6 + (1 - (v - min) / range) * (h - 12)] as const);
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 h-auto w-full" role="img" aria-label={`${label}: de ${values[0]} para ${values[values.length - 1]}`}>
      <line x1="0" x2={w} y1={h - 1} y2={h - 1} stroke="var(--color-line-soft)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <polyline
        points={pts.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last[0]} cy={last[1]} r="4" fill="var(--color-accent)" stroke="var(--color-surface)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
