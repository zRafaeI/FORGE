"use client";

import Link from "next/link";
import { ChevronRight, Flame } from "lucide-react";
import { challengesAvailable } from "@/lib/challenges/client";
import { PalavraRing } from "./palavra-ring";
import { PalavraAnswerBox } from "./palavra-answer";
import { usePalavra } from "./use-palavra";
import { useIsAdmin } from "./use-admin";

/** Card do Palavra de Ferro no Dashboard (ou o convite, na virada do ano). */
export function PalavraCard({ today }: { today: string }) {
  const admin = useIsAdmin();
  const { view, answer, setPromise } = usePalavra(today);
  if (!admin) return null;
  if (!view) {
    if (!challengesAvailable || today < "2026-12-20" || today > "2027-01-15") return null;
    return (
      <Link href="/desafios" className="goals-card surface group relative flex items-center gap-4 overflow-hidden rounded-lg p-5">
        <span className="relative flex size-11 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent">
          <Flame size={22} aria-hidden />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block text-[12.5px] font-medium text-accent">Desafio de janeiro</span>
          <span className="type-title block text-[17px] text-ink">Palavra de Ferro</span>
          <span className="block text-[13px] text-muted">31 dias cumprindo a promessa que você fez pra você mesmo.</span>
        </span>
        <ChevronRight size={18} className="relative shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    );
  }
  const recentEnd = view.phase === "ended" && view.days[view.days.length - 1].date >= addDaysISO(today, -7);
  if (view.phase === "ended" && !recentEnd) return null;
  return (
    <section className="goals-card surface relative overflow-hidden rounded-lg p-5" aria-labelledby="palavra-title">
      <div className="relative flex items-center gap-4">
        <PalavraRing view={view} size={96} compact />
        <div className="min-w-0 flex-1">
          <Link href="/desafios" className="group flex items-center justify-between gap-2">
            <span>
              <span className="block text-[12.5px] font-medium text-accent">
                {view.phase === "active" && view.current ? `Fase ${view.current.index + 1} · ${view.current.name}` : view.phase === "upcoming" ? "Desafio de janeiro" : view.forged ? "Forjado" : "Encerrado"}
              </span>
              <span id="palavra-title" className="type-title block text-[17px] text-ink">
                Palavra de Ferro
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <p className="num mt-0.5 text-[13px] text-muted">
            {view.phase === "upcoming"
              ? `Começa em ${view.startsIn} ${view.startsIn === 1 ? "dia" : "dias"} · dê a primeira palavra no fechamento do dia 31`
              : view.phase === "active"
                ? `Dia ${view.day} de ${view.challenge.days}${view.streak > 1 ? ` · 🔥 ${view.streak} seguidas` : ""}`
                : `${view.kept} de ${view.challenge.days} palavras cumpridas`}
          </p>
        </div>
      </div>
      {view.phase === "active" && view.day && view.today && (
        <div className="relative mt-4">
          <PalavraAnswerBox compact day={view.day} promise={view.today.promise} answer={view.today.answer} onAnswer={(a) => answer(today, a)} onSetPromise={(t) => setPromise(today, t)} />
        </div>
      )}
    </section>
  );
}

const addDaysISO = (d: string, n: number) => {
  const t = new Date(`${d}T12:00:00`);
  t.setDate(t.getDate() + n);
  return t.toISOString().slice(0, 10);
};
