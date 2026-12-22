"use client";

import { useEffect, useState } from "react";
import type { Effort, Run } from "@/lib/domain/types";
import { fieldErrors, runInputSchema } from "@/lib/domain/schemas";
import { addRun, updateRun } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { formatPace } from "@/lib/logic/training";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/feedback";
import { decimalToInput, parseDecimal } from "@/components/ui/number";
import { EffortPicker } from "./effort";

export function RunFormDialog({
  open,
  onClose,
  run,
  today,
  onShare,
  prefill,
}: {
  open: boolean;
  onClose: () => void;
  run?: Run;
  today: string;
  /** Corrida gravada pelo GPS: chega com distância, tempo e percurso. */
  prefill?: Pick<Run, "date" | "distanceKm" | "durationSec" | "path" | "splits">;
  onShare?: (r: Pick<Run, "date" | "distanceKm" | "durationSec" | "path">) => void;
}) {
  const { update } = useForge();
  const toast = useToast();
  const [date, setDate] = useState(today);
  const [distance, setDistance] = useState("");
  const [hh, setHh] = useState("");
  const [mm, setMm] = useState("");
  const [ss, setSs] = useState("");
  const [effort, setEffort] = useState<Effort | undefined>();
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const src = run ?? prefill;
    setDate(src?.date ?? today);
    setDistance(decimalToInput(src?.distanceKm));
    const t = src?.durationSec ?? 0;
    setHh(src && t >= 3600 ? String(Math.floor(t / 3600)) : "");
    setMm(src ? String(Math.floor((t % 3600) / 60)) : "");
    setSs(src && t % 60 ? String(t % 60).padStart(2, "0") : "");
    setEffort(run?.effort);
    setNotes(run?.notes ?? "");
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, run?.id, prefill?.path]);

  const km = parseDecimal(distance);
  const anyTime = !!(hh.trim() || mm.trim() || ss.trim());
  const sec = timeToSec(hh, mm, ss);
  const pacePreview = km && km > 0 && sec ? formatPace(sec / km) : null;

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    const errs: Record<string, string> = {};
    if (Number.isNaN(km)) errs.distanceKm = "Use apenas números, ex.: 5,2.";
    if (anyTime && sec === null) errs.durationSec = "Confira o tempo: minutos e segundos vão de 0 a 59.";
    const r = runInputSchema.safeParse({
      date,
      distanceKm: Number.isNaN(km) ? undefined : km,
      durationSec: sec ?? undefined,
      effort,
      notes: notes.trim() || undefined,
    });
    const all = { ...(r.success ? {} : fieldErrors(r.error)), ...errs };
    if (!r.success || Object.keys(errs).length) {
      setErrors(all);
      return;
    }
    if (run) {
      update((d) => updateRun(d, run.id, r.data));
      toast({ message: "Corrida atualizada." });
    } else {
      const saved = prefill?.path ? { ...r.data, path: prefill.path, splits: prefill.splits } : r.data;
      update((d) => addRun(d, saved));
      toast({
        message: "Corrida registrada. 🔥",
        action: onShare ? { label: "Compartilhar", run: () => onShare(saved) } : undefined,
      });
    }
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={run ? "Editar corrida" : prefill?.path ? "Salvar corrida" : "Registrar corrida"}
      description="Distância e tempo da corrida, como aparecem no relógio. O ritmo médio sai sozinho."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={() => save()}>
            {run ? "Salvar alterações" : "Registrar corrida"}
          </Button>
        </>
      }
    >
      <form onSubmit={save} className="flex flex-col gap-5" noValidate>
        <Field label="Data" error={errors.date}>
          {(p) => <Input {...p} type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <Field label="Distância (km)" error={errors.distanceKm}>
          {(p) => (
            <Input {...p} autoFocus inputMode="decimal" placeholder="5,0" value={distance} onChange={(e) => setDistance(e.target.value)} />
          )}
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[13px] font-medium text-ink">Tempo da corrida</legend>
          <div className="grid grid-cols-3 gap-3">
            <TimeBox label="Horas" value={hh} onChange={setHh} max={23} placeholder="0" />
            <TimeBox label="Minutos" value={mm} onChange={setMm} max={59} placeholder="28" />
            <TimeBox label="Segundos" value={ss} onChange={setSs} max={59} placeholder="30" />
          </div>
          {errors.durationSec ? (
            <p className="text-xs text-warn" role="alert">
              {errors.durationSec}
            </p>
          ) : (
            <p className="text-xs text-faint">Correu menos de 1 hora? Deixe as horas em branco.</p>
          )}
        </fieldset>
        <div className="flex items-baseline justify-between rounded-md border border-line-soft bg-bg/50 px-4 py-3" aria-live="polite">
          <span className="text-[13px] text-muted">Ritmo médio</span>
          <span className="num text-[15px]">{pacePreview ?? "—"}</span>
        </div>
        <EffortPicker value={effort} onChange={setEffort} />
        <Field label="Observações" hint="Opcional: percurso, clima, como se sentiu." error={errors.notes}>
          {(p) => <Textarea {...p} value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

/** Junta horas, minutos e segundos; null se algum valor não fizer sentido. */
function timeToSec(h: string, m: string, s: string): number | null {
  const parts = [h, m, s].map((v) => v.trim());
  if (parts.every((v) => !v)) return null;
  if (parts.some((v) => v && !/^\d{1,3}$/.test(v))) return null;
  const [H, M, S] = parts.map((v) => (v ? Number(v) : 0));
  if (M > 59 || S > 59) return null;
  const total = H * 3600 + M * 60 + S;
  return total > 0 ? total : null;
}

function TimeBox({
  label,
  value,
  onChange,
  max,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max: number;
  placeholder: string;
}) {
  const over = value !== "" && Number(value) > max;
  return (
    <label className="flex flex-col items-center gap-1.5">
      <input
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={2}
        aria-label={label}
        aria-invalid={over || undefined}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 2))}
        onFocus={(e) => e.target.select()}
        className={
          "num h-14 w-full rounded-md border bg-bg/50 text-center text-2xl font-semibold text-ink placeholder:text-faint/50 focus:border-accent focus:outline-none " +
          (over ? "border-warn" : "border-line-soft")
        }
      />
      <span className="text-[12px] text-muted">{label}</span>
    </label>
  );
}
