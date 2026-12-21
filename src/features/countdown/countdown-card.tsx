"use client";

import { useState } from "react";
import { Check, Dumbbell, Flame } from "lucide-react";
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
export function CountdownCard({ today, items = [] }: { today: string; items?: DayItem[] }) {
  const { data, update } = useForge();
  const toast = useToast();
  const [closeOpen, setCloseOpen] = useState(false);
  const s = countdownState(data.rituals, today);
  const ritual = data.rituals?.[today];
  if (!s) return null;
  const current = s.days.find((d) => d.date === today);
  const workouts = s.phase === "running" ? items.filter((i) => i.category === "treino") : [];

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
    <section aria-labelledby="countdown-title" className="countdown-card surface relative overflow-hidden rounded-lg p-5 sm:p-6">
      <div className="relative flex items-end justify-between gap-4">
        <div>
          <h2 id="countdown-title" className="text-[13px] font-medium text-muted">
            Rumo a {s.year}
          </h2>
          {s.phase === "running" ? (
            <p className="mt-1 flex items-baseline gap-2">
              <span className="type-display num text-[3.25rem] leading-none text-ink">{s.left}</span>
              <span className="text-[15px] text-muted">{s.left === 1 ? "dia para a virada" : "dias para a virada"}</span>
            </p>
          ) : (
            <p className="mt-1 flex items-baseline gap-2">
              <span className="type-display num text-[3.25rem] leading-none text-ink">{s.closed}</span>
              <span className="text-[15px] text-muted">de {s.total} dias fechados</span>
            </p>
          )}
        </div>
        <p className="num shrink-0 pb-1 text-right text-[13px] text-muted">
          <span className="text-lg font-semibold text-accent">{s.closed}</span>/{s.total}
          <span className="block text-[11px] text-faint">fechados</span>
        </p>
      </div>

      <ol className="relative mt-5 grid grid-cols-11 gap-1.5" aria-label={`Dias de ${s.days[0].day} a 31 de dezembro`}>
        {s.days.map((d) => (
          <li
            key={d.date}
            aria-label={`${d.day} de dezembro: ${STATE_LABEL[d.state]}`}
            className={cn(
              "num flex h-9 min-w-0 sm:h-11 flex-col items-center justify-center rounded-md border text-[12px] font-semibold sm:text-[13px]",
              CELL[d.state],
              d.day === 31 && d.state !== "closed" && "border-accent/50",
            )}
          >
            {d.state === "closed" ? <Check size={14} strokeWidth={3} aria-hidden /> : d.day}
          </li>
        ))}
      </ol>
      <div className="relative mt-1.5 flex justify-between text-[11px] text-faint" aria-hidden>
        <span>{s.days[0].day}/12</span>
        <span>31/12 🎆</span>
      </div>

      <p className="relative mt-4 text-[14px] leading-relaxed text-ink/90">{message}</p>
      {workouts.length > 0 && (
        <ul className="relative mt-3 flex flex-wrap gap-2" aria-label="Treinos de hoje">
          {workouts.map((w) => (
            <li
              key={w.id}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px]",
                w.status === "done" ? "border-transparent bg-accent/15 text-accent" : "border-line-soft text-muted",
              )}
            >
              {w.status === "done" ? <Check size={13} strokeWidth={3} aria-hidden /> : <Dumbbell size={13} aria-hidden />}
              <span className="text-ink">{w.title}</span>
              {w.time && <span className="num">{w.time}</span>}
            </li>
          ))}
        </ul>
      )}

      {s.phase === "running" && (
        <div className="relative mt-5 flex items-center justify-between gap-3 border-t border-line-soft pt-4">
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
