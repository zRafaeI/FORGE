"use client";

import { RoutineBuilderDialog } from "./routine-builder";
import { useMemo, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, Moon, Pencil, Plus, RotateCcw, Trash2, Wand2 } from "lucide-react";
import type { CategoryId } from "@/lib/domain/types";
import { CATEGORY_IDS } from "@/lib/domain/types";
import { CATEGORIES, PRIORITY_LABEL, PRIORITY_WEIGHT } from "@/lib/domain/categories";
import { useForge } from "@/lib/store/forge-store";
import { useToday } from "@/lib/store/use-clock";
import { addDays, formatDuration, formatLongDate, formatShortDate, fromDateKey, lastNDays, timeToMinutes } from "@/lib/logic/dates";
import { weekStart } from "@/lib/logic/training";
import type { DayItem } from "@/lib/logic/stats";
import { CheckButton } from "@/components/ui/check";
import { Menu } from "@/components/ui/menu";
import type { ItemRowHandlers } from "@/features/shared/item-row";
import { describeRecurrence } from "@/lib/logic/recurrence";
import { indexCheckIns, itemsForDay, progressOf } from "@/lib/logic/stats";
import { PageHeader } from "@/components/layout/page-header";
import { Button, IconButton } from "@/components/ui/button";
import { Segmented, Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/feedback";
import { Bar, pct } from "@/components/ui/progress";
import { cn } from "@/components/ui/cn";
import { ItemRow } from "@/features/shared/item-row";
import { useItemActions } from "@/features/shared/use-item-actions";

type Tab = "dia" | "todas" | "historico";
type Filter = "todas" | "pendentes" | "concluidas";

export function RoutinePage() {
  const today = useToday();
  if (!today) return null;
  return <RoutineContent today={today} />;
}

function RoutineContent({ today }: { today: string }) {
  const { data } = useForge();
  const actions = useItemActions(today);
  const [tab, setTab] = useState<Tab>("dia");
  const [builder, setBuilder] = useState(false);

  return (
    <>
      <PageHeader
        title="Minha rotina"
        actions={
          <>
            <Button variant="primary" icon={<Plus size={16} />} onClick={actions.newActivity}>
              Nova atividade
            </Button>
            <Button icon={<Wand2 size={16} />} onClick={() => setBuilder(true)}>
              Montar rotina
            </Button>
          </>
        }
      />
      <nav aria-label="Visualização" className="-mt-2 mb-8 inline-flex rounded-full border border-line-soft bg-surface p-1">
        {(
          [
            ["dia", "Dia"],
            ["todas", `Todas (${data.activities.length})`],
            ["historico", "Histórico"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={tab === v}
            onClick={() => setTab(v)}
            className={cn("rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors", tab === v ? "bg-surface-3 text-ink" : "text-muted hover:text-ink")}
          >
            {l}
          </button>
        ))}
      </nav>
      {tab === "dia" && <DayView today={today} actions={actions} />}
      {tab === "todas" && <AllView actions={actions} />}
      {tab === "historico" && <HistoryView today={today} />}
      <RoutineBuilderDialog open={builder} onClose={() => setBuilder(false)} />
      {actions.dialogs}
    </>
  );
}

type Actions = ReturnType<typeof useItemActions>;

const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const PERIODS = [
  { id: "manha", label: "Manhã", test: (m: number) => m < 12 * 60 },
  { id: "tarde", label: "Tarde", test: (m: number) => m >= 12 * 60 && m < 18 * 60 },
  { id: "noite", label: "Noite", test: (m: number) => m >= 18 * 60 },
] as const;

function DayView({ today, actions }: { today: string; actions: Actions }) {
  const { data } = useForge();
  const [date, setDate] = useState(today);
  const index = useMemo(() => indexCheckIns(data.checkIns), [data.checkIns]);
  const all = useMemo(() => itemsForDay(data, date, index).filter((i) => i.kind === "activity"), [data, date, index]);
  const p = progressOf(all);
  const isToday = date === today;
  const isFuture = date > today;
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const ws = weekStart(date);
  const week = Array.from({ length: 7 }, (_, k) => addDays(ws, k));
  const next = isToday ? all.find((i) => !i.status && i.time && timeToMinutes(i.time) >= nowMin) : undefined;
  const untimed = all.filter((i) => !i.time);
  // A linha "agora" fica antes do primeiro compromisso que ainda vai acontecer hoje.
  const afterNow = isToday ? all.find((i) => i.time && timeToMinutes(i.time) >= nowMin) : undefined;
  const groups = PERIODS.map((g) => ({ ...g, items: all.filter((i) => i.time && g.test(timeToMinutes(i.time))) })).filter((g) => g.items.length);

  const R = 22;
  const C = 2 * Math.PI * R;

  return (
    <section aria-label="Atividades do dia" className="max-w-3xl">
      {/* Semana: toque no dia */}
      <div className="mb-8 flex items-center gap-1">
        <IconButton label="Semana anterior" onClick={() => setDate((d) => addDays(d, -7))}>
          <ChevronLeft size={18} />
        </IconButton>
        <ol className="grid flex-1 grid-cols-7 gap-1.5">
          {week.map((d) => {
            const on = d === date;
            const isT = d === today;
            return (
              <li key={d}>
                <button
                  type="button"
                  onClick={() => setDate(d)}
                  aria-pressed={on}
                  aria-label={formatLongDate(d)}
                  className={cn(
                    "flex w-full flex-col items-center gap-1 rounded-xl py-2.5 transition-colors",
                    on ? "bg-accent text-on-accent" : "text-muted hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  <span className="text-[11px] uppercase tracking-wide">{WD[fromDateKey(d).getDay()]}</span>
                  <span className="num text-base font-semibold">{Number(d.slice(8))}</span>
                  <span className={cn("size-1 rounded-full", isT ? (on ? "bg-on-accent" : "bg-accent") : "bg-transparent")} aria-hidden />
                </button>
              </li>
            );
          })}
        </ol>
        <IconButton label="Próxima semana" onClick={() => setDate((d) => addDays(d, 7))}>
          <ChevronRight size={18} />
        </IconButton>
      </div>

      {/* Resumo do dia */}
      <div className="surface mb-10 flex items-center gap-5 rounded-xl p-5">
        <svg viewBox="0 0 52 52" className="size-14 shrink-0 -rotate-90" aria-hidden>
          <circle cx="26" cy="26" r={R} fill="none" stroke="var(--color-surface-3)" strokeWidth="5" />
          <circle cx="26" cy="26" r={R} fill="none" stroke="var(--color-accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - (p.ratio ?? 0))} />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="type-title text-lg">{isToday ? "Hoje" : formatLongDate(date)}</p>
          <p className="num text-[13px] text-muted">
            {all.length ? `${p.done} de ${p.counted} concluídas` : "Nada programado"}
            {next && (
              <>
                {" · "}Próximo: <span className="text-ink">{next.title}</span> às {next.time}
              </>
            )}
          </p>
        </div>
        {!isToday && (
          <Button size="sm" variant="ghost" onClick={() => setDate(today)}>
            Hoje
          </Button>
        )}
      </div>

      {all.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus size={18} />}
          title="Dia livre"
          description={isFuture ? "Nada programado para este dia. Atividades recorrentes e pontuais aparecem aqui." : "Não havia atividades programadas para este dia."}
          action={
            <Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={actions.newActivity}>
              Criar atividade
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map((g) => (
            <div key={g.id}>
              <h3 className="mb-2 text-[13px] font-medium text-faint">{g.label}</h3>
              <ol className="relative">
                {g.items.map((i) => {
                  const m = timeToMinutes(i.time!);
                  return (
                    <TimelineItem
                      key={i.id}
                      item={i}
                      nowBefore={afterNow?.id === i.id}
                      late={isToday && !i.status && m < nowMin}
                      isNext={next?.id === i.id}
                      onToggle={() => actions.toggle(i, date)}
                      onRest={() => actions.toggleRest(i, date)}
                      onEdit={() => actions.edit(i.kind, i.id)}
                      onDelete={() => actions.askDelete(i.kind, i.id, i.title)}
                    />
                  );
                })}
              </ol>
            </div>
          ))}
          {untimed.length > 0 && (
            <div>
              <h3 className="mb-2 text-[13px] font-medium text-faint">Sem horário</h3>
              <ol>
                {untimed.map((i) => (
                  <TimelineItem
                    key={i.id}
                    item={i}
                    onToggle={() => actions.toggle(i, date)}
                    onRest={() => actions.toggleRest(i, date)}
                    onEdit={() => actions.edit(i.kind, i.id)}
                    onDelete={() => actions.askDelete(i.kind, i.id, i.title)}
                  />
                ))}
              </ol>
            </div>
          )}
          {isFuture && <p className="text-xs text-faint">Dias futuros mostram o que está planejado. Você registra quando chegar o dia.</p>}
        </div>
      )}
    </section>
  );
}

/** Linha da linha do tempo: horário à esquerda, trilho com a cor da área, cartão e o check. */
export function TimelineItem({
  item,
  nowBefore,
  late,
  isNext,
  ...h
}: { item: DayItem; nowBefore?: boolean; late?: boolean; isNext?: boolean } & ItemRowHandlers) {
  const done = item.status === "done";
  const rest = item.status === "rest";
  const cat = CATEGORIES[item.category];
  return (
    <li className="relative grid grid-cols-[3.25rem_1rem_minmax(0,1fr)] gap-x-3">
      {nowBefore && (
        <div className="col-span-3 mb-2 flex items-center gap-2 text-[11px] font-semibold text-accent" aria-label="Agora">
          <span className="w-[3.25rem] text-right">agora</span>
          <span className="size-2 rounded-full bg-accent shadow-[0_0_10px_var(--color-accent)]" />
          <span className="h-px flex-1 bg-accent/60" />
        </div>
      )}
      <span className={cn("num pt-4 text-right text-sm", late ? "text-warn" : done || rest ? "text-faint" : "text-muted")}>{item.time ?? "—"}</span>
      <span className="relative flex justify-center" aria-hidden>
        <span className="absolute inset-y-0 w-px bg-line-soft" />
        <span className="relative mt-5 size-2.5 rounded-full ring-4 ring-bg" style={{ background: done || rest ? "var(--color-faint)" : cat.tone }} />
      </span>
      <div
        className={cn(
          "group mb-2.5 flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
          isNext ? "border-accent/50 bg-accent/5" : "border-line-soft bg-surface",
          (done || rest) && "opacity-60",
        )}
      >
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-[15px]", done && "line-through decoration-faint")}>{item.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-faint">
            <span>{cat.label}</span>
            {item.durationMin ? <span>{formatDuration(item.durationMin)}</span> : null}
            {item.priority === "alta" && !done && <span className="text-accent">Prioridade alta</span>}
            {isNext && <span className="font-medium text-accent">Próximo</span>}
            {rest && <span>Em descanso hoje</span>}
          </p>
        </div>
        <Menu
          label={`Ações de ${item.title}`}
          items={[
            rest
              ? { label: "Retomar hoje", icon: <RotateCcw size={14} />, onSelect: h.onRest }
              : { label: "Descansar hoje", icon: <Moon size={14} />, onSelect: h.onRest },
            { label: "Editar", icon: <Pencil size={14} />, onSelect: h.onEdit },
            { label: "Excluir", icon: <Trash2 size={14} />, onSelect: h.onDelete, danger: true },
          ]}
        />
        <CheckButton status={item.status} onToggle={h.onToggle} label={item.title} />
      </div>
    </li>
  );
}

function AllView({ actions }: { actions: Actions }) {
  const { data } = useForge();
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [sort, setSort] = useState<"horario" | "prioridade" | "nome">("horario");

  const list = data.activities
    .filter((a) => category === "all" || a.category === category)
    .sort((a, b) => {
      if (sort === "prioridade") return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (sort === "nome") return a.title.localeCompare(b.title, "pt-BR");
      return (a.time ? timeToMinutes(a.time) : 1e4) - (b.time ? timeToMinutes(b.time) : 1e4);
    });

  if (!data.activities.length)
    return (
      <EmptyState
        icon={<CalendarPlus size={18} />}
        title="Nenhuma atividade criada"
        description="Crie compromissos recorrentes (treino às segundas, estudo nos dias úteis) ou pontuais (consulta na quinta)."
        action={
          <Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={actions.newActivity}>
            Criar atividade
          </Button>
        }
      />
    );

  return (
    <section aria-label="Todas as atividades">
      <div className="mb-5 grid max-w-md grid-cols-2 gap-3">
        <Select aria-label="Filtrar por categoria" value={category} onChange={(e) => setCategory(e.target.value as CategoryId | "all")}>
          <option value="all">Todas as categorias</option>
          {CATEGORY_IDS.map((c) => (
            <option key={c} value={c}>
              {CATEGORIES[c].label}
            </option>
          ))}
        </Select>
        <Select aria-label="Ordenar" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="horario">Ordenar por horário</option>
          <option value="prioridade">Ordenar por prioridade</option>
          <option value="nome">Ordenar por nome</option>
        </Select>
      </div>
      {list.length === 0 ? (
        <p className="py-6 text-sm text-muted">Nenhuma atividade nesta categoria.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line-soft">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs text-faint">
              <tr>
                <th className="px-4 py-3 font-medium">Atividade</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Repetição</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Prioridade</th>
                <th className="px-4 py-3 text-right font-medium">Horário</th>
                <th className="w-20 px-2 py-3">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id} className="border-t border-line-soft bg-bg/40">
                  <td className="px-4 py-3">
                    <p className="font-medium">{a.title}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-faint">
                      <span className="size-1.5 rounded-full" style={{ background: CATEGORIES[a.category].tone }} />
                      {CATEGORIES[a.category].label}
                      <span className="sm:hidden">, {describeRecurrence(a.recurrence).toLowerCase()}</span>
                    </p>
                  </td>
                  <td className="hidden px-4 py-3 text-muted sm:table-cell">{describeRecurrence(a.recurrence)}</td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    <span className={cn("text-xs", a.priority === "alta" ? "text-accent" : "text-muted")}>
                      {PRIORITY_LABEL[a.priority]}
                    </span>
                  </td>
                  <td className="num px-4 py-3 text-right text-muted">{a.time ?? "—"}</td>
                  <td className="px-2 py-3">
                    <div className="flex justify-end">
                      <IconButton label={`Editar ${a.title}`} onClick={() => actions.edit("activity", a.id)}>
                        <Pencil size={15} />
                      </IconButton>
                      <IconButton
                        label={`Excluir ${a.title}`}
                        onClick={() => actions.askDelete("activity", a.id, a.title)}
                        className="hover:text-warn"
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function HistoryView({ today }: { today: string }) {
  const { data } = useForge();
  const index = useMemo(() => indexCheckIns(data.checkIns), [data.checkIns]);
  const days = lastNDays(addDays(today, -1), 14).reverse();
  const rows = days.map((date) => {
    const items = itemsForDay(data, date, index).filter((i) => i.kind === "activity");
    return { date, items, p: progressOf(items) };
  });
  const any = rows.some((r) => r.items.length);

  if (!any)
    return (
      <EmptyState
        title="O histórico se forma com o tempo"
        description="Aqui você verá, dia a dia, o que estava previsto e o que foi cumprido nas últimas duas semanas."
      />
    );

  return (
    <section aria-label="Histórico das últimas duas semanas">
      <ol className="flex flex-col">
        {rows.map(({ date, items, p }) => (
          <li key={date} className="grid gap-2 border-b border-line-soft py-4 sm:grid-cols-[180px_1fr_auto] sm:items-start sm:gap-6">
            <div>
              <p className="text-sm">{formatShortDate(date)}</p>
              <p className="text-xs text-faint">{formatLongDate(date).split(",")[0]}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {items.length ? (
                items.map((i) => (
                  <span
                    key={i.id}
                    className={cn(
                      "rounded-sm border px-2 py-0.5 text-xs",
                      i.status === "done"
                        ? "border-accent-deep/70 bg-accent-deep/20 text-ink"
                        : i.status === "rest"
                          ? "border-line text-muted"
                          : "border-line-soft text-faint",
                    )}
                  >
                    {i.title}
                    {i.status === "rest" && " (descanso)"}
                  </span>
                ))
              ) : (
                <span className="text-xs text-faint">Sem atividades previstas</span>
              )}
            </div>
            <span className="num text-sm text-muted sm:text-right">{items.length ? pct(p.ratio) : ""}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
