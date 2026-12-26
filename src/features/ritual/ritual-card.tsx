"use client";

import { usePalavraDialog } from "@/features/palavra/use-palavra";
import { PalavraAnswerBox } from "@/features/palavra/palavra-answer";
import type { PalavraAnswer } from "@/lib/logic/palavra";

import { useEffect, useMemo, useState } from "react";
import { Flame, Pencil, Plus, Sunrise, X } from "lucide-react";
import type { DayMood, Mission } from "@/lib/domain/types";
import { DAY_MOODS } from "@/lib/domain/types";
import type { DayItem } from "@/lib/logic/stats";
import { addDays } from "@/lib/logic/dates";
import { closeDay, reopenDay, setMissions, toggleMission } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { Button } from "@/components/ui/button";
import { CheckButton } from "@/components/ui/check";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/feedback";
import { Input, Textarea } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";

export const MOOD_EMOJI: Record<DayMood, string> = { 1: "😫", 2: "😕", 3: "😐", 4: "🙂", 5: "🔥" };
const MOOD_LABEL: Record<DayMood, string> = { 1: "Péssimo", 2: "Ruim", 3: "Ok", 4: "Bom", 5: "Excelente" };

/** Missão já resolvida com o estado do compromisso da agenda (quando ligada a um). */
interface MissionView extends Mission {
  status?: DayItem["status"];
  item?: DayItem;
}

/**
 * Ritual do dia no topo do Dashboard: de manhã, a missão (até 3 coisas que fazem o
 * dia valer); à noite, fechar o dia com uma nota e uma frase para amanhã.
 */
export function RitualCard({ today, items, nowMin, onToggleItem }: { today: string; items: DayItem[]; nowMin: number; onToggleItem: (i: DayItem) => void }) {
  const palavra = usePalavraDialog(today);
  const { data, update } = useForge();
  const toast = useToast();
  const ritual = data.rituals?.[today];
  const yesterday = data.rituals?.[addDays(today, -1)];
  const [missionOpen, setMissionOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  const missions: MissionView[] = useMemo(
    () =>
      (ritual?.missions ?? []).map((m) => {
        if (!m.activityId) return { ...m, status: m.done ? "done" : undefined };
        const item = items.find((i) => i.kind === "activity" && i.id === m.activityId);
        return { ...m, title: item?.title ?? m.title, status: item?.status, item };
      }),
    [ritual, items],
  );
  const done = missions.filter((m) => m.status === "done" || m.status === "rest").length;
  const evening = nowMin >= 18 * 60;

  function toggle(m: MissionView) {
    if (m.item) onToggleItem(m.item);
    else update((d) => toggleMission(d, today, m.id));
  }

  let body;
  if (ritual?.closedAt) {
    body = (
      <div className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-2xl" aria-hidden>
          {MOOD_EMOJI[ritual.mood ?? 4]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="type-title text-[15px]">Dia fechado 🔥</p>
          <p className="truncate text-[13px] text-muted">
            {missions.length ? `${done} de ${missions.length} da missão` : "Bom descanso"}
            {ritual.tomorrow && <> · Amanhã: {ritual.tomorrow}</>}
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => update((d) => reopenDay(d, today))}>
          Editar
        </Button>
      </div>
    );
  } else if (!missions.length) {
    body = (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent" aria-hidden>
          {evening ? <Flame size={22} /> : <Sunrise size={22} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="type-title text-[15px]">{evening ? "Como foi seu dia?" : "Missão do dia"}</p>
          <p className="text-[13px] leading-relaxed text-muted">
            {yesterday?.tomorrow ? (
              <>
                Ontem você disse: <span className="text-ink">“{yesterday.tomorrow}”</span>
              </>
            ) : evening ? (
              "Feche o dia em 30 segundos: uma nota e uma frase para amanhã."
            ) : (
              "Quais são as 3 coisas que fazem o dia de hoje valer?"
            )}
          </p>
        </div>
        <div className="flex gap-2">
          {evening && (
            <Button variant="primary" icon={<Flame size={15} />} onClick={() => setCloseOpen(true)}>
              Fechar o dia
            </Button>
          )}
          <Button variant={evening ? "secondary" : "primary"} icon={<Plus size={15} />} onClick={() => setMissionOpen(true)}>
            Definir missão
          </Button>
        </div>
      </div>
    );
  } else {
    body = (
      <>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="type-title text-[15px]">
            Missão do dia <span className="num ml-1 text-[13px] font-normal text-muted">{done}/{missions.length}</span>
          </p>
          <button type="button" onClick={() => setMissionOpen(true)} className="flex items-center gap-1 text-[13px] text-muted hover:text-ink">
            <Pencil size={13} /> Editar
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {missions.map((m, k) => (
            <li
              key={m.id}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-3.5 py-3 transition-colors",
                m.status ? "border-line-soft bg-bg/40" : "border-line bg-surface-2",
              )}
            >
              <span className="num w-4 text-center text-sm font-semibold text-accent" aria-hidden>
                {k + 1}
              </span>
              <span className={cn("min-w-0 flex-1 text-[15px]", m.status === "done" && "text-muted line-through decoration-faint")}>{m.title}</span>
              <CheckButton status={m.status} onToggle={() => toggle(m)} label={m.title} />
            </li>
          ))}
        </ul>
        <Button
          variant={evening || done === missions.length ? "primary" : "secondary"}
          icon={<Flame size={15} />}
          className="mt-4 w-full sm:w-auto"
          onClick={() => setCloseOpen(true)}
        >
          Fechar o dia
        </Button>
      </>
    );
  }

  return (
    <section aria-label="Ritual do dia" className={cn("surface relative overflow-hidden rounded-xl p-5", !ritual?.closedAt && "border-accent/30")}>
      <div className="pointer-events-none absolute -top-20 -right-16 size-48 rounded-full bg-accent/10 blur-3xl" aria-hidden />
      <div className="relative">{body}</div>
      <MissionDialog
        open={missionOpen}
        onClose={() => setMissionOpen(false)}
        current={ritual?.missions ?? []}
        items={items.filter((i) => i.kind === "activity")}
        onSave={(list) => {
          update((d) => setMissions(d, today, list));
          toast({ message: list.length ? "Missão definida. Bora! 💪" : "Missão limpa." });
        }}
      />
      <CloseDayDialog
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        missions={missions}
        onToggle={toggle}
        initial={{ mood: ritual?.mood, tomorrow: ritual?.tomorrow }}
        palavra={palavra}
        onSave={(input) => {
          const first = !ritual?.closedAt;
          update((d) => closeDay(d, today, input));
          toast({ message: first ? "Dia fechado. Amanhã tem mais 🔥" : "Fechamento atualizado." });
        }}
      />
    </section>
  );
}

/* ---------- Definir missão ---------- */

function MissionDialog({
  open,
  onClose,
  current,
  items,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  current: Mission[];
  items: DayItem[];
  onSave: (list: Omit<Mission, "id">[]) => void;
}) {
  const [list, setList] = useState<Omit<Mission, "id">[]>([]);
  const [text, setText] = useState("");
  useEffect(() => {
    if (open) {
      setList(current.map(({ title, activityId, done }) => (activityId ? { title, activityId } : { title, done })));
      setText("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const full = list.length >= 3;
  const has = (id: string) => list.some((m) => m.activityId === id);
  function addText() {
    const t = text.trim();
    if (!t || full) return;
    setList((l) => [...l, { title: t.slice(0, 80) }]);
    setText("");
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Missão do dia"
      description="Escolha até 3 coisas. Se fizer só elas, o dia já valeu."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onSave(list);
              onClose();
            }}
          >
            Salvar missão
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <ol className="flex flex-col gap-2" aria-label="Sua missão">
          {[0, 1, 2].map((k) => {
            const m = list[k];
            return (
              <li
                key={k}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-lg border px-3.5 py-2.5 text-[15px]",
                  m ? "border-accent/40 bg-accent/5" : "border-dashed border-line-soft text-faint",
                )}
              >
                <span className="num w-4 text-center text-sm font-semibold text-accent">{k + 1}</span>
                <span className="min-w-0 flex-1 truncate">{m ? m.title : "Livre"}</span>
                {m && (
                  <button type="button" aria-label={`Tirar ${m.title}`} onClick={() => setList((l) => l.filter((_, i) => i !== k))} className="text-faint hover:text-ink">
                    <X size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        {items.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] text-muted">Da sua agenda de hoje</p>
            <div className="flex flex-wrap gap-2">
              {items.map((i) => {
                const on = has(i.id);
                return (
                  <button
                    key={i.id}
                    type="button"
                    aria-pressed={on}
                    disabled={!on && full}
                    onClick={() => setList((l) => (on ? l.filter((m) => m.activityId !== i.id) : [...l, { title: i.title, activityId: i.id }]))}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[13px] transition-colors disabled:opacity-40",
                      on ? "bg-accent font-semibold text-on-accent" : "border border-line text-muted hover:text-ink",
                    )}
                  >
                    {i.time && <span className="num mr-1.5 opacity-70">{i.time}</span>}
                    {i.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="mission-text" className="mb-2 block text-[13px] text-muted">
            Ou escreva
          </label>
          <div className="flex gap-2">
            <Input
              id="mission-text"
              value={text}
              maxLength={80}
              disabled={full}
              placeholder={full ? "Missão completa" : "Ex.: Ligar para minha mãe"}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addText();
                }
              }}
            />
            <Button onClick={addText} disabled={full || !text.trim()} icon={<Plus size={15} />}>
              Pôr
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

/* ---------- Fechar o dia ---------- */

export interface PalavraDialogProps {
  today?: { day: number; promise?: string; answer: PalavraAnswer; onAnswer: (a: PalavraAnswer) => void };
  tomorrow?: { day: number; phase: string; hint: string };
}

export function CloseDayDialog({
  open,
  onClose,
  missions,
  onToggle,
  initial,
  onSave,
  defaultTime,
  remindersOn,
  onEnableReminders,
  palavra,
}: {
  open: boolean;
  onClose: () => void;
  missions: MissionView[];
  onToggle: (m: MissionView) => void;
  initial: { mood?: DayMood; tomorrow?: string; promiseTime?: string };
  onSave: (input: { mood: DayMood; tomorrow?: string; promiseTime?: string }) => void;
  /** Horário sugerido para a promessa (a hora em que a pessoa acorda). */
  defaultTime?: string;
  /** O lembrete diário está ligado? Sem ele, a promessa não chega no celular. */
  remindersOn?: boolean;
  /** Liga as notificações num toque (pede a permissão do aparelho). */
  onEnableReminders?: () => Promise<boolean>;
  /** Palavra de Ferro: a resposta de hoje e a dica para a palavra de amanhã. */
  palavra?: PalavraDialogProps;
}) {
  const [mood, setMood] = useState<DayMood | undefined>();
  const [tomorrow, setTomorrow] = useState("");
  const [remind, setRemind] = useState(false);
  const [time, setTime] = useState("05:00");
  useEffect(() => {
    if (open) {
      setMood(initial.mood);
      setTomorrow(initial.tomorrow ?? "");
      setRemind(!!initial.promiseTime);
      setTime(initial.promiseTime ?? defaultTime ?? "06:00");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Fechar o dia"
      description="Trinta segundos. Sem culpa: dia ruim também se fecha."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Agora não
          </Button>
          <Button
            variant="primary"
            icon={<Flame size={15} />}
            disabled={!mood}
            onClick={() => {
              if (!mood) return;
              onSave({ mood, tomorrow, promiseTime: remind && tomorrow.trim() ? time : undefined });
              onClose();
            }}
          >
            Fechar o dia
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {palavra?.today && (
          <PalavraAnswerBox compact day={palavra.today.day} promise={palavra.today.promise} answer={palavra.today.answer} onAnswer={palavra.today.onAnswer} />
        )}
        {missions.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] text-muted">Sua missão</p>
            <ul className="flex flex-col gap-2">
              {missions.map((m) => (
                <li key={m.id} className="flex items-center gap-3 rounded-lg border border-line-soft px-3.5 py-2.5">
                  <span className={cn("min-w-0 flex-1 text-[15px]", m.status === "done" && "text-muted line-through decoration-faint")}>{m.title}</span>
                  <CheckButton status={m.status} onToggle={() => onToggle(m)} label={m.title} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <fieldset>
          <legend className="mb-3 text-[13px] text-muted">Como foi o dia?</legend>
          <div className="grid grid-cols-5 gap-2">
            {DAY_MOODS.map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={mood === v}
                aria-label={MOOD_LABEL[v]}
                onClick={() => setMood(v)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl border py-3 transition-all",
                  mood === v ? "scale-105 border-accent bg-accent/10" : "border-line-soft hover:border-line",
                )}
              >
                <span className="text-2xl" aria-hidden>
                  {MOOD_EMOJI[v]}
                </span>
                <span className="text-[11px] text-muted">{MOOD_LABEL[v]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          {palavra?.tomorrow ? (
            <div className="mb-2">
              <label htmlFor="tomorrow" className="flex items-center gap-1.5 text-[13.5px] font-medium text-ink">
                <Flame size={14} className="text-accent" aria-hidden />
                Sua palavra para amanhã · dia {palavra.tomorrow.day}
              </label>
              <p className="mt-0.5 text-[12px] text-muted">
                Fase {palavra.tomorrow.phase}: {palavra.tomorrow.hint}
              </p>
            </div>
          ) : (
            <label htmlFor="tomorrow" className="mb-2 block text-[13px] text-muted">
              Amanhã eu vou… <span className="text-faint">(opcional)</span>
            </label>
          )}
          <Textarea id="tomorrow" value={tomorrow} maxLength={140} placeholder="Ex.: correr 5 km antes do trabalho" onChange={(e) => setTomorrow(e.target.value)} />
          {tomorrow.trim() && (
            <div className="mt-3 rounded-xl border border-line-soft p-3.5">
              <label className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-[14px] text-ink">⏰ Promessa da manhã</span>
                  <span className="block text-[12px] text-muted">O celular toca com essas suas palavras.</span>
                </span>
                <input
                  type="checkbox"
                  checked={remind}
                  onChange={(e) => setRemind(e.target.checked)}
                  className="size-5 accent-[var(--color-accent)]"
                  aria-label="Me lembrar amanhã"
                />
              </label>
              {remind && (
                <div className="mt-3 flex items-center gap-3">
                  <span className="text-[13px] text-muted">Amanhã às</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="num rounded-md border border-line-soft bg-bg/50 px-3 py-2 text-[15px] text-ink"
                    aria-label="Horário da promessa"
                  />
                </div>
              )}
              {remind && !remindersOn && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warn/10 px-3 py-2">
                  <p className="text-[12px] text-warn">As notificações estão desligadas neste aparelho.</p>
                  {onEnableReminders && (
                    <Button size="sm" onClick={() => void onEnableReminders()}>
                      Ligar agora
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
