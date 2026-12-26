"use client";

import { useEffect, useState } from "react";
import { useForge } from "@/lib/store/forge-store";
import { useAuth } from "@/lib/store/auth";
import { palavraChallenge, palavraView, tomorrowHint, type PalavraAnswer } from "@/lib/logic/palavra";
import { setPalavraAnswer, setPromiseFor } from "@/lib/store/actions";
import { challengesAvailable, groupProgress } from "@/lib/challenges/client";
import type { DateKey } from "@/lib/domain/types";
import { useIsAdmin } from "./use-admin";

export function usePalavra(today: DateKey) {
  const { data, update } = useForge();
  const c = palavraChallenge(data, today);
  const view = c ? palavraView(c, data, today) : null;
  return {
    challenge: c,
    view,
    tomorrow: tomorrowHint(c, today),
    answer: (date: DateKey, a: PalavraAnswer) => c && update((d) => setPalavraAnswer(d, c, date, a)),
    setPromise: (date: DateKey, text: string) => update((d) => setPromiseFor(d, date, text)),
  };
}

/** Quantas pessoas estão no desafio e quantas cumpriram hoje (só números, do servidor). */
export function useGroup(id: string | undefined, today: DateKey, refreshKey: unknown) {
  const { user } = useAuth();
  const [group, setGroup] = useState<{ members: number; completed: number } | null>(null);
  useEffect(() => {
    if (!id || !challengesAvailable || !user) return;
    let alive = true;
    const t = setTimeout(() => {
      groupProgress(id, today)
        .then((g) => alive && setGroup(g))
        .catch(() => {});
    }, 1500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id, today, user, refreshKey]);
  return group;
}

/** O que o "Fechar o dia" mostra do Palavra de Ferro. */
export function usePalavraDialog(today: DateKey) {
  const p = usePalavra(today);
  const admin = useIsAdmin();
  const v = p.view;
  if (!admin) return undefined;
  return {
    today:
      v?.phase === "active" && v.day && v.today
        ? { day: v.day, promise: v.today.promise, answer: v.today.answer, onAnswer: (a: PalavraAnswer) => p.answer(today, a) }
        : undefined,
    tomorrow: p.tomorrow ? { day: p.tomorrow.day, phase: p.tomorrow.phase.name, hint: p.tomorrow.phase.hint } : undefined,
  };
}
