"use client";

import { Flame } from "lucide-react";
import { formatLongDate, weekday } from "@/lib/logic/dates";
import { cn } from "@/components/ui/cn";
import { useAppear, type Ring } from "./day-summary";

const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/** A semana em anéis: cada dia com os seus quatro anéis (rotina, treino, refeições, água), que enchem ao abrir. */
export function WeekBars({
  days,
  today,
}: {
  days: { date: string; score: number | null; closed: boolean; rings: Ring[] }[];
  today: string;
}) {
  const on = useAppear();
  return (
    <ol className="mt-5 grid grid-cols-7 gap-1 sm:gap-3">
      {days.map((d, i) => {
        const isToday = d.date === today;
        const pct = d.score === null ? null : Math.round(d.score * 100);
        return (
          <li
            key={d.date}
            aria-label={`${formatLongDate(d.date)}: ${pct === null ? "sem metas" : `${pct}%`}${d.closed ? ", dia fechado" : ""}`}
            className={cn("flex flex-col items-center gap-1.5 rounded-lg py-2.5 sm:py-3", isToday && "bg-accent/8 ring-1 ring-accent/30")}
          >
            <span className={cn("text-[11px] sm:text-[12px]", isToday ? "font-semibold text-ink" : "text-faint")}>
              {isToday ? "Hoje" : WD[weekday(d.date)]}
            </span>
            <MiniRings rings={d.rings} on={on} delay={0.1 + i * 0.08} />
            <span className={cn("num text-[11px] sm:text-[12px]", isToday ? "font-semibold text-ink" : "text-muted")}>{pct === null ? "—" : `${pct}%`}</span>
            <span className="flex h-3.5 items-center" aria-hidden>
              {d.closed && <Flame size={13} className="text-accent drop-shadow-[0_0_4px_var(--color-accent)]" />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function MiniRings({ rings: all, on, delay }: { rings: Ring[]; on: boolean; delay: number }) {
  // Só os anéis que têm meta ocupam espaço, para ficarem grossos e legíveis.
  const rings = all.filter((r) => r.value !== null);
  const size = 46;
  const stroke = rings.length <= 2 ? 6 : rings.length === 3 ? 5 : 4;
  const gap = 1.5;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 sm:scale-125" aria-hidden>
      {rings.map((r, i) => {
        const rad = size / 2 - stroke / 2 - i * (stroke + gap);
        const c = 2 * Math.PI * rad;
        const v = on ? (r.value ?? 0) : 0;
        return (
          <g key={r.key}>
            <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={r.color} strokeOpacity={0.13} strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={rad}
              fill="none"
              stroke={r.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - v)}
              style={{ transition: `stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1) ${delay + i * 0.06}s`, opacity: r.value ? 1 : 0 }}
            />
          </g>
        );
      })}
    </svg>
  );
}
