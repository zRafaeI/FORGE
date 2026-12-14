"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useForge } from "@/lib/store/forge-store";
import { forjaState, PIECE_DAYS, STAGE_LABEL, type ForjaState } from "@/lib/logic/forja";
import { cn } from "@/components/ui/cn";
import { ForjaArt } from "./forja-art";

const HEAT_TEXT = (s: ForjaState) => {
  if (s.total === 0) return "Feche o seu primeiro dia para acender a forja.";
  if (s.closedToday) return s.stage === "lendaria" ? "Peça lendária. Amanhã começa a próxima." : "Martelada de hoje dada. O metal está quente 🔥";
  if (s.heat === "quente") return "Feche o dia hoje para manter o metal quente.";
  if (s.heat === "morna") return "Esfriando… uma martelada hoje e ela volta a brilhar.";
  return `Fria há ${s.idle} dias. Nada se perdeu: feche o dia e reacenda.`;
};

/** A Forja no Dashboard: a peça, o dia, o próximo marco e o calor. */
export function ForjaCard({ today }: { today: string }) {
  const { data } = useForge();
  const s = forjaState(data.rituals, today);
  const pct = Math.round((s.day / PIECE_DAYS) * 100);

  return (
    <section
      aria-label="Sua forja"
      className={cn(
        "surface relative flex items-center gap-4 overflow-hidden rounded-xl p-4 pr-5 sm:gap-6 sm:p-5",
        s.heat === "quente" && s.total > 0 && "border-[#ff7a1f]/30",
      )}
    >
      <div
        className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full blur-3xl"
        style={{ background: s.heat === "fria" ? "transparent" : "#ff6a1f", opacity: s.heat === "quente" ? 0.18 : 0.08 }}
        aria-hidden
      />
      <ForjaArt stage={s.stage} heat={s.heat} size={112} className="relative shrink-0" />
      <div className="relative min-w-0 flex-1">
        <p className="text-[12px] font-medium tracking-wide text-muted">SUA FORJA · {s.pieceName.toUpperCase()}</p>
        <p className="type-title mt-1 text-xl leading-tight">
          {s.total === 0 ? "Forja apagada" : STAGE_LABEL[s.stage]}
          <span className="num ml-2 text-sm font-normal text-muted">
            dia {s.day}/{PIECE_DAYS}
          </span>
        </p>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={s.day} aria-valuemin={0} aria-valuemax={PIECE_DAYS} aria-label="Progresso da peça">
          <div
            className="h-full rounded-full transition-[width] duration-700"
            style={{ width: `${pct}%`, background: s.heat === "fria" ? "var(--color-faint)" : "linear-gradient(90deg,#b8320c,#ff6a1f,#ffc35c)" }}
          />
        </div>
        <p className="mt-2 text-[13px] leading-snug text-muted">{HEAT_TEXT(s)}</p>
        {s.next && s.total > 0 && (
          <p className="mt-1 text-xs text-faint">
            {s.next.in} {s.next.in === 1 ? "dia" : "dias"} para virar {STAGE_LABEL[s.next.stage].toLowerCase()}
            {s.streak > 1 && ` · ${s.streak} seguidos`}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * O momento da martelada: ao fechar o dia, a tela escurece, o martelo bate,
 * saem fagulhas e a peça aparece com o dia novo. Some sozinho em ~3 s.
 */
export function ForjaStrike({ open, onDone, today }: { open: boolean; onDone: () => void; today: string }) {
  const { data } = useForge();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!open) return;
    setReady(true);
    const v = setTimeout(() => navigator.vibrate?.([30, 60, 120]), 620);
    const t = setTimeout(onDone, 3200);
    return () => {
      clearTimeout(t);
      clearTimeout(v);
    };
  }, [open, onDone]);
  if (!open || !ready || typeof document === "undefined") return null;
  const s = forjaState(data.rituals, today);
  const milestone = s.day === 7 || s.day === 21 || s.day === 40 || s.day === 66;

  return createPortal(
    <div className="forja-strike fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm" role="status" onClick={onDone}>
      <div className="relative">
        <svg viewBox="0 0 120 120" className="forja-hammer absolute -top-24 -right-20 size-32" aria-hidden>
          <rect x="54" y="30" width="12" height="80" rx="4" fill="#6b4a36" />
          <rect x="22" y="12" width="76" height="34" rx="6" fill="#8d969e" stroke="#c9d0d6" strokeWidth="2" />
        </svg>
        <div className="forja-burst absolute top-1/2 left-1/2" aria-hidden>
          {Array.from({ length: 14 }, (_, k) => (
            <i key={k} style={{ ["--a" as string]: `${(k * 360) / 14}deg`, ["--d" as string]: `${60 + (k % 4) * 22}px` }} />
          ))}
        </div>
        <ForjaArt stage={s.stage} heat="quente" size={200} className="forja-pop" />
      </div>
      <p className="forja-text type-display mt-4 text-center text-4xl text-white">Dia {s.day} forjado</p>
      <p className="forja-text mt-2 text-center text-sm text-white/70">
        {milestone ? `Sua peça virou ${STAGE_LABEL[s.stage].toLowerCase()}! 🔥` : s.streak > 1 ? `${s.streak} dias seguidos 🔥` : "Até amanhã 🔥"}
      </p>
    </div>,
    document.body,
  );
}
