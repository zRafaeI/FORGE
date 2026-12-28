"use client";

import { useMemo, useRef, useState } from "react";
import { CalendarClock, ChevronLeft, ChevronRight, Droplet, Pencil, Plus, Scale, Trash2, UtensilsCrossed } from "lucide-react";
import type { MealLog } from "@/lib/domain/types";
import { weightSchema } from "@/lib/domain/schemas";
import {
  addMeal,
  addWater,
  deleteWater,
  addWeight,
  deleteMeal,
  deleteWeight,
  restoreMeal,
  setWeightEnabled,
} from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { useShortcut } from "@/lib/use-shortcut";
import { useToday } from "@/lib/store/use-clock";
import { addDays, formatLongDate, formatShortDate, minutesToTime, nowMinutes } from "@/lib/logic/dates";
import { dayPlan, formatMl, formatWeight, nutritionHistory, waterOn, weightSeries } from "@/lib/logic/nutrition";
import { CheckButton } from "@/components/ui/check";
import { ProgressRing } from "@/components/ui/progress";
import { PageHeader, SectionTitle } from "@/components/layout/page-header";
import { MealGroups, MealIdeas, PlateCard, RoutineBanner, RoutinePicker } from "./meal-plan";
import { Button, IconButton } from "@/components/ui/button";
import { EmptyState, useToast } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form";
import { LineChart } from "@/components/ui/line-chart";
import { Menu } from "@/components/ui/menu";
import { decimalToInput, parseDecimal } from "@/components/ui/number";
import { cn } from "@/components/ui/cn";
import { MealFormDialog, PlanDialog, type MealPrefill } from "./nutrition-forms";
import { WaterCard } from "./water-card";

export function NutritionPage() {
  const today = useToday();
  if (!today) return null;
  return <NutritionContent today={today} />;
}

function NutritionContent({ today }: { today: string }) {
  const { data, update } = useForge();
  const toast = useToast();
  const n = data.nutrition;
  const [date, setDate] = useState(today);
  const [mealDialog, setMealDialog] = useState<{ meal?: MealLog; prefill?: MealPrefill } | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  useShortcut("agua", () => {
    const now = new Date();
    update((d) => addWater(d, today, 250, now));
    toast({
      message: "+250 ml de água 💧",
      action: {
        label: "Desfazer",
        run: () =>
          update((d) => {
            const w = d.nutrition.water.find((x) => x.at === now.toISOString() && x.ml === 250);
            return w ? deleteWater(d, w.id) : d;
          }),
      },
    });
  });
  const { slots, extras } = useMemo(() => dayPlan(n, date), [n, date]);
  const isToday = date === today;
  const isFuture = date > today;
  const maxDate = addDays(today, 7);
  const week = useMemo(() => nutritionHistory(n, today, 7).reverse(), [n, today]);
  const latest = useRef(data);
  latest.current = data;

  /** Um toque: marca o horário do plano como feito (agora, se for hoje). */
  const quickLog = (planned: { id: string; name: string; time: string }) => {
    const time = isToday ? minutesToTime(nowMinutes()) : planned.time;
    update((d) => addMeal(d, { date, time, name: planned.name, plannedMealId: planned.id }));
    toast({
      message: `${planned.name} registrado.`,
      action: {
        label: "Detalhes",
        run: () => {
          const m = latest.current.nutrition.meals.find((x) => x.date === date && x.plannedMealId === planned.id);
          if (m) setMealDialog({ meal: m });
        },
      },
    });
  };

  const removeMeal = (m: MealLog) => {
    update((d) => deleteMeal(d, m.id));
    toast({ message: "Refeição excluída.", action: { label: "Desfazer", run: () => update((d) => restoreMeal(d, m)) } });
  };
  const mealMenu = (m: MealLog) => (
    <Menu
      label={`Ações de ${m.name}`}
      items={[
        { label: "Editar", icon: <Pencil size={14} />, onSelect: () => setMealDialog({ meal: m }) },
        { label: "Excluir", icon: <Trash2 size={14} />, danger: true, onSelect: () => removeMeal(m) },
      ]}
    />
  );

  return (
    <>
      <PageHeader
        title="Alimentação"
        description="Seus horários de refeição, o que teve no prato e a água do dia. Sem contar calorias."
        actions={
          <>
            <Button variant="primary" icon={<Plus size={16} />} onClick={() => setMealDialog({ prefill: { date: isFuture ? today : date } })}>
              Registrar refeição
            </Button>
            <Button icon={<CalendarClock size={16} />} onClick={() => setPlanOpen(true)}>
              Planejar
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-12">
        <DaySummary date={date} isToday={isToday} done={slots.filter((x) => x.log).length + extras.length} planned={slots.length} waterMl={waterOn(n, date)} goal={n.waterGoalMl} />
        {n.routineId ? <RoutineBanner /> : <RoutinePicker />}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
          {/* Refeições do dia */}
          <section aria-labelledby="meals-title">
            <div className="mb-4 flex items-center gap-1">
              <IconButton label="Dia anterior" onClick={() => setDate((d) => addDays(d, -1))}>
                <ChevronLeft size={18} />
              </IconButton>
              <h2 id="meals-title" className="type-title px-2 text-lg" aria-live="polite">
                {isToday ? "Hoje" : date === addDays(today, 1) ? "Amanhã" : formatLongDate(date)}
              </h2>
              <IconButton label="Próximo dia" onClick={() => setDate((d) => addDays(d, 1))} disabled={date >= maxDate} className="disabled:opacity-30">
                <ChevronRight size={18} />
              </IconButton>
              {!isToday && (
                <Button size="sm" variant="ghost" onClick={() => setDate(today)}>
                  Voltar para hoje
                </Button>
              )}
            </div>

            {slots.length === 0 && extras.length === 0 ? (
              n.plan.length ? (
                <EmptyState
                  icon={<UtensilsCrossed size={18} />}
                  title="Nada registrado neste dia"
                  description="Registre o que comeu para manter seu histórico."
                  action={
                    <Button size="sm" icon={<Plus size={15} />} onClick={() => setMealDialog({ prefill: { date: isFuture ? today : date } })}>
                      Registrar refeição
                    </Button>
                  }
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-line px-4 py-3">
                  <p className="text-[13.5px] text-muted">Prefere montar do seu jeito?</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" icon={<CalendarClock size={15} />} onClick={() => setPlanOpen(true)}>
                      Planejar horários
                    </Button>
                    <Button size="sm" variant="ghost" icon={<Plus size={15} />} onClick={() => setMealDialog({ prefill: { date: isFuture ? today : date } })}>
                      Registrar refeição
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <ol>
                {slots.map(({ planned, log }) => (
                  <li key={planned.id} className="flex items-start gap-4 border-b border-line-soft py-3.5">
                    <span className="pt-0.5">
                      {isFuture ? (
                        <span className="block size-7 rounded-full border-2 border-dashed border-line" aria-hidden />
                      ) : (
                        <CheckButton
                          status={log ? "done" : undefined}
                          label={planned.name}
                          onToggle={() => (log ? removeMeal(log) : quickLog(planned))}
                        />
                      )}
                    </span>
                    <span className={cn("num w-12 shrink-0 pt-0.5 text-sm", log ? "text-muted" : "text-faint")}>{log?.time ?? planned.time}</span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-[15px]", !log && "text-muted")}>{planned.name}</p>
                      {log ? (
                        <>
                          {log.description ? (
                            <p className="mt-0.5 text-sm text-muted">{log.description}</p>
                          ) : (
                            <button type="button" onClick={() => setMealDialog({ meal: log })} className="mt-0.5 text-xs text-faint hover:text-accent">
                              + o que você comeu (opcional)
                            </button>
                          )}
                          <MealGroups meal={log} />
                        </>
                      ) : planned.ideas?.length ? (
                        <MealIdeas ideas={planned.ideas} meal={planned.name} />
                      ) : (
                        <p className="mt-0.5 text-xs text-faint">{isFuture ? "Planejado" : "Toque no círculo quando comer"}</p>
                      )}
                    </div>
                    {log && mealMenu(log)}
                  </li>
                ))}
                {extras.map((m) => (
                  <li key={m.id} className="flex items-start gap-4 border-b border-line-soft py-3.5">
                    <span className="pt-0.5">
                      <CheckButton status="done" label={m.name} onToggle={() => removeMeal(m)} />
                    </span>
                    <span className="num w-12 shrink-0 pt-0.5 text-sm text-muted">{m.time ?? "—"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px]">
                        {m.name} <span className="text-xs text-faint">fora do plano</span>
                      </p>
                      {m.description && <p className="mt-0.5 text-sm text-muted">{m.description}</p>}
                      <MealGroups meal={m} />
                    </div>
                    {mealMenu(m)}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="flex flex-col gap-6">
            {isFuture ? (
              <p className="rounded-lg border border-dashed border-line px-4 py-3 text-[13.5px] leading-relaxed text-muted">
                Prévia do dia. O prato e a água aparecem quando o dia chegar.
              </p>
            ) : (
              <>
                <PlateCard meals={n.meals.filter((m) => m.date === date)} />
                <WaterCard date={date} today={today} />
              </>
            )}
          </div>
        </div>

        <WeekGrid week={week} plannedCount={n.plan.length} goal={n.waterGoalMl} selected={date} today={today} onSelect={setDate} />

        <WeightSection today={today} />
      </div>

      <MealFormDialog open={mealDialog !== null} onClose={() => setMealDialog(null)} meal={mealDialog?.meal} prefill={mealDialog?.prefill} today={today} />
      <PlanDialog open={planOpen} onClose={() => setPlanOpen(false)} />
    </>
  );
}

/* ---------- Peso (opcional) ---------- */

function WeightSection({ today }: { today: string }) {
  const { data, update } = useForge();
  const toast = useToast();
  const n = data.nutrition;
  const series = useMemo(() => weightSeries(n.weights), [n.weights]);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  if (!n.weightEnabled)
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-line px-5 py-4" aria-label="Acompanhamento de peso">
        <p className="text-sm text-muted">
          Acompanhamento de peso <span className="text-faint">(opcional, desligado)</span>
        </p>
        <Button size="sm" variant="ghost" icon={<Scale size={15} />} onClick={() => update((d) => setWeightEnabled(d, true))}>
          Ativar
        </Button>
      </section>
    );

  function save(e: React.FormEvent) {
    e.preventDefault();
    const kg = parseDecimal(value);
    const r = weightSchema.safeParse(kg === undefined ? undefined : kg);
    if (!r.success) return setError(r.error.issues[0].message);
    update((d) => addWeight(d, today, r.data));
    toast({ message: "Peso registrado." });
    setValue("");
    setError(undefined);
  }

  const last = series[series.length - 1];

  return (
    <section aria-labelledby="weight-title">
      <SectionTitle
        aside={
          <button type="button" className="hover:text-ink" onClick={() => update((d) => setWeightEnabled(d, false))}>
            Desativar
          </button>
        }
      >
        <span id="weight-title">Peso</span>
      </SectionTitle>
      <div className="mt-4 grid gap-8 lg:grid-cols-[280px_1fr]">
        <form onSubmit={save} className="flex flex-col gap-2" noValidate>
          <label htmlFor="weight-input" className="text-[13px] text-muted">
            Registrar hoje (kg)
          </label>
          <div className="flex gap-2">
            <Input id="weight-input" inputMode="decimal" placeholder={last ? decimalToInput(last.kg) : "Ex.: 72,4"} value={value} onChange={(e) => setValue(e.target.value)} />
            <Button type="submit" variant="primary">
              Registrar
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-warn">
              {error}
            </p>
          )}
          {last && (
            <p className="mt-2 text-xs text-faint">
              Último registro: {formatWeight(last.kg)} em {formatShortDate(last.date)}.{" "}
              <button type="button" className="underline-offset-2 hover:text-ink hover:underline" onClick={() => update((d) => deleteWeight(d, last.id))}>
                Excluir
              </button>
            </p>
          )}
          <p className="mt-2 text-[11px] leading-relaxed text-faint">Uma pesagem por dia. O peso oscila naturalmente — observe a tendência ao longo de semanas, não de dias.</p>
        </form>
        {series.length >= 2 ? (
          <LineChart
            title="Peso registrado ao longo do tempo"
            format={(v) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}`}
            points={series.slice(-30).map((w) => ({ key: w.id, label: formatShortDate(w.date), value: w.kg, detail: `${formatShortDate(w.date)}: ${formatWeight(w.kg)}` }))}
          />
        ) : (
          <p className="self-center text-sm text-faint">O gráfico aparece a partir do segundo registro.</p>
        )}
      </div>
    </section>
  );
}

/* ---------- Resumo do dia ---------- */

function DaySummary({
  date,
  isToday,
  done,
  planned,
  waterMl,
  goal,
}: {
  date: string;
  isToday: boolean;
  done: number;
  planned: number;
  waterMl: number;
  goal?: number;
}) {
  const mealsRatio = planned ? Math.min(done / planned, 1) : null;
  const waterRatio = goal ? Math.min(waterMl / goal, 1) : null;
  const all = planned > 0 && done >= planned && (!goal || waterMl >= goal);
  return (
    <section aria-label={`Resumo de ${isToday ? "hoje" : formatLongDate(date)}`} className="surface rounded-lg p-5 sm:p-6">
      <div className="grid grid-cols-2 gap-4 sm:gap-8">
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-4 sm:text-left">
          <ProgressRing value={mealsRatio} size={76} stroke={7} label={`${done} de ${planned || done} refeições`}>
            <UtensilsCrossed size={20} className="text-accent" aria-hidden />
          </ProgressRing>
          <div className="min-w-0">
            <p className="text-[12.5px] text-muted">Refeições</p>
            <p className="num text-[22px] font-semibold leading-tight text-ink sm:text-[26px]">
              {done}
              {planned > 0 && <span className="text-[15px] font-normal text-faint"> de {planned}</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-4 sm:text-left">
          <ProgressRing value={waterRatio} size={76} stroke={7} label={`${formatMl(waterMl)} de água`}>
            <Droplet size={20} className="text-accent" aria-hidden />
          </ProgressRing>
          <div className="min-w-0">
            <p className="text-[12.5px] text-muted">Água</p>
            <p className="num whitespace-nowrap text-[22px] font-semibold leading-tight text-ink sm:text-[26px]">
              {formatMl(waterMl)}
              {goal && <span className="whitespace-nowrap text-[15px] font-normal text-faint"> de {formatMl(goal)}</span>}
            </p>
          </div>
        </div>
      </div>
      {all && <p className="mt-4 text-[13.5px] text-accent">Dia completo: todas as refeições e a meta de água. 🔥</p>}
    </section>
  );
}

/* ---------- Semana ---------- */

const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function WeekGrid({
  week,
  plannedCount,
  goal,
  selected,
  today,
  onSelect,
}: {
  week: { date: string; meals: MealLog[]; waterMl: number }[];
  plannedCount: number;
  goal?: number;
  selected: string;
  today: string;
  onSelect: (d: string) => void;
}) {
  const full = week.filter((d) => plannedCount > 0 && d.meals.length >= plannedCount && (!goal || d.waterMl >= goal)).length;
  return (
    <section aria-labelledby="week-title">
      <SectionTitle aside={plannedCount ? `${full} de 7 dias completos` : "Últimos 7 dias"}>
        <span id="week-title">Sua semana</span>
      </SectionTitle>
      <ol className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-3">
        {week.map((d) => {
          const dots = Math.max(plannedCount, d.meals.length);
          const water = goal ? Math.min(d.waterMl / goal, 1) : d.waterMl ? 1 : 0;
          const complete = plannedCount > 0 && d.meals.length >= plannedCount && (!goal || d.waterMl >= goal);
          const wd = WD[new Date(`${d.date}T12:00:00`).getDay()];
          return (
            <li key={d.date}>
              <button
                type="button"
                onClick={() => onSelect(d.date)}
                aria-pressed={selected === d.date}
                aria-label={`${formatLongDate(d.date)}: ${d.meals.length} refeições, ${d.waterMl ? formatMl(d.waterMl) : "sem água registrada"}`}
                className={cn(
                  "flex w-full flex-col items-center gap-2 rounded-lg border px-1 py-3 transition-colors sm:py-4",
                  selected === d.date ? "border-accent bg-accent/8" : "border-line-soft hover:border-line",
                  complete && selected !== d.date && "border-accent/40",
                )}
              >
                <span className={cn("text-[11px] sm:text-[12px]", d.date === today ? "font-semibold text-ink" : "text-muted")}>
                  {d.date === today ? "Hoje" : wd}
                </span>
                <span className="num text-[15px] font-semibold text-ink sm:text-[17px]">{Number(d.date.slice(8))}</span>
                <span className="flex min-h-2 flex-wrap justify-center gap-[3px] px-0.5" aria-hidden>
                  {Array.from({ length: Math.min(dots, 6) }, (_, i) => (
                    <span key={i} className={cn("size-1.5 rounded-full sm:size-2", i < d.meals.length ? "bg-accent" : "bg-line")} />
                  ))}
                </span>
                <span className="relative h-10 w-2.5 overflow-hidden rounded-full bg-surface-3 sm:h-12 sm:w-3" aria-hidden>
                  <span
                    className="absolute inset-x-0 bottom-0 rounded-full bg-sky-400/80 transition-[height] duration-500"
                    style={{ height: `${water * 100}%` }}
                  />
                </span>
                {complete ? (
                  <span className="text-[11px] text-accent" aria-hidden>
                    ✓
                  </span>
                ) : (
                  <span className="text-[11px] text-transparent" aria-hidden>
                    ·
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-faint">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-accent" aria-hidden /> refeição feita
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-1.5 rounded-full bg-sky-400/80" aria-hidden /> água do dia
        </span>
        <span>Toque num dia para ver os detalhes.</span>
      </p>
    </section>
  );
}
