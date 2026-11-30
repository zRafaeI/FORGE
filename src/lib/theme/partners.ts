import type { Appearance } from "./theme";

/**
 * Parceiras: cada uma tem um link próprio (forge…/c/<slug>) que já abre o app
 * com o tema dela e registra de onde a pessoa veio.
 */
export interface Partner {
  slug: string;
  handle: string;
  appearance: Appearance;
}

export const PARTNERS: Record<string, Partner> = {
  fshinebeauty: { slug: "fshinebeauty", handle: "@fshinebeauty", appearance: { theme: "shine", mode: "light" } },
};

export function findPartner(slug: string | undefined | null): Partner | null {
  if (!slug) return null;
  return PARTNERS[slug.trim().toLowerCase()] ?? null;
}
