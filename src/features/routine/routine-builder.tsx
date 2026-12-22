"use client";

import { useEffect, useMemo, useState } from "react";
import { Wand2 } from "lucide-react";
import type { TimeOfDay } from "@/lib/domain/types";
import { useForge } from "@/lib/store/forge-store";
import { formatDuration } from "@/lib/logic/dates";
import { ALL_DAYS, applyRoutine, buildRoutine, WEEKDAYS, type RoutineAnswers } from "@/lib/logic/routine-template";
import { CATEGORIES } from "@/lib/domain/categories";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/form";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/components/ui/cn";

const WD = ["D", "S", "T", "Q", "Q", "S", "S"];

type Block = { on: boolean; time: TimeOfDay; durationMin: number; days: number[] };

export interface BuilderState {
  wake: TimeOfDay;
  sleep: TimeOfDay;
  work: { on: boolean; start: TimeOfDay; end: TimeOfDay; days: number[] };
  run: Block;
  gym: Block;
  study: Block;
  meals: boolean;
  water: number;
}

export function initialBuilder(wake = "06:00", sleep = "22:30"): BuilderState {
  return {
    wake,
    sleep,
    work: { on: true, start: "08:00", end: "17:00", days: WEEKDAYS },
    run: { on: false, time: wake, durationMin: 40, days: [1, 3, 5] },
    gym: { on: true, time: "19:00", durationMin: 60, days: WEEKDAYS },
    study: { on: false, time: "21:00", durationMin: 30, days: WEEKDAYS },
    meals: true,
    water: 2500,
  };
}

export function toAnswers(s: BuilderState): RoutineAnswers {
  const blk = (b: Block) => (b.on && b.days.length ? { time: b.time, durationMin: b.durationMin, days: b.days } : undefined);
  return {
    wake: s.wake,
    sleep: s.sleep,
    work: s.work.on && s.work.days.length ? { start: s.work.start, end: s.work.end, days: s.work.days } : undefined,
    run: blk(s.run),
    gym: blk(s.gym),
    study: blk(s.study),
    meals: s.meals,
    waterGoalMl: s.water || undefined,
  };
}

function TimeIn({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <input
      type="time"
      value={value}
      aria-label={label}
      onChange={(e) => e.target.value && onChange(e.target.value)}
      className="num rounded-md border border-line-soft bg-bg/50 px-2.5 py-1.5 text-[15px] text-ink"
    />
  );
}

function Days({ value, onChange, label }: { value: number[]; onChange: (v: number[]) => void; label: string }) {
  return (
    <div className="flex gap-1" role="group" aria-label={label}>
      {ALL_DAYS.map((d) => {
        const on = value.includes(d);
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            aria-label={["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"][d]}
            onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d])}
            className={cn("size-8 rounded-full text-[12px] font-semibold transition-colors", on ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-ink")}
          >
            {WD[d]}
          </button>
        );
      })}
    </div>
  );
}

function Section({ title, on, onToggle, children }: { title: string; on: boolean; onToggle: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border p-4 transition-colors", on ? "border-accent/40 bg-accent/5" : "border-line-soft")}>
      <Switch checked={on} onChange={onToggle} label={title} />
      {on && <div className="mt-3 flex flex-col gap-3">{children}</div>}
    </div>
  );
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <span className="text-[13px] text-muted">{label}</span>
    <div className="flex items-center gap-2">{children}</div>
  </div>
);

function DurationIn({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label="Duração"
      className="rounded-md border border-line-soft bg-bg/50 px-2.5 py-1.5 text-[14px] text-ink"
    >
      {[20, 30, 40, 45, 60, 75, 90, 120].map((m) => (
        <option key={m} value={m}>
          {formatDuration(m)}
        </option>
      ))}
    </select>
  );
}

/** Formulário do montador: os horários do dia em blocos que ligam e desligam, com a prévia embaixo. */
export function RoutineBuilderForm({ state, onChange }: { state: BuilderState; onChange: (s: BuilderState) => void }) {
  const s = state;
  const set = (p: Partial<BuilderState>) => onChange({ ...s, ...p });
  const preview = useMemo(() => buildRoutine(toAnswers(s)), [s]);
  const blk = (key: "run" | "gym" | "study", title: string) => (
    <Section title={title} on={s[key].on} onToggle={(on) => set({ [key]: { ...s[key], on } } as Partial<BuilderState>)}>
      <Row label="Horário">
        <TimeIn value={s[key].time} onChange={(time) => set({ [key]: { ...s[key], time } } as Partial<BuilderState>)} label={`Horário de ${title}`} />
        <DurationIn value={s[key].durationMin} onChange={(durationMin) => set({ [key]: { ...s[key], durationMin } } as Partial<BuilderState>)} />
      </Row>
      <Days value={s[key].days} onChange={(days) => set({ [key]: { ...s[key], days } } as Partial<BuilderState>)} label={`Dias de ${title}`} />
    </Section>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 rounded-xl border border-line-soft p-4">
          <span className="text-[13px] text-muted">Acordo às</span>
          <TimeIn value={s.wake} onChange={(wake) => set({ wake })} label="Horário de acordar" />
        </label>
        <label className="flex flex-col gap-1.5 rounded-xl border border-line-soft p-4">
          <span className="text-[13px] text-muted">Durmo às</span>
          <TimeIn value={s.sleep} onChange={(sleep) => set({ sleep })} label="Horário de dormir" />
        </label>
      </div>
      <Section title="Trabalho" on={s.work.on} onToggle={(on) => set({ work: { ...s.work, on } })}>
        <Row label="Das … às …">
          <TimeIn value={s.work.start} onChange={(start) => set({ work: { ...s.work, start } })} label="Início do trabalho" />
          <span className="text-faint">–</span>
          <TimeIn value={s.work.end} onChange={(end) => set({ work: { ...s.work, end } })} label="Fim do trabalho" />
        </Row>
        <Days value={s.work.days} onChange={(days) => set({ work: { ...s.work, days } })} label="Dias de trabalho" />
      </Section>
      {blk("run", "Corrida")}
      {blk("gym", "Academia")}
      {blk("study", "Estudos")}
      <div className="rounded-xl border border-line-soft p-4">
        <Switch checked={s.meals} onChange={(meals) => set({ meals })} label="Horários de refeição" description="Café, almoço, lanche e jantar encaixados no seu dia." />
      </div>
      <div className="rounded-xl border border-line-soft p-4">
        <Row label="Meta de água por dia">
          <div className="flex gap-1">
            {[2000, 2500, 3000, 3500].map((ml) => (
              <button
                key={ml}
                type="button"
                aria-pressed={s.water === ml}
                onClick={() => set({ water: ml })}
                className={cn("rounded-full px-3 py-1.5 text-[13px] font-medium", s.water === ml ? "bg-accent text-on-accent" : "bg-surface-2 text-muted")}
              >
                {(ml / 1000).toLocaleString("pt-BR")} L
              </button>
            ))}
          </div>
        </Row>
      </div>

      <div className="mt-2">
        <p className="mb-2 text-[13px] font-medium text-ink">Prévia do seu dia</p>
        <ol className="flex flex-col divide-y divide-line-soft rounded-xl border border-line-soft">
          {preview.activities.map((a) => (
            <li key={a.title} className="flex items-center gap-3 px-4 py-2.5 text-[14px]">
              <span className="num w-12 text-muted">{a.time}</span>
              <span className="size-2 rounded-full" style={{ background: CATEGORIES[a.category].tone }} aria-hidden />
              <span className="flex-1 text-ink">{a.title}</span>
              {a.durationMin ? <span className="text-[12px] text-faint">{formatDuration(a.durationMin)}</span> : null}
            </li>
          ))}
        </ol>
        {preview.meals.length > 0 && (
          <p className="mt-2 text-[12px] text-faint">Refeições: {preview.meals.map((m) => `${m.name.split(" ")[0]} ${m.time}`).join(" · ")}</p>
        )}
      </div>
    </div>
  );
}

/** Diálogo "Montar minha rotina em 1 minuto": usado no Dashboard e na Agenda. */
export function RoutineBuilderDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, update } = useForge();
  const toast = useToast();
  const [state, setState] = useState(() => initialBuilder(data.profile?.wakeTime, data.profile?.sleepTime));
  useEffect(() => {
    if (open) setState(initialBuilder(data.profile?.wakeTime, data.profile?.sleepTime));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title="Montar minha rotina"
      description="Liga o que faz parte do seu dia e ajusta os horários. Dá para mudar tudo depois na Agenda."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            icon={<Wand2 size={15} />}
            onClick={() => {
              const answers = toAnswers(state);
              const { created } = applyRoutine(data, answers);
              update((d) => applyRoutine(d, answers).data);
              toast({ message: created ? `Rotina pronta: ${created} atividades criadas. 🔥` : "Sua rotina já tinha essas atividades. Horários do perfil atualizados." });
              onClose();
            }}
          >
            Criar minha rotina
          </Button>
        </>
      }
    >
      <RoutineBuilderForm state={state} onChange={setState} />
    </Dialog>
  );
}
