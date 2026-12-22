"use client";

import { useEffect, useRef } from "react";

/**
 * Atalhos do ícone do app: a página abre com ?acao=<nome>. Roda a ação uma vez
 * e tira o parâmetro da barra de endereço (voltar ou recarregar não repete).
 */
export function useShortcut(name: string, run: () => void, ready = true) {
  const done = useRef(false);
  const fn = useRef(run);
  fn.current = run;
  useEffect(() => {
    if (!ready || done.current || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("acao") !== name) return;
    done.current = true;
    url.searchParams.delete("acao");
    window.history.replaceState(window.history.state, "", url.pathname + (url.search || "") + url.hash);
    // espera a tela montar antes de abrir diálogos
    window.setTimeout(() => fn.current(), 150);
  }, [name, ready]);
}
