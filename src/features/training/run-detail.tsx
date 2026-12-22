"use client";

import dynamic from "next/dynamic";
import { Pencil, Share2, Zap } from "lucide-react";
import type { Run } from "@/lib/domain/types";
import { formatLongDate } from "@/lib/logic/dates";
import { formatClock, formatKm, formatPace, paceOf } from "@/lib/logic/training";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { EFFORT_LABEL } from "./effort";

const RunMap = dynamic(() => import("./run-map").then((m) => m.RunMap), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl bg-surface-2" /> });

/** Detalhe da corrida: mapa do trajeto, números e o tempo de cada km. */
export function RunDetailDialog({ run, onClose, onEdit, onShare }: { run: Run | null; onClose: () => void; onEdit: (r: Run) => void; onShare: (r: Run) => void }) {
  if (!run) return null;
  const splits = run.splits ?? [];
  const best = splits.length ? Math.min(...splits) : 0;
  const worst = splits.length ? Math.max(...splits) : 0;
  return (
    <Dialog
      open={!!run}
      onClose={onClose}
      size="md"
      title={`Corrida de ${formatLongDate(run.date).toLocaleLowerCase("pt-BR")}`}
      footer={
        <>
          <Button variant="ghost" icon={<Pencil size={15} />} onClick={() => onEdit(run)}>
            Editar
          </Button>
          <Button variant="primary" icon={<Share2 size={15} />} onClick={() => onShare(run)}>
            Compartilhar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {run.path ? (
          <RunMap path={run.path} className="h-64 overflow-hidden rounded-xl border border-line-soft sm:h-72" />
        ) : (
          <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
            Esta corrida foi registrada à mão, sem o trajeto. Use <span className="text-ink">Iniciar corrida</span> para gravar o próximo pelo GPS.
          </p>
        )}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Distância", formatKm(run.distanceKm)],
            ["Tempo", formatClock(run.durationSec)],
            ["Ritmo médio", formatPace(paceOf(run))],
            ["Esforço", run.effort ? EFFORT_LABEL[run.effort] : "—"],
          ].map(([l, v]) => (
            <div key={l} className="rounded-lg bg-surface-2/70 px-3 py-2.5">
              <dt className="text-[11.5px] text-muted">{l}</dt>
              <dd className="num mt-0.5 text-[17px] font-semibold text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        {splits.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink">Tempo por km</p>
            <ol className="flex flex-col gap-1.5">
              {splits.map((s, i) => {
                const w = worst === best ? 1 : 0.45 + (0.55 * (worst - s)) / (worst - best);
                return (
                  <li key={i} className="grid grid-cols-[2.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-[13px]">
                    <span className="num text-muted">{i + 1} km</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-surface-3">
                      <span className={cn("block h-full rounded-full", s === best ? "bg-accent" : "bg-accent/55")} style={{ width: `${w * 100}%` }} />
                    </span>
                    <span className={cn("num flex items-center justify-end gap-1", s === best ? "font-semibold text-accent" : "text-ink")}>
                      {s === best && splits.length > 1 && <Zap size={12} aria-label="mais rápido" />}
                      {formatClock(s)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        {run.notes && <p className="text-[13.5px] text-muted">{run.notes}</p>}
      </div>
    </Dialog>
  );
}
