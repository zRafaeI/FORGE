"use client";

import { Flame, Trophy } from "lucide-react";
import { useForge } from "@/lib/store/forge-store";
import { addDays, diffDays, formatLongDate } from "@/lib/logic/dates";
import { bestStreak, closedStreak, countdownState, streakGoal } from "@/lib/logic/countdown";
import { CloseDayBar } from "@/features/ritual/close-day-bar";
import { useAppear } from "@/features/dashboard/day-summary";
import { cn } from "@/components/ui/cn";

/**
 * Sequência de dias fechados: fica no Dashboard o ano todo (o Rumo a 2027 aparece só na reta final).
 * Mostra a sequência, a próxima meta, os últimos 14 dias e o botão de fechar o dia.
 */
export function StreakCard({ today }: { today: string }) {
  const { data } = useForge();
  const on = useAppear();
  const streak = closedStreak(data.rituals, today);
  const best = Math.max(bestStreak(data.rituals), streak);
  const { prev, next } = streakGoal(streak);
  const progress = (streak - prev) / (next - prev);
  const year = Number(today.slice(0, 4));
  const dayOfYear = diffDays(`${year}-01-01`, today) + 1;
  const last = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const recap = countdownState(data.rituals, today);
  const closedToday = !!data.rituals?.[today]?.closedAt;

  const message =
    streak === 0
      ? closedToday
        ? "Dia fechado. A sequência começa hoje."
        : "Feche o dia de hoje e comece uma sequência nova."
      : closedToday
        ? `${streak} ${streak === 1 ? "dia" : "dias"} seguidos. Amanhã vale ${streak + 1}.`
        : `Feche hoje para chegar a ${streak + 1} ${streak + 1 === 1 ? "dia" : "dias"} seguidos.`;

  return (
    <section aria-labelledby="streak-title" className="countdown-card surface relative overflow-hidden rounded-lg p-5">
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <h2 id="streak-title" className="text-[13px] font-medium text-muted">
            Sua sequência
          </h2>
          <p className="mt-1 flex items-baseline gap-2">
            <Flame size={26} className={cn("self-center", streak ? "text-accent drop-shadow-[0_0_8px_var(--color-accent)]" : "text-faint")} aria-hidden />
            <span className="type-display num text-[2.4rem] leading-none text-ink">{streak}</span>
            <span className="text-[14px] text-muted">{streak === 1 ? "dia fechado seguido" : "dias fechados seguidos"}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="num text-[13px] font-semibold text-accent">
            {year} · dia {dayOfYear}
          </p>
          <p className="mt-0.5 flex items-center justify-end gap-1 text-[11.5px] text-faint">
            <Trophy size={12} aria-hidden /> recorde: {best}
          </p>
        </div>
      </div>

      {/* Próxima meta */}
      <div className="relative mt-5">
        <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
          <span className="text-muted">
            Próxima meta: <span className="font-semibold text-ink">{next} dias</span>
          </span>
          <span className="num text-faint">faltam {next - streak}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-surface-3" aria-hidden>
          <div
            className="track-fill h-full rounded-full"
            style={{ width: `${(on ? progress : 0) * 100}%`, transition: "width 1.1s cubic-bezier(.2,.8,.2,1) .2s" }}
          />
        </div>
      </div>

      {/* Últimos 14 dias */}
      <ol className="relative mt-4 grid grid-cols-14 gap-1" aria-label="Últimos 14 dias">
        {last.map((d, i) => {
          const c = !!data.rituals?.[d]?.closedAt;
          const isToday = d === today;
          return (
            <li
              key={d}
              aria-label={`${formatLongDate(d)}: ${c ? "fechado" : isToday ? "aberto" : "não fechado"}`}
              className={cn(
                "h-6 rounded-[5px] transition-[transform,opacity] duration-500 sm:h-7",
                c ? "bg-accent" : isToday ? "track-today border-2 border-accent bg-surface" : "bg-surface-3",
              )}
              style={{ transform: on ? "scale(1)" : "scale(.3)", opacity: on ? 1 : 0, transitionDelay: `${0.1 + i * 0.03}s` }}
            />
          );
        })}
      </ol>
      <div className="relative mt-1.5 flex justify-between text-[11px] text-faint" aria-hidden>
        <span>14 dias atrás</span>
        <span>hoje</span>
      </div>

      <p className="relative mt-3 text-[13.5px] leading-relaxed text-ink/90">{message}</p>
      {recap?.phase === "done" && (
        <p className="relative mt-1 text-[12.5px] text-muted">
          Reta final de {recap.year - 1}: você fechou {recap.closed} de {recap.total} dias. {recap.closed === recap.total ? "Perfeito 🎆" : ""}
        </p>
      )}

      <CloseDayBar today={today} toastFirst={`Dia ${streak + (closedToday ? 0 : 1)} da sequência 🔥`} />
    </section>
  );
}
