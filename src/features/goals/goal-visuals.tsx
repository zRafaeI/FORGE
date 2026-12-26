"use client";

import { BookOpen, Briefcase, Dumbbell, Flame, Footprints, GraduationCap, HandHeart, Hash, HeartPulse, ListChecks, Sparkles, Target, Wallet } from "lucide-react";
import type { Goal } from "@/lib/domain/types";
import { formatAmount, withUnit, type GoalProgress } from "@/lib/logic/goals";
import { cn } from "@/components/ui/cn";
import { useAppear, useCountUp } from "@/features/dashboard/day-summary";

const AREA_ICON = { financas: Wallet, saude: HeartPulse, estudos: GraduationCap, carreira: Briefcase, pessoal: Sparkles, fe: HandHeart, treino: Dumbbell } as const;

export function GoalIcon({ goal, size = 16 }: { goal: Goal; size?: number }) {
  if (goal.kind === "auto" && (goal.metric === "km" || goal.metric === "corridas")) return <Footprints size={size} aria-hidden />;
  if (goal.kind === "count" && /livro|leitura|ler/i.test(`${goal.unit} ${goal.title}`)) return <BookOpen size={size} aria-hidden />;
  if (goal.area) {
    const I = AREA_ICON[goal.area];
    return <I size={size} aria-hidden />;
  }
  if (goal.kind === "steps") return <ListChecks size={size} aria-hidden />;
  if (goal.kind === "count") return /livro|leitura|ler/i.test(`${goal.unit} ${goal.title}`) ? <BookOpen size={size} aria-hidden /> : <Hash size={size} aria-hidden />;
  if (goal.metric === "treinos") return <Dumbbell size={size} aria-hidden />;
  if (goal.metric === "dias-fechados") return <Flame size={size} aria-hidden />;
  if (goal.metric === "km" || goal.metric === "corridas") return <Footprints size={size} aria-hidden />;
  return <Target size={size} aria-hidden />;
}

export function statusText(p: GoalProgress): string {
  switch (p.status) {
    case "soon":
      return p.startsIn === 1 ? "Começa amanhã" : `Começa em ${p.startsIn} dias`;
    case "done":
      return "Conquistada";
    case "ahead":
      return "Adiantada";
    case "on":
      return p.target === 1 && !p.unit ? "Em aberto" : "No ritmo";
    case "behind":
      return `${withUnit(Math.ceil(p.unit === "km" ? p.gap * 10 : p.gap) / (p.unit === "km" ? 10 : 1), p.unit)} atrás`;
    case "late":
      return "O prazo passou";
  }
}

export function StatusChip({ p, className }: { p: GoalProgress; className?: string }) {
  const tone =
    p.status === "done"
      ? "bg-accent text-on-accent"
      : p.status === "behind" || p.status === "late"
        ? "bg-warn/15 text-warn"
        : p.status === "soon"
          ? "bg-surface-3 text-muted"
          : "bg-accent/12 text-accent";
  return <span className={cn("num inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium", tone, className)}>{statusText(p)}</span>;
}

/** Barra da meta: o que foi feito (cresce ao aparecer) e uma marquinha de onde deveria estar hoje. */
export function GoalBar({ p, delay = 0, tall = false }: { p: GoalProgress; delay?: number; tall?: boolean }) {
  const on = useAppear();
  const behind = p.status === "behind" || p.status === "late";
  return (
    <div className={cn("relative overflow-visible rounded-full bg-surface-3", tall ? "h-3" : "h-2")} aria-hidden>
      <div
        className={cn("h-full rounded-full transition-[width] duration-[1100ms] ease-out", behind ? "bg-warn" : "goal-fill")}
        style={{ width: on ? `${Math.max(p.pct > 0 ? 2 : 0, p.pct * 100)}%` : "0%", transitionDelay: `${delay}ms` }}
      />
      {p.status !== "done" && p.expected > 0 && p.expected < 1 && (
        <span
          className="absolute top-1/2 h-[calc(100%+8px)] w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/70 transition-opacity duration-500"
          style={{ left: `${p.expected * 100}%`, opacity: on ? 1 : 0, transitionDelay: `${delay + 700}ms` }}
        />
      )}
    </div>
  );
}

/** Anel do ano: o arco é o progresso médio das metas; a marquinha é quanto do ano já passou. */
export function YearRing({ avg, expected, size = 104, label = "das metas" }: { avg: number; expected: number; size?: number; label?: string }) {
  const on = useAppear();
  const shown = useCountUp(Math.round(avg * 100), on, 1100);
  const r = 42;
  const c = 2 * Math.PI * r;
  const ang = expected * 2 * Math.PI - Math.PI / 2;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className="-rotate-0">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-surface-3)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="url(#goal-grad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={on ? c * (1 - Math.max(avg > 0 ? 0.02 : 0, avg)) : c}
          transform="rotate(-90 50 50)"
          style={{ transition: "stroke-dashoffset 1.3s cubic-bezier(.2,.8,.2,1)" }}
        />
        {expected > 0 && expected < 1 && (
          <circle cx={50 + r * Math.cos(ang)} cy={50 + r * Math.sin(ang)} r="3.6" fill="var(--color-ink)" stroke="var(--color-surface)" strokeWidth="1.6" style={{ opacity: on ? 1 : 0, transition: "opacity .5s 1s" }} />
        )}
        <defs>
          <linearGradient id="goal-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--color-accent)" />
            <stop offset="1" stopColor="var(--color-accent-deep)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="num text-[22px] font-semibold leading-none text-ink">{shown}%</span>
        <span className="mt-1 text-[10.5px] text-muted">{label}</span>
      </div>
    </div>
  );
}

/** "313,9 / 1.000 km", "R$ 2.500 / R$ 10.000", ou o estado de uma conquista simples. */
export function amountText(p: GoalProgress, sep = " / "): string {
  if (p.target === 1 && !p.unit) return p.current ? "Feita" : "A conquistar";
  return `${formatAmount(p.current, p.unit)}${sep}${withUnit(p.target, p.unit)}`;
}
