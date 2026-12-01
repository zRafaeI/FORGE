"use client";

import { useEffect, useRef, useState } from "react";
import { useForge } from "@/lib/store/forge-store";
import { setAppearance, setReferral } from "@/lib/store/actions";
import {
  APPEARANCE_KEY,
  DEFAULT_APPEARANCE,
  PARTNER_KEY,
  PENDING_KEY,
  applyTheme,
  readStored,
  resolveTheme,
  isDefaultAppearance,
  store,
  type Appearance,
} from "@/lib/theme/theme";

function prefersDark() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
}

/** Aparência em uso: a da conta, ou a deste aparelho enquanto a conta carrega. */
export function useAppearance(): Appearance {
  const { data } = useForge();
  return data.appearance ?? DEFAULT_APPEARANCE;
}

/**
 * Mantém o tema da tela igual ao salvo na conta e salva na conta o que veio de
 * um link de parceira (tema e "veio pela").
 */
export function ThemeSync() {
  const { data, status, update } = useForge();
  const consumed = useRef(false);
  const [systemDark, setSystemDark] = useState(prefersDark);

  // Link de parceira: entra na conta assim que os dados carregam.
  useEffect(() => {
    if (status !== "ready" || consumed.current) return;
    consumed.current = true;
    const pending = readStored(PENDING_KEY);
    let partner: string | null = null;
    try {
      partner = localStorage.getItem(PARTNER_KEY);
    } catch {
      /* sem armazenamento */
    }
    if (!pending && !partner) return;
    update((d) => {
      let next = d;
      if (pending) next = setAppearance(next, pending);
      if (partner) next = setReferral(next, partner, new Date().toISOString());
      return next;
    });
    store(PENDING_KEY, null);
    try {
      localStorage.removeItem(PARTNER_KEY);
    } catch {
      /* sem armazenamento */
    }
  }, [status, update]);

  // Segue o claro/escuro do celular no modo automático.
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Aplica o tema da conta (e guarda neste aparelho para abrir sem piscar).
  useEffect(() => {
    if (status !== "ready") return;
    if (readStored(PENDING_KEY)) return; // o link ainda vai ser salvo
    const a = data.appearance ?? DEFAULT_APPEARANCE;
    applyTheme(resolveTheme(a, systemDark));
    store(APPEARANCE_KEY, isDefaultAppearance(a) ? null : a);
  }, [status, data.appearance, systemDark]);

  return null;
}
