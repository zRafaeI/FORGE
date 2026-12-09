"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Wordmark } from "@/components/layout/logo";
import { PENDING_KEY, THEMES, applyTheme, isThemeId, resolveTheme, store } from "@/lib/theme/theme";

/** Temas escondidos que abrem por link (forge…/tema/<id>). O Shine só abre pelo link da parceira. */
export const LINK_THEMES = ["teia"] as const;

/**
 * Link de tema escondido: aplica neste aparelho e salva na conta quando ela
 * carregar (mesmo caminho do link de parceira), depois segue para o app.
 */
export function ThemeLink({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => {
    const key = id.trim().toLowerCase();
    if (isThemeId(key) && (LINK_THEMES as readonly string[]).includes(key)) {
      const a = { theme: key, mode: THEMES[key].hasLight ? ("system" as const) : ("dark" as const) };
      store(PENDING_KEY, a);
      applyTheme(resolveTheme(a, !!window.matchMedia?.("(prefers-color-scheme: dark)").matches));
    }
    router.replace("/");
  }, [id, router]);

  return (
    <div className="ambient flex min-h-dvh items-center justify-center" aria-busy="true" aria-label="Abrindo o FORGE">
      <div className="animate-ember">
        <Wordmark />
      </div>
    </div>
  );
}
