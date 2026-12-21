"use client";

import { useEffect, useState } from "react";
import { useForge } from "@/lib/store/forge-store";
import {
  APPEARANCE_KEY,
  DEFAULT_APPEARANCE,
  applyTheme,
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

/** Mantém o tema da tela igual ao salvo na conta (claro, escuro ou automático). */
export function ThemeSync() {
  const { data, status } = useForge();
  const [systemDark, setSystemDark] = useState(prefersDark);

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
    const a = data.appearance ?? DEFAULT_APPEARANCE;
    applyTheme(resolveTheme(a, systemDark));
    store(APPEARANCE_KEY, isDefaultAppearance(a) ? null : a);
  }, [status, data.appearance, systemDark]);

  return null;
}
