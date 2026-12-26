"use client";

import { useMemo, useState } from "react";
import { Check, Pencil, Plus, Target, Trash2, Trophy } from "lucide-react";
import type { Goal } from "@/lib/domain/types";
import { useForge } from "@/lib/store/forge-store";
import { useToday } from "@/lib/store/use-clock";
import { activeGoals, AREAS, formatAmount, goalEnd, goalProgress, goalsSummary, GOAL_IDEAS, isMoney, METRICS, withUnit } from "@/lib/logic/goals";
import { archiveGoal, bumpGoal, saveGoal, toggleGoalDone, toggleGoalStep } from "@/lib/store/actions";
import { PageHeader } from "@/components/layout/page-header";
import { Button, IconButton } from "@/components/ui/button";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/components/ui/cn";
import { amountText, GoalBar, GoalIcon, StatusChip, YearRing } from "./goal-visuals";
import { Input } from "@/components/ui/form";
import { GoalDialog, type GoalSeed } from "./goal-form";
import { planYear } from "./goals-card";
import { useShortcut } from "@/lib/use-shortcut";

export function GoalsPage() {
  const today = useToday();
  if (!today) return null;
  return <GoalsContent today={today} />;
}

function GoalsContent({ today }: { today: string }) {
  const { data, update } = useForge();
  const toast = useToast();
  const year = planYear(today);
  const goals = activeGoals(data, year);
  const s = useMemo(() => goalsSummary(goals, data, today), [goals, data, today]);
  const [editing, setEditing] = useState<{ goal?: Goal; seed?: GoalSeed } | null>(null);
  useShortcut("nova", () => setEditing({}));

  const remove = (g: Goal) => {
    const before = data;
    update((d) => archiveGoal(d, g.id));
    toast({ message: `"${g.title}" saiu das metas.`, action: { label: "Desfazer", run: () => update(() => before) } });
  };

  const soon = today < `${year}-01-01`;
  const daysLeft = Math.max(0, Math.round((Date.parse(`${year}-12-31`) - Date.parse(today)) / 864e5));

  return (
    <>
      <PageHeader
        title={`Metas ${year}`}
        description={soon ? `Defina agora e comece ${year} sabendo para onde vai.` : "O que você decidiu conquistar este ano, e o seu ritmo até aqui."}
        actions={
          goals.length ? (
            <Button variant="primary" icon={<Plus size={16} strokeWidth={2.6} />} onClick={() => setEditing({})}>
              Nova meta
            </Button>
          ) : undefined
        }
      />

      {goals.length === 0 ? (
        <section className="goals-card surface relative overflow-hidden rounded-lg p-6 sm:p-8">
          <div className="relative max-w-xl">
            <span className="flex size-12 items-center justify-center rounded-md bg-accent/12 text-accent">
              <Target size={24} aria-hidden />
            </span>
            <h2 className="type-title mt-4 text-[22px] text-ink">O que você vai conquistar em {year}?</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
              Pode ser qualquer coisa: limpar o nome, guardar dinheiro, entrar na faculdade, tirar a CNH, correr mais. Escolha de 3 a 5 e acompanhe o seu ritmo o ano todo.
            </p>
            <p className="mt-5 text-[13px] font-medium text-muted">Comece por uma ideia ou crie a sua</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {GOAL_IDEAS.map((i) => (
                <button
                  key={i.title}
                  type="button"
                  onClick={() => setEditing({ seed: i })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[13px] text-ink transition-colors hover:border-accent/60"
                >
                  <Plus size={13} className="text-accent" aria-hidden />
                  {i.title}
                </button>
              ))}
            </div>
            <Button variant="primary" className="mt-6" icon={<Plus size={16} strokeWidth={2.6} />} onClick={() => setEditing({})}>
              Criar minha meta
            </Button>
          </div>
        </section>
      ) : (
        <>
          <section className="goals-card surface relative overflow-hidden rounded-lg p-5 sm:p-6" aria-label="Resumo das metas">
            <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:gap-8">
              <YearRing avg={s.avg} expected={s.expected} size={132} label={`de ${year}`} />
              <div className="grid w-full min-w-0 flex-1 grid-cols-3 gap-2 sm:gap-3">
                <Stat label="No ritmo" value={`${s.good}/${goals.length}`} />
                <Stat label="Conquistas" value={String(s.done)} />
                <Stat label={soon ? "Começa em" : "Faltam"} value={soon ? `${Math.round((Date.parse(`${year}-01-01`) - Date.parse(today)) / 864e5)} d` : `${daysLeft} d`} />
                <p className="col-span-3 text-center text-[12.5px] text-muted sm:text-left">
                  O anel mostra quanto você já fez das metas. O ponto é onde o ano está: {soon ? `começa em 1º de janeiro` : `${Math.round(s.expected * 100)}% de ${year} já passou`}.
                </p>
              </div>
            </div>
          </section>
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {s.list.map(({ goal, p }, i) => (
              <li key={goal.id}>
                <GoalCard
                  goal={goal}
                  index={i}
                  today={today}
                  onEdit={() => setEditing({ goal })}
                  onRemove={() => remove(goal)}
                  onBump={(n) => update((d) => bumpGoal(d, goal.id, n))}
                  onStep={(id) => update((d) => toggleGoalStep(d, goal.id, id, today))}
                  onDone={() => {
                    const was = !!goal.doneOn;
                    update((d) => toggleGoalDone(d, goal.id, today));
                    if (!was) toast({ message: `Conquistada: ${goal.title}! 🏆` });
                  }}
                  p={p}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <GoalDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        year={year}
        goal={editing?.goal}
        seed={editing?.seed}
        onSave={(draft) => {
          const id = editing?.goal?.id;
          update((d) => saveGoal(d, draft, id));
          setEditing(null);
          toast({ message: id ? "Meta salva." : "Meta criada. Bora! 🔥" });
        }}
      />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-surface-2/70 px-3 py-2.5">
      <p className="text-[11.5px] text-muted">{label}</p>
      <p className="num mt-0.5 text-[20px] font-semibold text-ink">{value}</p>
    </div>
  );
}

function GoalCard({
  goal,
  p,
  index,
  today,
  onEdit,
  onRemove,
  onBump,
  onStep,
  onDone,
}: {
  goal: Goal;
  p: ReturnType<typeof goalProgress>;
  index: number;
  today: string;
  onEdit: () => void;
  onRemove: () => void;
  onBump: (n: number) => void;
  onStep: (id: string) => void;
  onDone: () => void;
}) {
  const [amount, setAmount] = useState("");
  const kindLabel = [
    goal.area ? AREAS[goal.area] : null,
    goal.kind === "auto" && goal.metric ? `Automática · ${METRICS[goal.metric].label.toLocaleLowerCase("pt-BR")}` : goal.kind === "count" ? "Número" : goal.steps?.length ? "Conquista com etapas" : "Conquista",
  ]
    .filter(Boolean)
    .join(" · ");
  const simple = goal.kind === "steps" && !goal.steps?.length;
  const big = goal.kind === "count" && ((goal.target ?? 0) > 100 || isMoney(goal.unit ?? ""));
  const addAmount = () => {
    const v = Number(amount.replace(/\./g, "").replace(",", "."));
    if (v > 0) {
      onBump(v);
      setAmount("");
    }
  };
  const running = p.status !== "soon" && p.status !== "done" && today <= goalEnd(goal);
  return (
    <article className="surface flex h-full flex-col rounded-lg p-5">
      <div className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", p.status === "done" ? "bg-accent text-on-accent" : "bg-accent/12 text-accent")}>
          {p.status === "done" ? <Check size={20} strokeWidth={3} aria-hidden /> : <GoalIcon goal={goal} size={19} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-semibold leading-snug text-ink">{goal.title}</h3>
          <p className="mt-0.5 text-[12px] text-muted">
            {kindLabel}
            {goal.deadline ? ` · até ${goal.deadline.slice(8)}/${goal.deadline.slice(5, 7)}` : ""}
          </p>
        </div>
        <div className="-mr-2 -mt-1 flex">
          <IconButton label={`Editar ${goal.title}`} onClick={onEdit}>
            <Pencil size={15} />
          </IconButton>
          <IconButton label={`Tirar ${goal.title}`} onClick={onRemove}>
            <Trash2 size={15} />
          </IconButton>
        </div>
      </div>

      {simple ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-[13.5px] text-muted">{p.current ? `Conquistada em ${goal.doneOn?.slice(8)}/${goal.doneOn?.slice(5, 7)}` : p.status === "soon" ? `Vale a partir de 1º de janeiro` : `${p.daysLeft} dias até o prazo`}</p>
          <StatusChip p={p} />
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-end justify-between gap-3">
            <p className="num text-[13px] text-muted">
              <span className="text-[24px] font-semibold text-ink">{formatAmount(p.current, p.unit)}</span> de {withUnit(p.target, p.unit)}
            </p>
            <StatusChip p={p} />
          </div>
          <div className="mt-2.5">
            <GoalBar p={p} delay={120 + index * 120} tall />
          </div>
          {running && goal.kind !== "steps" && (
            <p className="num mt-2 text-[12px] text-faint">
              Hoje o esperado era {withUnit(p.expected * p.target, p.unit)} · {Math.round(p.pct * 100)}% feito
            </p>
          )}
        </>
      )}
      {simple && (
        <Button
          variant={p.current ? "secondary" : "primary"}
          className="mt-4 self-start"
          icon={p.current ? <Check size={16} strokeWidth={3} /> : <Trophy size={16} />}
          onClick={onDone}
          aria-pressed={!!p.current}
        >
          {p.current ? "Conquistada" : "Conquistei!"}
        </Button>
      )}

      {goal.kind === "count" &&
        (big ? (
          <form
            className="mt-4 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addAmount();
            }}
          >
            <Input
              className="h-8 w-32"
              inputMode="decimal"
              aria-label={`Quanto somar em ${goal.title}`}
              placeholder={isMoney(goal.unit ?? "") ? "R$ 200" : "Quanto?"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Button size="sm" variant="primary" type="submit" icon={<Plus size={15} strokeWidth={2.8} />}>
              Somar
            </Button>
          </form>
        ) : (
          <div className="mt-4 flex items-center gap-2">
            <Button size="sm" variant="primary" icon={<Plus size={15} strokeWidth={2.8} />} onClick={() => onBump(1)}>
              Marcar +1 {goal.unit ? singular(goal.unit) : ""}
            </Button>
            {!!goal.count && (
              <Button size="sm" variant="ghost" onClick={() => onBump(-1)}>
                Desfazer 1
              </Button>
            )}
          </div>
        ))}
      {goal.kind === "steps" && (
        <ul className={cn("mt-4 divide-y divide-line-soft border-t border-line-soft", !goal.steps?.length && "hidden")}>
          {(goal.steps ?? []).map((st) => (
            <li key={st.id}>
              <button type="button" onClick={() => onStep(st.id)} aria-pressed={!!st.doneOn} className="flex w-full items-center gap-3 py-2.5 text-left text-[14px]">
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                    st.doneOn ? "border-accent bg-accent text-on-accent" : "border-line-strong",
                  )}
                >
                  {st.doneOn && <Check size={13} strokeWidth={3.2} aria-hidden />}
                </span>
                <span className={cn("flex-1", st.doneOn ? "text-muted line-through decoration-line-strong" : "text-ink")}>{st.title}</span>
                {st.doneOn && <span className="num text-[11.5px] text-faint">{st.doneOn.slice(8)}/{st.doneOn.slice(5, 7)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {goal.why && (
        <blockquote className="mt-auto pt-4">
          <p className="rounded-md bg-surface-2/70 px-3.5 py-2.5 font-serif text-[14.5px] italic leading-snug text-ink/85">“{goal.why}”</p>
        </blockquote>
      )}
    </article>
  );
}

const singular = (u: string) => (u.endsWith("s") && u.length > 3 ? u.slice(0, -1) : u);
