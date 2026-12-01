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
