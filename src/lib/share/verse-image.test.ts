import { describe, expect, it } from "vitest";
import { fitText, wrapLines } from "./verse-image";

// Medida falsa: cada caractere vale `size` * 0,5.
const measureAt = (size: number) => (s: string) => s.length * size * 0.5;

describe("wrapLines", () => {
  it("quebra por palavras sem passar da largura", () => {
    const lines = wrapLines("o Senhor é o meu pastor e nada me faltará", 100, measureAt(10));
    expect(lines.join(" ")).toBe("o Senhor é o meu pastor e nada me faltará");
    for (const l of lines) expect(l.length * 5).toBeLessThanOrEqual(100);
  });

  it("mantém palavra maior que a linha sozinha, sem perder texto", () => {
    expect(wrapLines("supercalifragilístico curto", 40, measureAt(10))).toEqual(["supercalifragilístico", "curto"]);
  });

  it("ignora espaços extras", () => {
    expect(wrapLines("  um   dois  ", 1000, measureAt(10))).toEqual(["um dois"]);
  });
});

describe("fitText", () => {
  const opts = { max: 80, min: 30, lineHeight: 1.3 };

  it("texto curto usa o tamanho máximo", () => {
    expect(fitText("Deus é amor.", { width: 900, height: 900 }, measureAt, opts).size).toBe(80);
  });

  it("texto longo diminui até caber na altura", () => {
    const long = "palavra ".repeat(120).trim();
    const { size, lines } = fitText(long, { width: 900, height: 900 }, measureAt, opts);
    expect(size).toBeLessThan(80);
    expect(lines.length * size * 1.3).toBeLessThanOrEqual(900);
  });

  it("nunca fica abaixo do mínimo", () => {
    const huge = "x ".repeat(5000).trim();
    expect(fitText(huge, { width: 300, height: 100 }, measureAt, opts).size).toBe(30);
  });
});
