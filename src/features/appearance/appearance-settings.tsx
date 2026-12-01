"use client";

import { Segmented } from "@/components/ui/form";
import { useForge } from "@/lib/store/forge-store";
import { setAppearance } from "@/lib/store/actions";
import { findPartner } from "@/lib/theme/partners";
import { DEFAULT_APPEARANCE, THEMES, type ThemeId, type ThemeMode } from "@/lib/theme/theme";

/** Temas liberados para esta conta: FORGE sempre, e o da parceira pelo link. */
export function unlockedThemes(data: { appearance?: { theme: ThemeId }; referral?: { partner: string } }): ThemeId[] {
  const set = new Set<ThemeId>(["forge"]);
  const partner = findPartner(data.referral?.partner);
  if (partner) set.add(partner.appearance.theme);
  if (data.appearance) set.add(data.appearance.theme);
  return [...set];
}

/** Seção "Aparência" em Ajustes: claro/escuro para todos; troca de tema só com tema de parceira liberado. */
export function AppearanceSettings() {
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

  return (
    <section className="flex flex-col gap-6" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="type-title text-[15px]">
        Aparência
      </h2>
      <div className="surface flex flex-col gap-5 rounded-lg p-5">
        {themes.length > 1 && (
        <Segmented<ThemeId>
          label="Tema"
          value={current.theme}
          onChange={(theme) => change({ theme })}
          options={themes.map((id) => ({ value: id, label: id === "shine" ? "Shine 💖" : THEMES[id].label }))}
        />
        )}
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
    </section>
  );
}
