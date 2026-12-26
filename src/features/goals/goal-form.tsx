"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { Goal, GoalKind, GoalMetric } from "@/lib/domain/types";
import { METRICS } from "@/lib/logic/goals";
import { newId, type GoalDraft } from "@/lib/store/actions";
import { Dialog } from "@/components/ui/dialog";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input, Segmented, Select, Textarea } from "@/components/ui/form";

export interface GoalSeed {
  title?: string;
  kind?: GoalKind;
  metric?: GoalMetric;
  target?: number;
  unit?: string;
  steps?: string[];
}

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
  return (
    <Dialog open={open} onClose={onClose} title={goal ? "Editar meta" : "Nova meta"} description={goal ? undefined : `O que você quer conquistar em ${year}?`}>
      {open && <GoalFormBody key={goal?.id ?? seed?.title ?? "new"} year={year} goal={goal} seed={seed} onSave={onSave} onCancel={onClose} />}
    </Dialog>
  );
}

function GoalFormBody({ year, goal, seed, onSave, onCancel }: { year: number; goal?: Goal; seed?: GoalSeed; onSave: (d: GoalDraft) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(goal?.title ?? seed?.title ?? "");
  const [kind, setKind] = useState<GoalKind>(goal?.kind ?? seed?.kind ?? "auto");
  const [metric, setMetric] = useState<GoalMetric>(goal?.metric ?? seed?.metric ?? "km");
  const [target, setTarget] = useState(String(goal?.target ?? seed?.target ?? ""));
  const [unit, setUnit] = useState(goal?.unit ?? seed?.unit ?? "");
  const [steps, setSteps] = useState<{ id: string; title: string; doneOn?: string }[]>(
    goal?.steps?.length ? goal.steps : (seed?.steps ?? ["", ""]).map((t) => ({ id: newId(), title: t })),
  );
  const [why, setWhy] = useState(goal?.why ?? "");
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [tried, setTried] = useState(false);

  const n = Number(target.replace(",", "."));
  const errTitle = !title.trim() ? "Escreva qual é a meta." : undefined;
  const errTarget = kind !== "steps" && !(n > 0) ? "Coloque um número maior que zero." : undefined;
  const cleanSteps = steps.filter((s) => s.title.trim());
  const errSteps = kind === "steps" && !cleanSteps.length ? "Coloque pelo menos uma etapa." : undefined;
  const errDeadline = deadline && (deadline < `${year}-01-01` || deadline.slice(0, 4) !== String(year)) ? `O prazo precisa ser em ${year}.` : undefined;

  const submit = () => {
    setTried(true);
    if (errTitle || errTarget || errSteps || errDeadline) return;
    onSave({
      title: title.trim(),
      kind,
      year,
      deadline: deadline || undefined,
      metric: kind === "auto" ? metric : undefined,
      target: kind === "steps" ? undefined : n,
      count: kind === "count" ? (goal?.count ?? 0) : undefined,
      unit: kind === "count" ? unit.trim() || undefined : undefined,
      steps: kind === "steps" ? cleanSteps.map((s) => ({ ...s, title: s.title.trim() })) : undefined,
      why: why.trim() || undefined,
    });
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Field label="Meta" error={tried ? errTitle : undefined}>
        {(p) => <Input {...p} className="h-10" value={title} maxLength={80} placeholder="Ex.: Correr uma meia maratona" onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-muted">Como acompanhar</span>
        <Segmented<GoalKind>
          label="Como acompanhar"
          value={kind}
          onChange={setKind}
          options={[
            { value: "auto", label: "Automática" },
            { value: "count", label: "Contador" },
            { value: "steps", label: "Etapas" },
          ]}
        />
        <p className="text-xs text-faint">
          {kind === "auto"
            ? "O FORGE conta sozinho com o que você já registra no app."
            : kind === "count"
              ? "Você marca +1 cada vez que concluir (um livro, um mês guardando)."
              : "Para conquistas de sim ou não: divida em passos e vá marcando."}
        </p>
      </div>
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
      {kind === "count" && (
        <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3">
          <Field label="Alvo" error={tried ? errTarget : undefined}>
            {(p) => <Input {...p} className="h-10" inputMode="numeric" value={target} placeholder="12" onChange={(e) => setTarget(e.target.value)} />}
          </Field>
          <Field label="Unidade" hint="Ex.: livros, meses, viagens">
            {(p) => <Input {...p} className="h-10" value={unit} maxLength={24} placeholder="livros" onChange={(e) => setUnit(e.target.value)} />}
          </Field>
        </div>
      )}
      {kind === "steps" && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-muted">Etapas</span>
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <span className="num w-5 shrink-0 text-right text-[12px] text-faint">{i + 1}.</span>
              <Input
                className="h-10"
                aria-label={`Etapa ${i + 1}`}
                value={s.title}
                maxLength={80}
                placeholder={i === 0 ? "Ex.: Fazer a inscrição" : "Próximo passo"}
                onChange={(e) => setSteps((all) => all.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))}
              />
              {steps.length > 1 && (
                <IconButton label={`Tirar etapa ${i + 1}`} onClick={() => setSteps((all) => all.filter((x) => x.id !== s.id))}>
                  <X size={16} />
                </IconButton>
              )}
            </div>
          ))}
          {steps.length < 20 && (
            <Button size="sm" variant="ghost" className="self-start" icon={<Plus size={15} />} onClick={() => setSteps((all) => [...all, { id: newId(), title: "" }])}>
              Adicionar etapa
            </Button>
          )}
          {tried && errSteps && (
            <p className="text-xs text-warn" role="alert">
              {errSteps}
            </p>
          )}
        </div>
      )}
      <Field label="Seu porquê" hint="Aparece na meta e no Dashboard para te lembrar do motivo.">
        {(p) => <Textarea {...p} rows={2} value={why} maxLength={160} placeholder="Ex.: Tudo começa e termina na minha mente." onChange={(e) => setWhy(e.target.value)} />}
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
