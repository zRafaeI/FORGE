import { describe, expect, it } from "vitest";
import { barColor, parseAppearance, resolveTheme, THEME_BOOT_SCRIPT } from "./theme";
import { findPartner } from "./partners";

describe("resolveTheme", () => {
  it("FORGE tem versão escura (padrão) e clara", () => {
    expect(resolveTheme({ theme: "forge", mode: "dark" }, false)).toBe("forge");
    expect(resolveTheme({ theme: "forge", mode: "light" }, true)).toBe("forge-light");
    expect(resolveTheme({ theme: "forge", mode: "system" }, true)).toBe("forge");
    expect(resolveTheme({ theme: "forge", mode: "system" }, false)).toBe("forge-light");
  });
  it("Shine segue a escolha da pessoa", () => {
    expect(resolveTheme({ theme: "shine", mode: "light" }, true)).toBe("shine-light");
    expect(resolveTheme({ theme: "shine", mode: "dark" }, false)).toBe("shine-dark");
  });
  it("Shine automático segue o celular", () => {
    expect(resolveTheme({ theme: "shine", mode: "system" }, true)).toBe("shine-dark");
    expect(resolveTheme({ theme: "shine", mode: "system" }, false)).toBe("shine-light");
  });
});

describe("parseAppearance", () => {
  it("aceita o formato certo", () => {
    expect(parseAppearance({ theme: "shine", mode: "dark" })).toEqual({ theme: "shine", mode: "dark" });
  });
  it("modo inválido vira automático", () => {
    expect(parseAppearance({ theme: "shine", mode: "roxo" })).toEqual({ theme: "shine", mode: "system" });
  });
  it("descarta tema desconhecido e lixo", () => {
    expect(parseAppearance({ theme: "neon" })).toBeNull();
    expect(parseAppearance("shine")).toBeNull();
    expect(parseAppearance(null)).toBeNull();
  });
});

describe("parceiras", () => {
  it("encontra pelo link, sem diferenciar maiúsculas", () => {
    expect(findPartner("FShineBeauty")?.appearance.theme).toBe("shine");
    expect(findPartner("ninguem")).toBeNull();
  });
});

describe("script de início", () => {
  it("usa as mesmas cores de barra do tema", () => {
    expect(THEME_BOOT_SCRIPT).toContain(barColor("shine-dark"));
    expect(THEME_BOOT_SCRIPT).toContain(barColor("shine-light"));
    expect(THEME_BOOT_SCRIPT).toContain(barColor("forge-light"));
  });
});

import { moodFor } from "@/features/appearance/mascot";

describe("humor da mascote", () => {
  const base = { wake: "06:00", sleep: "22:00" };
  it("dia fechado deixa feliz, a qualquer hora", () => {
    expect(moodFor({ ...base, complete: true, nowMin: 23 * 60 })).toBe("feliz");
  });
  it("dorme depois do horário de dormir e antes de acordar", () => {
    expect(moodFor({ ...base, complete: false, nowMin: 22 * 60 + 30 })).toBe("sono");
    expect(moodFor({ ...base, complete: false, nowMin: 3 * 60 })).toBe("sono");
    expect(moodFor({ ...base, complete: false, nowMin: 12 * 60 })).toBe("oi");
  });
  it("funciona para quem dorme depois da meia-noite", () => {
    const tarde = { wake: "09:00", sleep: "01:00" };
    expect(moodFor({ ...tarde, complete: false, nowMin: 23 * 60 })).toBe("oi");
    expect(moodFor({ ...tarde, complete: false, nowMin: 2 * 60 })).toBe("sono");
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { THEME_IDS, THEMES } from "./theme";
import { unlockedThemes } from "@/features/appearance/appearance-settings";

describe("paletas", () => {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  const tokens = (sel: string) => {
    const i = css.indexOf(`html[data-theme="${sel}"]`);
    const block = css.slice(i, css.indexOf("}", i));
    return Object.fromEntries([...block.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
  };
  const lum = (h: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => p - q);
    return (y + 0.05) / (x + 0.05);
  };
  const palettes = THEME_IDS.filter((id) => !THEMES[id].hidden && id !== "forge");

  it("cada paleta tem versão clara e escura com todos os tokens", () => {
    for (const id of palettes)
      for (const v of ["light", "dark"]) {
        const t = tokens(`${id}-${v}`);
        expect(Object.keys(t).length, `${id}-${v}`).toBeGreaterThanOrEqual(26);
        expect(t.bg).toBe(v === "light" ? THEMES[id].bar.light : THEMES[id].bar.dark);
        expect(t.accent).toBe(v === "light" ? THEMES[id].swatch.light : THEMES[id].swatch.dark);
      }
  });
  it("texto e botões passam de 4,5:1 em todas as paletas", () => {
    for (const id of palettes)
      for (const v of ["light", "dark"]) {
        const t = tokens(`${id}-${v}`);
        for (const [a, b] of [["ink", "bg"], ["muted", "bg"], ["faint", "bg"], ["accent", "bg"], ["on-accent", "accent"], ["on-accent", "accent-hi"], ["on-accent", "accent-lo"]])
          expect(contrast(t[a], t[b]), `${id}-${v} ${a}/${b}`).toBeGreaterThanOrEqual(4.5);
      }
  });
  it("resolve claro, escuro e automático", () => {
    expect(resolveTheme({ theme: "oceano", mode: "dark" }, false)).toBe("oceano-dark");
    expect(resolveTheme({ theme: "oceano", mode: "system" }, false)).toBe("oceano-light");
    expect(barColor("rubi-dark")).toBe(THEMES.rubi.bar.dark);
    expect(parseAppearance({ theme: "grafite", mode: "light" })).toEqual({ theme: "grafite", mode: "light" });
  });
  it("todos veem as paletas abertas; Shine só com o link da parceira", () => {
    const open = unlockedThemes({});
    expect(open).toEqual(expect.arrayContaining(["forge", ...palettes]));
    expect(open).not.toContain("shine");
    expect(unlockedThemes({ referral: { partner: "fshinebeauty" } })).toContain("shine");
  });
  it("script de início aplica a paleta salva", () => {
    const attrs: Record<string, string> = {};
    const store: Record<string, string> = { "forge:appearance": JSON.stringify({ theme: "ametista", mode: "dark" }) };
    const g = {
      localStorage: { getItem: (k: string) => store[k] ?? null },
      window: { matchMedia: () => ({ matches: false }) },
      document: { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v), style: {} }, querySelectorAll: () => [] },
    };
    new Function("localStorage", "window", "document", THEME_BOOT_SCRIPT)(g.localStorage, g.window, g.document);
    expect(attrs["data-theme"]).toBe("ametista-dark");
  });
});

describe("tema Teia", () => {
  it("fica escondido e é sempre escuro", () => {
    expect(unlockedThemes({})).not.toContain("teia");
    expect(unlockedThemes({ appearance: { theme: "teia" } })).toContain("teia");
    expect(resolveTheme({ theme: "teia", mode: "light" }, false)).toBe("teia-dark");
  });
  it("tema desconhecido cai no FORGE em vez de quebrar", () => {
    expect(resolveTheme({ theme: "neon" as never, mode: "dark" }, false)).toBe("forge");
  });
});
