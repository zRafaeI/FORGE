"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Flame, Hammer, LogOut, Moon, Share2, Sun, UserPlus } from "lucide-react";
import { useForge } from "@/lib/store/forge-store";
import { useToday } from "@/lib/store/use-clock";
import { PALAVRA_CODE, PALAVRA_DESCRIPTION, palavraPhases, testWindow, type PalavraView } from "@/lib/logic/palavra";
import { leaveChallenge, upsertJoinedChallenge } from "@/lib/store/actions";
import { ChallengeError, challengesAvailable, joinChallenge, leaveChallengeRemote, saveChallenge } from "@/lib/challenges/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/feedback";
import { ConfirmDialog } from "@/components/ui/dialog";
import { cn } from "@/components/ui/cn";
import { ImageShareDialog } from "@/features/training/run-share";
import { drawPalavraCard, type PalavraCardInfo } from "@/features/training/run-card";
import { PalavraRing } from "./palavra-ring";
import { PalavraAnswerBox } from "./palavra-answer";
import { useGroup, usePalavra } from "./use-palavra";
import { useIsAdmin } from "./use-admin";
import { ChallengesMaintenance } from "@/features/challenges/challenges-maintenance";

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const dayLabel = (d: string) => `${Number(d.slice(8)) === 1 ? "1º" : Number(d.slice(8))} de ${MONTHS[Number(d.slice(5, 7)) - 1]}`;

export function PalavraPage() {
  const today = useToday();
  const admin = useIsAdmin();
  if (!today || admin === null) return null;
  // Em teste: só o dono do app vê o desafio. Para os outros, a tela de construção.
  if (!admin) return <ChallengesMaintenance />;
  return <PalavraContent today={today} />;
}

function PalavraContent({ today }: { today: string }) {
  const { update } = useForge();
  const toast = useToast();
  const params = useSearchParams();
  const { challenge, view, answer, setPromise } = usePalavra(today);
  const group = useGroup(challenge?.id, today, view?.today?.answer);
  const [joining, setJoining] = useState(false);
  const [joinErr, setJoinErr] = useState("");
  const [share, setShare] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const invited = params.get("entrar") !== null;

  useEffect(() => {
    if (invited && !challenge) document.getElementById("entrar")?.focus();
  }, [invited, challenge]);

  async function join() {
    setJoinErr("");
    if (!challengesAvailable) return setJoinErr("Para entrar no desafio é preciso estar conectado à sua conta.");
    setJoining(true);
    try {
      let c;
      try {
        c = await joinChallenge(PALAVRA_CODE);
      } catch (e) {
        // Teste: o desafio ainda não existe no servidor; o dono do app cria na hora (de hoje até 31/12).
        if (!(e instanceof ChallengeError && e.message.includes("encontramos"))) throw e;
        await saveChallenge({
          code: PALAVRA_CODE,
          name: "Palavra de Ferro",
          description: PALAVRA_DESCRIPTION,
          ...testWindow(today),
          tasks: [{ id: "palavra", label: "Cumprir a palavra do dia", kind: "promise" }],
        });
        c = await joinChallenge(PALAVRA_CODE);
      }
      update((d) => upsertJoinedChallenge(d, c));
      toast({ message: "Você está no Palavra de Ferro. Bora! 🔥" });
    } catch (e) {
      setJoinErr(e instanceof ChallengeError ? (e.message.includes("encontramos") ? "O desafio abre em breve. Tente de novo mais tarde." : e.message) : "Não foi possível entrar agora.");
    } finally {
      setJoining(false);
    }
  }

  async function invite() {
    const url = `${location.origin}/desafios?entrar=1`;
    const text = "Entrei no Palavra de Ferro do FORGE: 31 dias cumprindo a palavra comigo mesmo. Faz comigo?";
    try {
      if (navigator.share) await navigator.share({ title: "Palavra de Ferro", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast({ message: "Convite copiado. Manda pra quem você quer levar junto." });
      }
    } catch {}
  }

  const win = testWindow(today);
  const phases = view?.phases ?? palavraPhases(win.days).map((p) => ({ ...p, kept: 0, length: p.to - p.from + 1, closed: false, perfect: false, current: false }));
  const preview: PalavraView =
    view ??
    ({
      challenge: { id: "x", code: PALAVRA_CODE, name: "Palavra de Ferro", startDate: win.startDate, days: win.days, tasks: [], joinedAt: "" },
      phase: "active",
      day: null,
      startsIn: 0,
      phases,
      current: null,
      kept: 0,
      answered: 0,
      days: [],
      today: null,
      forged: false,
      streak: 0,
    } as PalavraView);

  const lastClosed = [...phases].reverse().find((p) => p.closed);
  const cardInfo: PalavraCardInfo = {
    variant: view?.phase === "ended" && view.forged ? "forjado" : lastClosed && view?.phase !== "upcoming" ? "fase" : "entrei",
    kept: view?.kept ?? 0,
    days: preview.challenge.days,
    phases: phases.map((p) => ({ name: p.name, kept: p.kept, length: p.length })),
    phaseName: lastClosed?.name,
    startLabel: `em ${dayLabel(preview.challenge.startDate)}`,
  };

  return (
    <>
      <header className="mb-5">
        <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-accent">
          <Flame size={15} aria-hidden />
          Desafio de janeiro
          <span className="ml-1 rounded-full bg-warn/15 px-2 py-0.5 text-[11.5px] font-medium text-warn">Teste: só você está vendo</span>
        </p>
        <h1 className="type-display mt-1 text-[2.2rem] leading-tight text-ink sm:text-[2.8rem]">Palavra de Ferro</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{preview.challenge.days} dias cumprindo a promessa que você fez pra você mesmo. Tudo começa e termina na sua mente.</p>
      </header>

      <section className="goals-card surface relative overflow-hidden rounded-lg p-5 sm:p-7">
        <div className="relative flex flex-col items-center gap-6 md:flex-row md:items-center md:gap-9">
          <PalavraRing view={preview} size={220} />
          <div className="w-full min-w-0 flex-1">
            {!view ? (
              <>
                <ol className="space-y-3">
                  <Step icon={<Moon size={16} />} title="À noite, dê a sua palavra">
                    Ao fechar o dia, escreva o que você vai cumprir amanhã. Pode ser treinar, estudar, não abrir o Instagram cedo, ligar pra sua mãe.
                  </Step>
                  <Step icon={<Sun size={16} />} title="No dia seguinte, cumpra">
                    O FORGE pergunta: você cumpriu? Um toque e pronto.
                  </Step>
                  <Step icon={<Hammer size={16} />} title="Quatro fases até forjar">
                    Aquecer, Martelar, Temperar e Afiar. Cada palavra cumprida acende um pedaço do anel.
                  </Step>
                </ol>
                <Button id="entrar" variant="primary" className="mt-5 w-full sm:w-auto" icon={<Flame size={16} />} disabled={joining} onClick={() => void join()}>
                  {joining ? "Entrando…" : "Entrar no desafio"}
                </Button>
                <p className="mt-2 min-h-4 text-[12.5px] text-warn" aria-live="polite">
                  {joinErr}
                </p>
                <p className="text-[12.5px] text-faint">
                  Teste: começa hoje e vai até a virada do ano ({preview.challenge.days} {preview.challenge.days === 1 ? "dia" : "dias"}).
                </p>
              </>
            ) : view.phase === "upcoming" ? (
              <>
                <p className="text-[13px] font-medium text-accent">Você está dentro</p>
                <p className="type-title mt-1 text-[20px] text-ink">
                  Começa em {view.startsIn} {view.startsIn === 1 ? "dia" : "dias"}
                </p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                  Na noite de {dayLabel(view.days[0] ? prevDay(view.days[0].date) : "2026-12-31")}, ao fechar o dia, dê a sua primeira palavra. No dia 1 o FORGE te pergunta se você cumpriu.
                </p>
              </>
            ) : view.phase === "active" && view.today && view.day ? (
              <>
                <p className="text-[13px] font-medium text-accent">
                  Fase {(view.current?.index ?? 0) + 1} · {view.current?.name}
                </p>
                <p className="mt-0.5 text-[13.5px] text-muted">{view.current?.text}</p>
                <div className="mt-4">
                  <PalavraAnswerBox
                    day={view.day}
                    promise={view.today.promise}
                    answer={view.today.answer}
                    onAnswer={(a) => answer(today, a)}
                    onSetPromise={(t) => setPromise(today, t)}
                  />
                </div>
              </>
            ) : (
              <>
                <p className="type-title text-[20px] text-ink">{view.forged ? "Forjado." : "Desafio encerrado"}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                  Você cumpriu {view.kept} de {view.challenge.days} palavras.{" "}
                  {view.forged ? "Todas. Isso é palavra de ferro." : "Cada uma delas foi uma promessa que você honrou."}
                </p>
              </>
            )}
            {view && (group || view.phase !== "upcoming") && (
              <p className="num mt-4 text-[13px] text-muted">
                {group ? `${group.members} ${group.members === 1 ? "pessoa" : "pessoas"} no desafio · ${group.completed} cumpriram hoje` : `${view.kept} palavras cumpridas`}
                {view.streak > 1 && ` · 🔥 ${view.streak} seguidas`}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="As quatro fases">
        {phases.map((p) => (
          <div key={p.name} className={cn("surface rounded-lg p-4", p.current && "border-accent/50")}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-semibold text-ink">
                {p.index + 1}. {p.name}
              </p>
              <span className="num text-[12px] text-muted">
                dias {p.from}–{p.to}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] leading-snug text-muted">{p.text}</p>
            <div className="mt-3 flex gap-1" aria-label={`${p.kept} de ${p.length} palavras cumpridas na fase ${p.name}`}>
              {(view?.days.slice(p.from - 1, p.to) ?? Array.from({ length: p.length }, () => ({ state: "future" as const }))).map((d, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-2 flex-1 rounded-full",
                    d.state === "yes" ? (p.perfect ? "bg-[#f5b544]" : "bg-accent") : d.state === "today" ? "bg-accent/35" : d.state === "future" ? "bg-surface-3" : "bg-ink/15",
                  )}
                />
              ))}
            </div>
            <p className="num mt-2 text-[12px] text-faint">
              {p.perfect ? "Fase perfeita ✨" : view ? `${p.kept} de ${p.length} cumpridas` : `${p.length} dias`}
            </p>
          </div>
        ))}
      </section>

      {view && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={<Share2 size={16} />} onClick={() => setShare(true)}>
            {cardInfo.variant === "forjado" ? "Compartilhar: Forjado" : cardInfo.variant === "fase" ? `Compartilhar: fase ${cardInfo.phaseName}` : "Compartilhar: Eu entrei"}
          </Button>
          <Button variant="secondary" icon={<UserPlus size={16} />} onClick={() => void invite()}>
            Convidar alguém
          </Button>
          <Button variant="ghost" className="ml-auto" icon={<LogOut size={15} />} onClick={() => setLeaving(true)}>
            Sair do desafio
          </Button>
        </div>
      )}

      <ImageShareDialog
        open={share}
        onClose={() => setShare(false)}
        title="Compartilhar o Palavra de Ferro"
        fileBase="forge-palavra-de-ferro"
        depsKey={JSON.stringify(cardInfo)}
        draw={(cv, style) => drawPalavraCard(cv, cardInfo, style)}
      />
      {challenge && (
        <ConfirmDialog
          open={leaving}
          onClose={() => setLeaving(false)}
          title="Sair do Palavra de Ferro?"
          description="Suas palavras deste desafio somem do seu progresso. Dá pra entrar de novo depois."
          confirmLabel="Sair do desafio"
          onConfirm={() => {
            update((d) => leaveChallenge(d, challenge.id));
            if (challengesAvailable) void leaveChallengeRemote(challenge.id).catch(() => {});
            setLeaving(false);
          }}
        />
      )}
    </>
  );
}

const prevDay = (d: string) => {
  const t = new Date(`${d}T12:00:00`);
  t.setDate(t.getDate() - 1);
  return t.toISOString().slice(0, 10);
};

function Step({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent">{icon}</span>
      <span>
        <span className="block text-[15px] font-semibold text-ink">{title}</span>
        <span className="block text-[13.5px] leading-relaxed text-muted">{children}</span>
      </span>
    </li>
  );
}
