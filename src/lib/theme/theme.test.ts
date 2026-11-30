import { describe, expect, it } from "vitest";
import { barColor, parseAppearance, resolveTheme, THEME_BOOT_SCRIPT } from "./theme";
import { findPartner } from "./partners";

describe("resolveTheme", () => {
  it("FORGE é sempre o tema escuro padrão", () => {
    expect(resolveTheme({ theme: "forge", mode: "light" }, false)).toBe("forge");
    expect(resolveTheme({ theme: "forge", mode: "system" }, true)).toBe("forge");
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
  });
});
