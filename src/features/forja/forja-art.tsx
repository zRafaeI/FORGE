"use client";

import { useId } from "react";
import type { ForjaStage, Heat } from "@/lib/logic/forja";
import { cn } from "@/components/ui/cn";

/**
 * A peça na bigorna, desenhada para cada etapa. Quente: metal em brasa com brilho e
 * fagulhas. Morna: brilho fraco. Fria: aço cinza, sem brilho.
 */
export function ForjaArt({ stage, heat, size = 160, className }: { stage: ForjaStage; heat: Heat; size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const hot = heat === "quente";
  const warm = heat === "morna";
  // Cores do metal por calor
  const metal = hot
    ? ["#fff3c4", "#ffb547", "#ff6a1f", "#b8320c"]
    : warm
      ? ["#f3c9a0", "#c9793f", "#8a4222", "#4a2216"]
      : ["#e9eef2", "#aab4bd", "#6c7680", "#3a4148"];
  const done = stage === "espada" || stage === "gravada" || stage === "lendaria";
  const glow = hot ? 1 : warm ? 0.45 : 0;

  return (
    <svg viewBox="0 0 200 220" width={size} height={size * 1.1} className={cn("forja-art overflow-visible", hot && "forja-hot", className)} role="img" aria-label="Sua peça na forja">
      <defs>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={metal[3]} />
          <stop offset=".35" stopColor={metal[1]} />
          <stop offset=".5" stopColor={metal[0]} />
          <stop offset=".65" stopColor={metal[1]} />
          <stop offset="1" stopColor={metal[2]} />
        </linearGradient>
        <radialGradient id={`g${id}`} cx="50%" cy="55%" r="50%">
          <stop offset="0" stopColor={stage === "lendaria" ? "var(--color-accent)" : "#ff7a1f"} stopOpacity={stage === "lendaria" ? 0.55 : 0.5 * glow} />
          <stop offset="1" stopColor="#ff7a1f" stopOpacity="0" />
        </radialGradient>
        <filter id={`b${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* brilho do fogo / aura */}
      <ellipse cx="100" cy="112" rx="96" ry="104" fill={`url(#g${id})`} className={cn((hot || stage === "lendaria") && "forja-pulse")} />

      {/* bigorna */}
      <g fill="var(--color-surface-3)" stroke="var(--color-line-strong)" strokeWidth="1.5">
        <path d="M38 176 h124 q-6 14 -30 16 v10 h-64 v-10 q-24 -2 -30 -16z" />
        <path d="M74 202 h52 l8 14 h-68z" />
      </g>

      {stage === "brasa" && (
        <g>
          <circle cx="100" cy="160" r="14" fill="#ff6a1f" opacity={0.85} filter={`url(#b${id})`} />
          <circle cx="100" cy="160" r="6.5" fill="#ffd27a" />
        </g>
      )}

      {/* a peça, deitada um pouco inclinada sobre a bigorna */}
      <g transform="translate(100 112) rotate(-58) scale(0.8) translate(-100 -108)">
        {stage === "barra" && <rect x="90" y="52" width="20" height="112" rx="4" fill={`url(#m${id})`} />}
        {stage !== "brasa" && stage !== "barra" && (
          <>
            {/* lâmina */}
            <path d="M100 14 L114 44 L113 148 L87 148 L86 44 Z" fill={`url(#m${id})`} />
            <path d="M100 18 L100 146" stroke={metal[0]} strokeOpacity=".55" strokeWidth="1.5" />
          </>
        )}
        {done && (
          <>
            {/* guarda, empunhadura e pomo */}
            <rect x="66" y="146" width="68" height="11" rx="5" fill={heat === "fria" ? "#5b636b" : "#3b2a22"} stroke={metal[1]} strokeOpacity=".5" />
            <rect x="93" y="157" width="14" height="34" rx="4" fill="#2a1d18" />
            {[163, 171, 179, 187].map((y) => (
              <path key={y} d={`M93 ${y} l14 -4`} stroke="#5a3a2c" strokeWidth="2" />
            ))}
            <circle cx="100" cy="197" r="8" fill={heat === "fria" ? "#6c7680" : "#c9793f"} />
          </>
        )}
        {(stage === "gravada" || stage === "lendaria") && (
          <g stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" fill="none" className="forja-runes">
            <path d="M96 60 l8 6 l-8 6" />
            <path d="M96 84 h8 M100 80 v8" />
            <path d="M96 106 l8 8 M104 106 l-8 8" />
            <path d="M97 126 q3 -6 6 0 q-3 6 -6 0" />
          </g>
        )}
      </g>

      {/* fagulhas */}
      {(hot || stage === "lendaria") && (
        <g fill={stage === "lendaria" ? "var(--color-accent)" : "#ffc35c"}>
          {[
            [70, 120, 0],
            [128, 96, 0.6],
            [112, 140, 1.2],
            [84, 84, 1.8],
            [140, 128, 2.4],
          ].map(([x, y, d], k) => (
            <circle key={k} cx={x} cy={y} r={k % 2 ? 1.6 : 2.2} className="forja-ember" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
      )}
    </svg>
  );
}
