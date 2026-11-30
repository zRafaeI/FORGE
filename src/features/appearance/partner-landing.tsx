"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Wordmark } from "@/components/layout/logo";
import { findPartner } from "@/lib/theme/partners";
import { PARTNER_KEY, PENDING_KEY, applyTheme, resolveTheme, store } from "@/lib/theme/theme";

/**
 * Link de parceira (forge…/c/<slug>): aplica o tema dela neste aparelho,
 * guarda de onde a pessoa veio e segue para o app (ou para criar a conta).
 */
export function PartnerLanding({ slug }: { slug: string }) {
  const router = useRouter();
  useEffect(() => {
    const partner = findPartner(slug);
    if (partner) {
      store(PENDING_KEY, partner.appearance);
      try {
        localStorage.setItem(PARTNER_KEY, partner.slug);
      } catch {
        /* sem armazenamento */
      }
      applyTheme(resolveTheme(partner.appearance, !!window.matchMedia?.("(prefers-color-scheme: dark)").matches));
    }
    router.replace(partner ? "/entrar" : "/");
  }, [slug, router]);

  return (
    <div className="ambient flex min-h-dvh items-center justify-center" aria-busy="true" aria-label="Abrindo o FORGE">
      <div className="animate-ember">
        <Wordmark />
      </div>
    </div>
  );
}
