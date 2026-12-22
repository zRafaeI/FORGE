"use client";

import { useState } from "react";
import { Trophy, X } from "lucide-react";
import { useAppear } from "@/features/dashboard/day-summary";
import { Check, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/feedback";
import { closeDay } from "@/lib/store/actions";
import { CloseDayDialog, MOOD_EMOJI } from "@/features/ritual/ritual-card";
import type { DayItem } from "@/lib/logic/stats";
import { useForge } from "@/lib/store/forge-store";
import { countdownState, type CountdownDayState } from "@/lib/logic/countdown";
import { cn } from "@/components/ui/cn";

const CELL: Record<CountdownDayState, string> = {
  closed: "bg-accent text-on-accent border-transparent",
  today: "countdown-today border-accent text-ink",
  missed: "border-line-soft bg-surface-2/60 text-faint line-through",
  future: "border-line-soft text-muted",
};

const STATE_LABEL: Record<CountdownDayState, string> = {
  closed: "fechado",
  today: "hoje, ainda aberto",
  missed: "não fechado",
  future: "ainda vai chegar",
};

/** Reta final do ano no Dashboard: os dias de 21 a 31/12, cada um marcado ao fechar o dia. */
export function CountdownCard({ today }: { today: string; items?: DayItem[] }) {
  const { data, update } = useForge();
  const toast = useToast();
  const [closeOpen, setCloseOpen] = useState(false);
  const s = countdownState(data.rituals, today);
  const ritual = data.rituals?.[today];
  if (!s) return null;
  const current = s.days.find((d) => d.date === today);

  let message: string;
  if (s.phase === "done") {
    message =
      s.closed === s.total
        ? `Perfeito. Você entrou em ${s.year} forjado. 🔥`
        : s.closed >= 8
          ? `Entrada forte em ${s.year}. Agora é manter o ritmo.`
          : "Agora é seguir: um dia fechado de cada vez.";
  } else if (current?.day === 31 && s.closedToday) {
    message = `Último dia fechado. Feliz ${s.year}! 🎆`;
  } else if (s.closedToday) {
    message = `Dia ${current?.day} marcado. Dá para entrar em ${s.year} com até ${s.possible} dias.`;
  } else {
    message = `Feche o dia de hoje para marcar o ${current?.day}. Dá para entrar em ${s.year} com ${s.possible} de ${s.total}.`;
  }

  return (
    <section aria-labelledby="countdown-title" className="countdown-card surface relative overflow-hidden rounded-lg p-5">
      <div className="relative flex items-end justify-between gap-4">
        <div>
          <h2 id="countdown-title" className="text-[13px] font-medium text-muted">
            Rumo a {s.year}
          </h2>
          {s.phase === "running" ? (
            <p className="mt-1 flex items-baseline gap-2">
              <span className="type-display num text-[2rem] leading-none text-ink">{s.left}</span>
              <span className="text-[14px] text-muted">{s.left === 1 ? "dia para a virada" : "dias para a virada"}</span>
            </p>
          ) : (
            <p className="mt-1 flex items-baseline gap-2">
              <span className="type-display num text-[2rem] leading-none text-ink">{s.closed}</span>
              <span className="text-[14px] text-muted">de {s.total} dias fechados</span>
            </p>
          )}
        </div>
        <p className="num shrink-0 pb-1 text-right text-[13px] text-muted">
          <span className="text-lg font-semibold text-accent">{s.closed}</span>/{s.total}
          <span className="block text-[11px] text-faint">fechados</span>
        </p>
      </div>

      <CountdownTrack days={s.days} />

      <p className="relative mt-3 text-[13.5px] leading-relaxed text-ink/90">{message}</p>

      {s.phase === "running" && (
        <div className="relative mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-3.5">
          {s.closedToday ? (
            <>
              <p className="text-[14px] text-muted">
                <span aria-hidden>{MOOD_EMOJI[ritual?.mood ?? 4]}</span> Dia fechado
                {ritual?.tomorrow && <span className="text-faint"> · Amanhã: {ritual.tomorrow}</span>}
              </p>
              <Button size="sm" variant="ghost" onClick={() => setCloseOpen(true)}>
                Editar
              </Button>
            </>
          ) : (
            <>
              <p className="text-[13px] text-muted">Leva 30 segundos: uma nota e uma frase para amanhã.</p>
              <Button size="sm" variant="primary" icon={<Flame size={15} />} onClick={() => setCloseOpen(true)}>
                Fechar o dia
              </Button>
            </>
          )}
        </div>
      )}
      <CloseDayDialog
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        missions={[]}
        onToggle={() => {}}
        initial={{ mood: ritual?.mood, tomorrow: ritual?.tomorrow }}
        onSave={(input) => {
          const first = !ritual?.closedAt;
          update((d) => closeDay(d, today, input));
          toast({ message: first ? `Dia ${current?.day} marcado rumo a ${s.year} 🔥` : "Fechamento atualizado." });
        }}
      />
    </section>
  );
}

/** Trilha até a virada: bolinhas ligadas por uma linha que vai se acendendo a cada dia fechado. */
function CountdownTrack({ days }: { days: { date: string; day: number; state: CountdownDayState }[] }) {
  const on = useAppear();
  const n = days.length;
  const lastClosed = days.reduce((m, d, i) => (d.state === "closed" ? i : m), -1);
  const todayIdx = days.findIndex((d) => d.state === "today");
  const reach = Math.max(lastClosed, todayIdx);
  const pct = (i: number) => (n > 1 ? (i / (n - 1)) * 100 : 0);
  return (
    <div className="relative mt-5 px-3 sm:px-4">
      <ol className="relative flex items-center justify-between" aria-label={`Dias de ${days[0].day} a 31 de dezembro`}>
        {/* trilho e parte acesa */}
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-3" aria-hidden />
        <span
          className="track-fill absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full"
          style={{ width: `${on && reach >= 0 ? pct(reach) : 0}%`, transition: "width 1.2s cubic-bezier(.2,.8,.2,1) .2s" }}
          aria-hidden
        />
        {days.map((d, i) => {
          const last = i === n - 1;
          return (
            <li key={d.date} aria-label={`${d.day} de dezembro: ${STATE_LABEL[d.state]}`} className="relative z-[1] flex flex-col items-center">
              <span
                className={cn(
                  "flex items-center justify-center rounded-full border-2 transition-transform duration-500",
                  last ? "size-9 sm:size-11" : "size-6 sm:size-8",
                  d.state === "closed" && "border-accent bg-accent text-on-accent",
                  d.state === "today" && "track-today border-accent bg-surface text-accent",
                  d.state === "missed" && "border-line bg-surface-2 text-faint",
                  d.state === "future" && "border-line-soft bg-surface text-faint",
                  last && d.state !== "closed" && "border-accent/60 text-accent",
                )}
                style={{ transform: on ? "scale(1)" : "scale(.4)", transitionDelay: `${0.1 + i * 0.05}s` }}
              >
                {d.state === "closed" ? (
                  <Check size={last ? 18 : 13} strokeWidth={3} aria-hidden />
                ) : d.state === "missed" ? (
                  <X size={12} strokeWidth={3} aria-hidden />
                ) : last ? (
                  <Trophy size={16} aria-hidden />
                ) : (
                  <span className="num text-[10px] font-semibold sm:text-[11px]">{d.day}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-2 flex justify-between text-[11px] text-faint" aria-hidden>
        <span>{days[0].day}/12</span>
        <span className="font-medium text-accent">31/12 🎆</span>
      </div>
    </div>
  );
}
