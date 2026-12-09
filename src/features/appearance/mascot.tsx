"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForge } from "@/lib/store/forge-store";
import { indexCheckIns, itemsForDay, progressOf } from "@/lib/logic/stats";
import { timeToMinutes, toDateKey } from "@/lib/logic/dates";

import { Mascot, type MascotMood } from "./mascot-art";

export { Mascot, type MascotMood };

/** Humor da mascote agora: dormindo à noite, feliz com o dia fechado, "oi" no resto. */
export function moodFor(opts: { complete: boolean; nowMin: number; wake: string; sleep: string }): MascotMood {
  if (opts.complete) return "feliz";
  const w = timeToMinutes(opts.wake);
  const s = timeToMinutes(opts.sleep);
  const night = s > w ? opts.nowMin >= s || opts.nowMin < w : opts.nowMin >= s && opts.nowMin < w;
  return night ? "sono" : "oi";
}

const LINES: Record<MascotMood, { shine: string; teia: string }> = {
  oi: { shine: "Bora começar? 💖", teia: "Bora tecer o dia? 🕸️" },
  feliz: { shine: "Dia fechado! ✨", teia: "Dia fechado! 🕷️" },
  sono: { shine: "Hora de descansar…", teia: "Hora de descansar…" },
};

/** Mascote no topo da tela Hoje, com um balãozinho. */
export function MascotGreeting({ mood }: { mood: MascotMood }) {
  return (
    <div className="shine-only flex-col items-center gap-1" aria-hidden>
      <span className="whitespace-nowrap rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
        <span className="art-shine">{LINES[mood].shine}</span>
        <span className="art-teia">{LINES[mood].teia}</span>
      </span>
      <Mascot mood={mood} size={92} className="mascot-bob" />
    </div>
  );
}

const CELEBRATED_KEY = "forge:mascot-celebrated";

/** Comemoração quando o dia é fechado (uma vez por dia, nos temas com mascote). */
export function MascotCelebration() {
  const { data, status } = useForge();
  const today = toDateKey(new Date());
  const index = useMemo(() => indexCheckIns(data.checkIns), [data.checkIns]);
  const p = useMemo(() => progressOf(itemsForDay(data, today, index)), [data, today, index]);
  const complete = p.ratio === 1;
  const prev = useRef<boolean | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (status !== "ready") return;
    const was = prev.current;
    prev.current = complete;
    if (was !== false || !complete) return; // só na virada para "completo" durante o uso
    if (data.appearance?.theme !== "shine" && data.appearance?.theme !== "teia") return;
    try {
      if (localStorage.getItem(CELEBRATED_KEY) === today) return;
      localStorage.setItem(CELEBRATED_KEY, today);
    } catch {
      /* segue */
    }
    setShow(true);
    const t = setTimeout(() => setShow(false), 3600);
    return () => clearTimeout(t);
  }, [complete, status, today, data.appearance?.theme]);

  if (!show) return null;
  return (
    <div role="status" className="mascot-celebrate pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center lg:bottom-10">
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-[0_24px_60px_-20px_color-mix(in_oklab,var(--color-shade)_70%,transparent)]">
        <Mascot mood="feliz" size={64} title="Mascote comemorando" />
        <div>
          <p className="font-semibold text-ink">Dia fechado! ✨</p>
          <p className="text-sm text-muted">Você cumpriu tudo de hoje.</p>
        </div>
      </div>
    </div>
  );
}

