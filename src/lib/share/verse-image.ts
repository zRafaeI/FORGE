/**
 * Imagem do versículo para compartilhar (WhatsApp, Instagram…).
 *
 * Tudo é desenhado em <canvas> no próprio aparelho: nada é enviado a servidores.
 * A parte de layout (quebra de linhas e tamanho da fonte) é pura e testável;
 * o desenho usa a fonte do app (Archivo) já carregada na página.
 */

export type ShareFormat = "story" | "square";

export const SHARE_SIZES: Record<ShareFormat, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 },
  square: { w: 1080, h: 1080 },
};

const FONT = '"Archivo Variable", "Archivo", system-ui, sans-serif';
const COLORS = { bg: "#011510", ink: "#EAF6EF", muted: "#8FB3A3", faint: "#77A28D", accent: "#0CD56F", markBg: "#04261D", markLine: "#134A38" };

/** Quebra o texto em linhas que cabem em `maxWidth`, palavra por palavra. */
export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && measure(next) > maxWidth) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Maior tamanho de fonte (entre `min` e `max`) em que o texto cabe na caixa.
 * `measureAt(size)` devolve a função de medida para aquele tamanho.
 */
export function fitText(
  text: string,
  box: { width: number; height: number },
  measureAt: (size: number) => (s: string) => number,
  { max, min, lineHeight }: { max: number; min: number; lineHeight: number },
): { size: number; lines: string[] } {
  for (let size = max; size > min; size -= 2) {
    const lines = wrapLines(text, box.width, measureAt(size));
    if (lines.length * size * lineHeight <= box.height) return { size, lines };
  }
  return { size: min, lines: wrapLines(text, box.width, measureAt(min)) };
}

function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = s / 32;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, 29, 29, 8);
  ctx.fillStyle = COLORS.markBg;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = COLORS.markLine;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, 19.5);
  ctx.lineTo(24, 19.5);
  ctx.lineTo(21.8, 24);
  ctx.lineTo(10.2, 24);
  ctx.closePath();
  ctx.fillStyle = COLORS.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(9.5, 9, 13, 6.5, 1.6);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();
  ctx.restore();
}

/** Texto com espaçamento entre letras (letterSpacing ainda não existe em todo navegador). */
function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number) {
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + gap;
  }
  return cx - gap;
}

export interface VerseCard {
  text: string;
  reference: string;
  label: string;
  source: string;
  site: string;
}

/** Desenha o cartão do versículo no contexto (tamanho conforme o formato). */
export function drawVerseCard(ctx: CanvasRenderingContext2D, card: VerseCard, format: ShareFormat) {
  const { w, h } = SHARE_SIZES[format];
  const story = format === "story";
  const pad = story ? 96 : 84;

  // Fundo: verde-escuro do app com um brilho suave.
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);
  const g1 = ctx.createRadialGradient(w * 0.25, h * 0.22, 0, w * 0.25, h * 0.22, w * 0.85);
  g1.addColorStop(0, "rgba(12,213,111,0.22)");
  g1.addColorStop(1, "rgba(12,213,111,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);
  const g2 = ctx.createRadialGradient(w * 0.85, h * 0.9, 0, w * 0.85, h * 0.9, w * 0.7);
  g2.addColorStop(0, "rgba(253,190,154,0.08)");
  g2.addColorStop(1, "rgba(253,190,154,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // Cabeçalho: marca + FORGE.
  const top = story ? 210 : pad;
  const markSize = story ? 64 : 56;
  drawMark(ctx, pad, top, markSize);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `680 ${story ? 34 : 30}px ${FONT}`;
  spaced(ctx, "FORGE", pad + markSize + 22, top + markSize / 2 + (story ? 12 : 11), story ? 7 : 6);

  // Rótulo logo abaixo da marca.
  const labelY = top + markSize + (story ? 110 : 80);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `560 ${story ? 34 : 30}px ${FONT}`;
  ctx.fillText(card.label, pad, labelY);

  // Rodapé (de baixo para cima).
  const bottom = h - (story ? 230 : pad);
  ctx.font = `500 ${story ? 26 : 22}px ${FONT}`;
  ctx.fillStyle = COLORS.faint;
  ctx.fillText(card.source, pad, bottom);
  ctx.font = `620 ${story ? 34 : 28}px ${FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(card.site, pad, bottom - (story ? 52 : 42));

  // Bloco central: aspas + versículo + referência, centralizado na área livre.
  const areaTop = labelY + (story ? 70 : 40);
  const areaBottom = bottom - (story ? 130 : 110);
  const quoteH = story ? 120 : 84;
  const refH = story ? 130 : 96;
  const lineHeight = 1.34;
  const { size, lines } = fitText(
    card.text,
    { width: w - pad * 2, height: areaBottom - areaTop - quoteH - refH },
    (s) => {
      ctx.font = `480 ${s}px ${FONT}`;
      return (t) => ctx.measureText(t).width;
    },
    story ? { max: 76, min: 40, lineHeight } : { max: 60, min: 30, lineHeight },
  );
  const textH = (lines.length - 1) * size * lineHeight + size;
  const blockH = quoteH + textH + refH;
  let y = areaTop + Math.max(0, (areaBottom - areaTop - blockH) / 2);

  ctx.fillStyle = COLORS.accent;
  ctx.font = `700 ${story ? 200 : 150}px ${FONT}`;
  ctx.fillText("“", pad - 8, y + (story ? 150 : 112));
  y += quoteH;

  ctx.font = `480 ${size}px ${FONT}`;
  ctx.fillStyle = COLORS.ink;
  y += size;
  for (const line of lines) {
    ctx.fillText(line, pad, y);
    y += size * lineHeight;
  }
  y -= size * lineHeight;

  ctx.fillStyle = COLORS.accent;
  ctx.font = `680 ${story ? 46 : 38}px ${FONT}`;
  ctx.fillText(card.reference, pad, y + refH - (story ? 30 : 24));
}

/** Gera o PNG do cartão. Espera a fonte do app para o texto sair igual ao da tela. */
export async function renderVerseImage(card: VerseCard, format: ShareFormat): Promise<Blob> {
  const { w, h } = SHARE_SIZES[format];
  try {
    await Promise.all([
      document.fonts.load(`480 60px ${FONT}`),
      document.fonts.load(`680 40px ${FONT}`),
      document.fonts.load(`560 30px ${FONT}`),
    ]);
  } catch {
    /* segue com a fonte do sistema */
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");
  drawVerseCard(ctx, card, format);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("falha ao gerar imagem"))), "image/png"));
}
