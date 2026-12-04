"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Info, Plus, Search, X } from "lucide-react";
import type { PlanExercise, WorkoutPlan } from "@/lib/domain/types";
import { fieldErrors, planInputSchema } from "@/lib/domain/schemas";
import { addPlan, newId, updatePlan } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import {
  EXERCISES,
  GROUP_LABEL,
  GROUPS,
  findExercise,
  searchExercises,
  type CatalogExercise,
  type MuscleGroup,
} from "@/lib/training/exercises";
import { Dialog } from "@/components/ui/dialog";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/components/ui/cn";
import { decimalToInput, parseDecimal } from "@/components/ui/number";
import { ExerciseInfo } from "./exercise-media";

interface Row {
  id: string;
  exerciseId?: string;
  name: string;
  sets: string;
  reps: string;
  load: string;
}

const toRow = (e: PlanExercise): Row => ({
  id: e.id,
  exerciseId: e.exerciseId,
  name: e.name,
  sets: String(e.sets),
  reps: e.reps,
  load: decimalToInput(e.loadKg),
});

const fromCatalog = (c: CatalogExercise): Row => ({
  id: newId(),
  exerciseId: c.id,
  name: c.name,
  sets: c.group === "cardio" ? "1" : "3",
  reps: c.group === "cardio" ? "20min" : c.id === "prancha" ? "30s" : "10-12",
  load: "",
});

/** Sugestão de nome: Treino A, B, C… o primeiro livre. */
function nextTitle(plans: WorkoutPlan[]): string {
  const used = new Set(plans.map((p) => p.title.trim().toUpperCase()));
  for (const l of "ABCDEFGH") if (!used.has(`TREINO ${l}`)) return `Treino ${l}`;
  return "Meu treino";
}

export function PlanFormDialog({ open, onClose, plan }: { open: boolean; onClose: () => void; plan?: WorkoutPlan }) {
  const { data, update } = useForge();
  const toast = useToast();
  const plans = data.training.plans ?? [];
  const [title, setTitle] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [view, setView] = useState<"list" | "picker">("list");
  const [preview, setPreview] = useState<CatalogExercise | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (preview && window.innerWidth < 768) asideRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [preview]);

  useEffect(() => {
    if (!open) return;
    setTitle(plan?.title ?? nextTitle(plans));
    setRows(plan ? plan.exercises.map(toRow) : []);
    setView(plan ? "list" : "picker");
    setPreview(null);
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plan?.id]);

  const selectedIds = useMemo(() => new Set(rows.map((r) => r.exerciseId).filter(Boolean)), [rows]);

  function toggle(c: CatalogExercise) {
    setPreview(c);
    setRows((rs) => (rs.some((r) => r.exerciseId === c.id) ? rs.filter((r) => r.exerciseId !== c.id) : [...rs, fromCatalog(c)]));
  }
  const setRow = (id: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const move = (i: number, d: -1 | 1) =>
    setRows((rs) => {
      const j = i + d;
      if (j < 0 || j >= rs.length) return rs;
      const n = [...rs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  function save() {
    const input = {
      title,
      exercises: rows.map((r) => ({
        id: r.id,
        exerciseId: r.exerciseId,
        name: r.name,
        sets: Number(r.sets),
        reps: r.reps,
        loadKg: r.load.trim() ? parseDecimal(r.load) ?? Number.NaN : undefined,
      })),
    };
    const parsed = planInputSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setView("list");
      return;
    }
    update((d) => (plan ? updatePlan(d, plan.id, parsed.data) : addPlan(d, parsed.data)));
    toast({ message: plan ? "Treino atualizado." : `${parsed.data.title} criado. Bom treino!` });
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={plan ? "Editar treino" : "Montar treino"}
      description="Escolha os exercícios da academia e defina séries, repetições e carga."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          {view === "picker" ? (
            <Button
              variant="primary"
              icon={<Check size={16} />}
              onClick={() => {
                setView("list");
                if (window.innerWidth < 768) setPreview(null);
              }}
              disabled={rows.length === 0}
            >
              Continuar ({rows.length})
            </Button>
          ) : (
            <Button variant="primary" onClick={save}>
              Salvar treino
            </Button>
          )}
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {view === "picker" ? (
            <Picker selected={selectedIds} onToggle={toggle} onPreview={setPreview} preview={preview} />
          ) : (
            <div className="flex flex-col gap-5">
              <Field label="Nome do treino" error={errors.title} hint="Ex.: Treino A — Pernas">
                {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={40} />}
              </Field>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[13px] font-medium text-muted">Exercícios ({rows.length})</p>
                  <Button size="sm" variant="ghost" icon={<Plus size={15} />} onClick={() => setView("picker")}>
                    Adicionar
                  </Button>
                </div>
                {errors.exercises && <p className="mb-2 text-xs text-warn">{errors.exercises}</p>}
                <ol className="flex flex-col gap-2">
                  {rows.map((r, i) => {
                    const c = findExercise(r.exerciseId);
                    return (
                      <li
                        key={r.id}
                        className={cn(
                          "rounded-lg border bg-surface-2/60 p-3",
                          preview && c && preview.id === c.id ? "border-accent" : "border-line-soft",
                        )}
                      >
                        <div className="flex items-start gap-2">
                          <span className="num mt-1 w-5 shrink-0 text-xs text-faint">{i + 1}.</span>
                          <button
                            type="button"
                            className="min-w-0 flex-1 text-left"
                            onClick={() => c && setPreview(c)}
                            disabled={!c}
                            aria-label={c ? `Ver como fazer ${r.name}` : undefined}
                          >
                            <span className="block truncate text-sm font-medium">{r.name}</span>
                            {c && (
                              <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-accent">
                                <Info size={11} /> Ver como fazer
                              </span>
                            )}
                          </button>
                          <IconButton label="Subir" onClick={() => move(i, -1)} className="size-8">
                            <ArrowUp size={14} />
                          </IconButton>
                          <IconButton label="Descer" onClick={() => move(i, 1)} className="size-8">
                            <ArrowDown size={14} />
                          </IconButton>
                          <IconButton label={`Remover ${r.name}`} onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} className="size-8">
                            <X size={14} />
                          </IconButton>
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-2 pl-7">
                          <MiniField label="Séries" value={r.sets} inputMode="numeric" onChange={(v) => setRow(r.id, { sets: v.replace(/\D/g, "") })} error={errors[`exercises.${i}.sets`]} />
                          <MiniField label="Repetições" value={r.reps} onChange={(v) => setRow(r.id, { reps: v })} error={errors[`exercises.${i}.reps`]} />
                          <MiniField label="Carga (kg)" value={r.load} inputMode="decimal" placeholder="—" onChange={(v) => setRow(r.id, { load: v })} error={errors[`exercises.${i}.loadKg`]} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}
        </div>
        <aside ref={asideRef} className={cn("order-first scroll-mt-2 md:order-none md:sticky md:top-0 md:self-start", !preview && "hidden md:block")}>
          {preview ? (
            <div className="relative">
              <IconButton label="Fechar demonstração" onClick={() => setPreview(null)} className="absolute right-1 top-1 z-10 size-8 bg-black/50 text-white md:hidden">
                <X size={14} />
              </IconButton>
              <ExerciseInfo exercise={preview} />
            </div>
          ) : (
            <div className="flex h-full min-h-48 flex-col items-center justify-center rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
              Toque em um exercício para ver como se faz.
            </div>
          )}
        </aside>
      </div>
    </Dialog>
  );
}

function MiniField({
  label,
  value,
  onChange,
  error,
  inputMode,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  inputMode?: "numeric" | "decimal";
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-muted">{label}</span>
      <Input
        value={value}
        inputMode={inputMode}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className="h-9 px-2.5 text-sm"
      />
      {error && <span className="text-[11px] text-warn">{error}</span>}
    </label>
  );
}

function Picker({
  selected,
  onToggle,
  onPreview,
  preview,
}: {
  selected: Set<string | undefined>;
  onToggle: (c: CatalogExercise) => void;
  onPreview: (c: CatalogExercise) => void;
  preview: CatalogExercise | null;
}) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<MuscleGroup | undefined>(undefined);
  const list = useMemo(() => searchExercises(q, group), [q, group]);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar entre ${EXERCISES.length} exercícios`} aria-label="Buscar exercício" className="pl-9" />
      </div>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Grupo muscular">
        {[undefined, ...GROUPS].map((g) => (
          <button
            key={g ?? "todos"}
            type="button"
            onClick={() => setGroup(g)}
            aria-pressed={group === g}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              group === g ? "border-accent bg-accent text-on-accent" : "border-line bg-surface-2 text-muted hover:text-ink",
            )}
          >
            {g ? GROUP_LABEL[g] : "Todos"}
          </button>
        ))}
      </div>
      <ul className="flex flex-col divide-y divide-line-soft rounded-lg border border-line-soft">
        {list.map((c) => {
          const on = selected.has(c.id);
          return (
            <li key={c.id} className={cn("flex items-center gap-3 px-3 py-2.5", preview?.id === c.id && "bg-surface-2")}>
              <button type="button" onClick={() => onPreview(c)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Ver como fazer ${c.name}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/exercicios/${c.img}-0.webp`} alt="" loading="lazy" className="size-11 shrink-0 rounded-md bg-white object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {c.name}
                    {c.anim && <span className="ml-1.5 rounded bg-accent/15 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-accent">3D</span>}
                  </span>
                  <span className="block truncate text-xs text-muted">{c.muscles}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onToggle(c)}
                aria-pressed={on}
                aria-label={on ? `Remover ${c.name} do treino` : `Adicionar ${c.name} ao treino`}
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors",
                  on ? "border-accent bg-accent text-on-accent" : "border-line text-muted hover:border-accent hover:text-accent",
                )}
              >
                {on ? <Check size={16} /> : <Plus size={16} />}
              </button>
            </li>
          );
        })}
        {list.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Nenhum exercício encontrado.</li>}
      </ul>
    </div>
  );
}
