import { describe, expect, it } from "vitest";
import { barColor, parseAppearance, resolveTheme, THEME_BOOT_SCRIPT } from "./theme";

describe("resolveTheme", () => {
  it("FORGE tem versão escura (padrão) e clara", () => {
    expect(resolveTheme({ mode: "dark" }, false)).toBe("forge");
    expect(resolveTheme({ mode: "light" }, true)).toBe("forge-light");
  });
  it("automático segue o celular", () => {
    expect(resolveTheme({ mode: "system" }, true)).toBe("forge");
    expect(resolveTheme({ mode: "system" }, false)).toBe("forge-light");
  });
  it("cores antigas (paletas que saíram) viram FORGE, mantendo o modo", () => {
    expect(resolveTheme({ theme: "teia", mode: "dark" } as never, false)).toBe("forge");
    expect(resolveTheme({ theme: "shine", mode: "light" } as never, true)).toBe("forge-light");
  });
});

describe("parseAppearance", () => {
  it("guarda só o modo, sempre no FORGE", () => {
    expect(parseAppearance({ theme: "shine", mode: "light" })).toEqual({ theme: "forge", mode: "light" });
  });
  it("modo inválido vira automático", () => {
    expect(parseAppearance({ theme: "forge", mode: "roxo" })).toEqual({ theme: "forge", mode: "system" });
  });
  it("descarta lixo", () => {
    expect(parseAppearance("shine")).toBeNull();
    expect(parseAppearance(null)).toBeNull();
  });
});

describe("script de início", () => {
  it("usa a cor de barra do FORGE claro", () => {
    expect(THEME_BOOT_SCRIPT).toContain(barColor("forge-light"));
    expect(THEME_BOOT_SCRIPT).not.toContain("shine");
  });
});
