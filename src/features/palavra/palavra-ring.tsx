"use client";

import { Flame } from "lucide-react";
import type { PalavraView } from "@/lib/logic/palavra";
import { useAppear, useCountUp } from "@/features/dashboard/day-summary";
import { cn } from "@/components/ui/cn";

const GAP = 7; // graus entre as fases

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.cos(((a - 90) * Math.PI) / 180), cy + r * Math.sin(((a - 90) * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

/**
 * Anel das fases: quatro trechos (Aquecer, Martelar, Temperar, Afiar).
 * Cada palavra cumprida acende um pedaço; fase fechada sem falhas brilha; no fim, a medalha "Forjado".
 */
export function PalavraRing({ view, size = 220, compact = false }: { view: PalavraView; size?: number; compact?: boolean }) {
  const on = useAppear();
  const total = view.challenge.days;
  const kept = useCountUp(view.kept, on, 1100);
  const r = 84;
  const sw = compact ? 16 : 13;
  let start = 0;
  const segs = view.phases.map((p) => {
    const span = (p.length / total) * 360;
    const a0 = start + GAP / 2;
    const a1 = start + span - GAP / 2;
    start += span;
    return { p, a0, a1 };
  });
  const forged = view.phase === "ended" && view.forged;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden className="overflow-visible">
        {segs.map(({ p, a0, a1 }, i) => {
          const len = ((a1 - a0) * Math.PI * r) / 180;
          const frac = p.kept / p.length;
          return (
            <g key={p.name}>
              <path d={arc(100, 100, r, a0, a1)} fill="none" stroke="var(--color-surface-3)" strokeWidth={sw} strokeLinecap="round" />
              {p.current && <path d={arc(100, 100, r, a0, a1)} fill="none" stroke="var(--color-accent)" strokeOpacity=".18" strokeWidth={sw} strokeLinecap="round" className="palavra-pulse" />}
              <path
                d={arc(100, 100, r, a0, a1)}
                fill="none"
                stroke={p.perfect ? "url(#palavra-hot)" : "var(--color-accent)"}
                strokeWidth={sw}
                strokeLinecap="round"
                strokeDasharray={`${len} ${len}`}
                strokeDashoffset={on ? len * (1 - frac) : len}
                className={cn(p.perfect && "palavra-glow")}
                style={{ transition: `stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1) ${0.15 + i * 0.18}s`, opacity: frac > 0 ? 1 : 0 }}
              />
            </g>
          );
        })}
        <defs>
          <linearGradient id="palavra-hot" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f5b544" />
            <stop offset="1" stopColor="var(--color-accent)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {forged ? (
          <>
            <span className="palavra-medal flex size-16 items-center justify-center rounded-full text-[#5a3300]" style={{ width: size * 0.3, height: size * 0.3 }}>
              <Flame size={size * 0.14} strokeWidth={2.4} aria-hidden />
            </span>
            <span className="mt-2 text-[15px] font-semibold text-ink">Forjado</span>
          </>
        ) : view.phase === "upcoming" ? (
          <>
            <span className="num font-semibold leading-none text-ink" style={{ fontSize: size * 0.2 }}>
              {view.startsIn}
            </span>
            <span className="mt-1 text-[12px] text-muted">{view.startsIn === 1 ? "dia para começar" : "dias para começar"}</span>
          </>
        ) : (
          <>
            {!compact && <span className="text-[11.5px] text-muted">{view.day ? `dia ${view.day} de ${total}` : `${total} dias`}</span>}
            <span className="num font-semibold leading-none text-ink" style={{ fontSize: size * (compact ? 0.26 : 0.22) }}>
              {kept}
            </span>
            <span className={cn("text-muted", compact ? "text-[10.5px]" : "mt-1 text-[12px]")}>{compact ? (view.kept === 1 ? "palavra" : "palavras") : view.kept === 1 ? "palavra cumprida" : "palavras cumpridas"}</span>
          </>
        )}
      </div>
    </div>
  );
}
