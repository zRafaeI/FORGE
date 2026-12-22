"use client";

import { Check, Clock } from "lucide-react";
import type { DayItem } from "@/lib/logic/stats";
import { formatDuration, minutesToTime, timeToMinutes } from "@/lib/logic/dates";
import { CATEGORIES } from "@/lib/domain/categories";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Buddy, sceneFor } from "./buddy";

function inTime(min: number) {
  if (min < 1) return "agora";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `em ${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}` : `em ${m} min`;
}

/** O que fazer agora: a atividade em andamento ou a próxima, com o botão de concluir à mão. */
export function NowCard({ items, nowMin, onToggle }: { items: DayItem[]; nowMin: number; onToggle: (i: DayItem) => void }) {
  const timed = items.filter((i) => i.time).sort((a, b) => timeToMinutes(a.time!) - timeToMinutes(b.time!));
  const counted = items.filter((i) => i.status !== "rest");
  const done = counted.filter((i) => i.status === "done").length;
  const open = timed.filter((i) => !i.status);
  const current = open.find((i) => {
    const s = timeToMinutes(i.time!);
    return s <= nowMin && nowMin < s + (i.durationMin ?? 30);
  });
  const next = open.find((i) => timeToMinutes(i.time!) > nowMin);
  const late = open.filter((i) => timeToMinutes(i.time!) + (i.durationMin ?? 30) <= nowMin);
  const focus = current ?? next;
  const ratio = counted.length ? done / counted.length : 0;

  if (!counted.length) return null;

  if (!focus) {
    const allDone = done === counted.length;
    return (
      <section aria-label="Agora" className="now-card surface relative overflow-hidden rounded-lg p-5 sm:p-6">
        <p className="relative text-[13px] font-medium text-accent">{allDone ? "Dia cumprido" : "Sem mais horários hoje"}</p>
        <p className="type-display relative mt-1 text-[1.7rem] leading-tight text-ink sm:text-[2rem]">
          {allDone ? "Tudo feito. Bom trabalho. 🔥" : `${late.length} ${late.length === 1 ? "atividade ficou" : "atividades ficaram"} em aberto`}
        </p>
        <Progress done={done} total={counted.length} ratio={ratio} />
      </section>
    );
  }

  const start = timeToMinutes(focus.time!);
  const dur = focus.durationMin ?? 0;
  const cat = CATEGORIES[focus.category];
  const isNow = focus === current;
  return (
    <section aria-label={isNow ? "Agora" : "Próximo"} className="now-card surface relative overflow-hidden rounded-lg p-5 sm:p-6">
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13px] font-medium">
            <span className={cn("inline-flex items-center gap-1.5", isNow ? "text-accent" : "text-muted")}>
              {isNow && <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden />}
              {isNow ? "Agora" : "Próximo"}
            </span>
            {cat.label.toLocaleLowerCase("pt-BR") !== focus.title.toLocaleLowerCase("pt-BR") && (
              <>
                <span className="text-faint">·</span>
                <span className="text-faint">{cat.label}</span>
              </>
            )}
          </p>
          <div className="mt-1.5 flex min-w-0 items-end gap-2">
            <h2 className="type-display truncate text-[1.9rem] leading-tight text-ink sm:text-[2.4rem]">{focus.title}</h2>
            <Buddy scene={sceneFor(focus.title, focus.category)} className="-mb-1 h-12 w-auto shrink-0 sm:h-14" />
          </div>
          <p className="num mt-1.5 flex flex-wrap items-center gap-x-2 text-[14px] text-muted">
            <Clock size={14} aria-hidden />
            <span>
              {focus.time}
              {dur ? ` – ${minutesToTime((start + dur) % 1440)}` : ""}
            </span>
            <span className="text-faint">·</span>
            <span className={isNow ? "text-accent" : "text-ink"}>
              {isNow ? (dur ? `termina ${inTime(start + dur - nowMin)}` : "começou") : inTime(start - nowMin)}
            </span>
            {dur ? (
              <span className="hidden items-center gap-2 sm:inline-flex">
                <span className="text-faint">·</span>
                {formatDuration(dur)}
              </span>
            ) : null}
          </p>
        </div>
        <Button variant="primary" icon={<Check size={16} strokeWidth={3} />} onClick={() => onToggle(focus)} className="shrink-0">
          <span className="hidden sm:inline">Concluir</span>
          <span className="sr-only sm:hidden">Concluir {focus.title}</span>
        </Button>
      </div>
      {late.length > 0 && (
        <p className="relative mt-3 text-[12.5px] text-warn">
          {late.length === 1 ? `${late[0].title} ficou para trás` : `${late.length} atividades ficaram para trás`}. Dá para marcar na lista abaixo.
        </p>
      )}
      <Progress done={done} total={counted.length} ratio={ratio} />
    </section>
  );
}

function Progress({ done, total, ratio }: { done: number; total: number; ratio: number }) {
  return (
    <div className="relative mt-5 flex items-center gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${ratio * 100}%` }} />
      </div>
      <span className="num shrink-0 text-[12.5px] text-muted">
        {done} de {total} hoje
      </span>
    </div>
  );
}
