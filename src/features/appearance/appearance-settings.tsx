"use client";

import { Segmented } from "@/components/ui/form";
import { useForge } from "@/lib/store/forge-store";
import { setAppearance } from "@/lib/store/actions";
import { DEFAULT_APPEARANCE, type ThemeMode } from "@/lib/theme/theme";
import { cn } from "@/components/ui/cn";

/** Seção "Aparência" em Ajustes: modo claro, escuro ou automático. */
/** bare: só o conteúdo, sem título e cartão (para usar dentro de um diálogo). */
export function AppearanceSettings({ bare = false }: { bare?: boolean } = {}) {
  const { data, update } = useForge();
  const current = data.appearance ?? DEFAULT_APPEARANCE;

  const body = (
    <div className={cn("flex flex-col gap-3", !bare && "surface rounded-lg p-5")}>
      <Segmented<ThemeMode>
        label="Modo"
        value={current.mode}
        onChange={(mode) => update((d) => setAppearance(d, { theme: "forge", mode }))}
        options={[
          { value: "light", label: "Claro" },
          { value: "dark", label: "Escuro" },
          { value: "system", label: "Automático" },
        ]}
      />
      {current.mode === "system" && <p className="text-xs text-faint">No automático, o app segue o modo claro ou escuro do seu celular.</p>}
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
