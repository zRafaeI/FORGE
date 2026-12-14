"use client";

import { Segmented } from "@/components/ui/form";
import { useForge } from "@/lib/store/forge-store";
import { setAppearance } from "@/lib/store/actions";
import { findPartner } from "@/lib/theme/partners";
import { DEFAULT_APPEARANCE, THEME_IDS, THEMES, type ThemeId, type ThemeMode } from "@/lib/theme/theme";
import { cn } from "@/components/ui/cn";

/** Paletas liberadas para esta conta: todas as abertas, e a da parceira pelo link. */
export function unlockedThemes(data: { appearance?: { theme: ThemeId }; referral?: { partner: string } }): ThemeId[] {
  const set = new Set<ThemeId>(THEME_IDS.filter((id) => !THEMES[id].hidden));
  const partner = findPartner(data.referral?.partner);
  if (partner) set.add(partner.appearance.theme);
  if (data.appearance && THEMES[data.appearance.theme]) set.add(data.appearance.theme);
  return [...set];
}

/** Seção "Aparência" em Ajustes: cor do app (paletas) e modo claro/escuro. */
/** bare: só o conteúdo, sem título e cartão (para usar dentro de um diálogo). */
export function AppearanceSettings({ bare = false }: { bare?: boolean } = {}) {
  const { data, update } = useForge();
  const themes = unlockedThemes(data);
  const current = data.appearance ?? DEFAULT_APPEARANCE;
  const info = THEMES[current.theme];

  function change(next: { theme?: ThemeId; mode?: ThemeMode }) {
    const theme = next.theme ?? current.theme;
    // Ao trocar para um tema com versão clara, começa no automático.
    const mode = next.mode ?? (next.theme && next.theme !== current.theme ? (THEMES[theme].hasLight ? "system" : "dark") : current.mode);
    update((d) => setAppearance(d, { theme, mode }));
  }

  const body = (
      <div className={cn("flex flex-col gap-5", !bare && "surface rounded-lg p-5")}>
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-medium">Cor do app</legend>
          <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-8">
            {themes.map((id) => {
              const t = THEMES[id];
              const on = id === current.theme;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => change({ theme: id })}
                  className="group flex flex-col items-center gap-2 rounded-md py-1 outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "relative flex size-12 items-center justify-center overflow-hidden rounded-full transition-transform duration-200 ease-forge group-active:scale-95",
                      on ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : "ring-1 ring-line",
                    )}
                    style={{ background: `linear-gradient(135deg, ${t.bar.dark} 0 50%, ${t.bar.light} 50% 100%)` }}
                  >
                    <span className="size-6 rounded-full shadow-sm" style={{ background: `linear-gradient(135deg, ${t.swatch.dark} 0 50%, ${t.swatch.light} 50% 100%)` }} />
                  </span>
                  <span className={cn("text-xs", on ? "font-semibold text-ink" : "text-muted")}>
                    {id === "shine" ? "Shine 💖" : id === "teia" ? "Teia 🕸️" : t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
        {info.hasLight ? (
          <Segmented<ThemeMode>
            label="Modo"
            value={current.mode}
            onChange={(mode) => change({ mode })}
            options={[
              { value: "light", label: "Claro" },
              { value: "dark", label: "Escuro" },
              { value: "system", label: "Automático" },
            ]}
          />
        ) : (
          <p className="text-sm text-muted">Este tema é sempre escuro.</p>
        )}
        {info.hasLight && current.mode === "system" && <p className="text-xs text-faint">No automático, o app segue o modo claro ou escuro do seu celular.</p>}
      </div>
  );
  if (bare) return body;
  return (
    <section className="flex flex-col gap-6" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="type-title text-[15px]">
        Aparência
      </h2>
      {body}
    </section>
  );
}
