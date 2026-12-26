"use client";

import { useState } from "react";
import { Bot, Hash, Plus, Trophy, X } from "lucide-react";
import type { Goal, GoalArea, GoalKind, GoalMetric } from "@/lib/domain/types";
import { AREAS, GOAL_IDEAS, METRICS } from "@/lib/logic/goals";
import { newId, type GoalDraft } from "@/lib/store/actions";
import { Dialog } from "@/components/ui/dialog";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";

export interface GoalSeed {
  title?: string;
  kind?: GoalKind;
  area?: GoalArea;
  metric?: GoalMetric;
  target?: number;
  unit?: string;
  steps?: string[];
}

const KINDS: { value: GoalKind; title: string; text: string; icon: typeof Trophy }[] = [
  { value: "steps", title: "Conquista", text: "Algo que você faz ou não faz. Ex.: limpar o nome, tirar a CNH. Pode dividir em etapas.", icon: Trophy },
  { value: "count", title: "Número", text: "Você vai somando até o alvo. Ex.: guardar R$ 10.000, ler 12 livros.", icon: Hash },
  { value: "auto", title: "Automática", text: "O FORGE conta sozinho pelo que você registra: corrida, treino, dias fechados.", icon: Bot },
];

/** Criar ou editar uma meta do ano. */
export function GoalDialog({
  open,
  onClose,
  year,
  goal,
  seed,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  year: number;
  goal?: Goal;
  seed?: GoalSeed;
  onSave: (draft: GoalDraft) => void;
}) {
  const [picked, setPicked] = useState<{ key: number; seed?: GoalSeed }>({ key: 0 });
  const s = picked.seed ?? seed;
  return (
    <Dialog open={open} onClose={onClose} title={goal ? "Editar meta" : "Nova meta"} description={goal ? undefined : `O que você quer conquistar em ${year}?`}>
      {open && (
        <GoalFormBody
          key={`${goal?.id ?? "new"}-${picked.key}-${seed?.title ?? ""}`}
          year={year}
          goal={goal}
          seed={s}
          onIdea={goal ? undefined : (i) => setPicked((p) => ({ key: p.key + 1, seed: i }))}
          onSave={(d) => {
            setPicked({ key: 0 });
            onSave(d);
          }}
          onCancel={() => {
            setPicked({ key: 0 });
            onClose();
          }}
        />
      )}
    </Dialog>
  );
}

function GoalFormBody({
  year,
  goal,
  seed,
  onIdea,
  onSave,
  onCancel,
}: {
  year: number;
  goal?: Goal;
  seed?: GoalSeed;
  onIdea?: (s: GoalSeed) => void;
  onSave: (d: GoalDraft) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(goal?.title ?? seed?.title ?? "");
  const [area, setArea] = useState<GoalArea | undefined>(goal?.area ?? seed?.area);
  const [kind, setKind] = useState<GoalKind>(goal?.kind ?? seed?.kind ?? "steps");
  const [metric, setMetric] = useState<GoalMetric>(goal?.metric ?? seed?.metric ?? "km");
  const [target, setTarget] = useState(String(goal?.target ?? seed?.target ?? ""));
  const [unit, setUnit] = useState(goal?.unit ?? seed?.unit ?? "");
  const [done, setDone] = useState(String(goal?.count ?? 0));
  const [steps, setSteps] = useState<{ id: string; title: string; doneOn?: string }[]>(
    goal?.steps?.length ? goal.steps : (seed?.steps ?? []).map((t) => ({ id: newId(), title: t })),
  );
  const [why, setWhy] = useState(goal?.why ?? "");
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [tried, setTried] = useState(false);

  const num = (v: string) => Number(v.replace(/\./g, "").replace(",", "."));
  const n = num(target);
  const doneN = num(done);
  const errTitle = !title.trim() ? "Escreva qual é a meta." : undefined;
  const errTarget = kind !== "steps" && !(n > 0) ? "Coloque um número maior que zero." : undefined;
  const errDone = kind === "count" && goal && !(doneN >= 0) ? "Use um número." : undefined;
  const cleanSteps = steps.filter((s) => s.title.trim());
  const errDeadline = deadline && deadline.slice(0, 4) !== String(year) ? `O prazo precisa ser em ${year}.` : undefined;

  const submit = () => {
    setTried(true);
    if (errTitle || errTarget || errDone || errDeadline) return;
    onSave({
      title: title.trim(),
      kind,
      year,
      area,
      deadline: deadline || undefined,
      metric: kind === "auto" ? metric : undefined,
      target: kind === "steps" ? undefined : n,
      count: kind === "count" ? (goal ? doneN : 0) : undefined,
      unit: kind === "count" ? unit.trim() || undefined : undefined,
      steps: kind === "steps" && cleanSteps.length ? cleanSteps.map((s) => ({ ...s, title: s.title.trim() })) : undefined,
      doneOn: kind === "steps" && !cleanSteps.length ? goal?.doneOn : undefined,
      why: why.trim() || undefined,
    });
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {onIdea && (
        <div>
          <p className="text-[13px] font-medium text-muted">Ideias para começar</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {GOAL_IDEAS.map((i) => (
              <button
                key={i.title}
                type="button"
                onClick={() => onIdea(i)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[12.5px] transition-colors",
                  title === i.title ? "border-accent bg-accent/12 text-accent" : "border-line text-muted hover:border-line-strong hover:text-ink",
                )}
              >
                {i.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <Field label="Meta" error={tried ? errTitle : undefined}>
        {(p) => <Input {...p} className="h-11 text-[15px]" value={title} maxLength={80} placeholder="Ex.: Limpar meu nome, tirar a CNH, guardar R$ 10.000" onChange={(e) => setTitle(e.target.value)} />}
      </Field>

      <div>
        <p className="text-[13px] font-medium text-muted" id="area-label">
          Área
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-labelledby="area-label">
          {(Object.keys(AREAS) as GoalArea[]).map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={area === a}
              onClick={() => setArea(area === a ? undefined : a)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-[13px] transition-colors",
                area === a ? "border-accent bg-accent/12 text-accent" : "border-line text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              {AREAS[a]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[13px] font-medium text-muted" id="kind-label">
          Como acompanhar
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="kind-label">
          {KINDS.map((k) => {
            const on = kind === k.value;
            const I = k.icon;
            return (
              <button
                key={k.value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setKind(k.value)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-md border p-3 text-left transition-colors",
                  on ? "border-accent bg-accent/10" : "border-line hover:border-line-strong",
                )}
              >
                <span className={cn("flex items-center gap-1.5 text-[14px] font-semibold", on ? "text-accent" : "text-ink")}>
                  <I size={16} aria-hidden />
                  {k.title}
                </span>
                <span className="text-[12px] leading-snug text-muted">{k.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {kind === "steps" && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-muted">Etapas (opcional)</span>
          {!steps.length && <p className="text-[12.5px] text-faint">Sem etapas, você só marca &quot;Conquistei&quot; quando chegar lá. Com etapas, acompanha cada passo.</p>}
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <span className="num w-5 shrink-0 text-right text-[12px] text-faint">{i + 1}.</span>
              <Input
                className="h-10"
                aria-label={`Etapa ${i + 1}`}
                value={s.title}
                maxLength={80}
                placeholder={i === 0 ? "Ex.: Consultar as dívidas" : "Próximo passo"}
                onChange={(e) => setSteps((all) => all.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))}
              />
              <IconButton label={`Tirar etapa ${i + 1}`} onClick={() => setSteps((all) => all.filter((x) => x.id !== s.id))}>
                <X size={16} />
              </IconButton>
            </div>
          ))}
          {steps.length < 20 && (
            <Button size="sm" variant="secondary" className="self-start" icon={<Plus size={15} />} onClick={() => setSteps((all) => [...all, { id: newId(), title: "" }])}>
              {steps.length ? "Adicionar etapa" : "Dividir em etapas"}
            </Button>
          )}
        </div>
      )}

      {kind === "count" && (
        <div className={cn("grid gap-3", goal ? "grid-cols-3" : "grid-cols-2")}>
          <Field label="Alvo" error={tried ? errTarget : undefined}>
            {(p) => <Input {...p} className="h-10" inputMode="decimal" value={target} placeholder="10000" onChange={(e) => setTarget(e.target.value)} />}
          </Field>
          <Field label="Unidade" hint="reais, livros, kg…">
            {(p) => <Input {...p} className="h-10" value={unit} maxLength={24} placeholder="reais" onChange={(e) => setUnit(e.target.value)} />}
          </Field>
          {goal && (
            <Field label="Já feito" error={tried ? errDone : undefined}>
              {(p) => <Input {...p} className="h-10" inputMode="decimal" value={done} onChange={(e) => setDone(e.target.value)} />}
            </Field>
          )}
        </div>
      )}

      {kind === "auto" && (
        <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3">
          <Field label="O que contar">
            {(p) => (
              <Select {...p} value={metric} onChange={(e) => setMetric(e.target.value as GoalMetric)}>
                {Object.entries(METRICS).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={`Alvo (${METRICS[metric].unit})`} error={tried ? errTarget : undefined}>
            {(p) => <Input {...p} className="h-10" inputMode="decimal" value={target} placeholder="1000" onChange={(e) => setTarget(e.target.value)} />}
          </Field>
        </div>
      )}

      <Field label="Seu porquê" hint="Aparece na meta e no Dashboard para te lembrar do motivo.">
        {(p) => <Textarea {...p} rows={2} value={why} maxLength={160} placeholder="Ex.: Quero começar 2028 de cabeça erguida." onChange={(e) => setWhy(e.target.value)} />}
      </Field>
      <Field label="Prazo (opcional)" hint={`Se ficar vazio, vale até 31 de dezembro de ${year}.`} error={tried ? errDeadline : undefined}>
        {(p) => <Input {...p} type="date" className="h-10" min={`${year}-01-01`} max={`${year}-12-31`} value={deadline} onChange={(e) => setDeadline(e.target.value)} />}
      </Field>
      <div className="flex flex-col-reverse gap-2 border-t border-line-soft pt-4 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {goal ? "Salvar meta" : "Criar meta"}
        </Button>
      </div>
    </form>
  );
}
