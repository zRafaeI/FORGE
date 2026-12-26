import type { Run, StrengthWorkout, TrainingData } from "@/lib/domain/types";
import { formatLongDate } from "@/lib/logic/dates";
import { decodePath, projectPath } from "@/lib/logic/geo";
import { formatClock, formatPace, paceOf, runRecords, topLoad, trainingWeeks, workoutSets, workoutVolume } from "@/lib/logic/training";

/** Imagem da corrida no formato do Stories (1080 × 1920). */
export const CARD_W = 1080;
export const CARD_H = 1920;

export type CardStyle = "fundo" | "transparente";

export interface RunCardInfo {
  date: string;
  km: string;
  time: string;
  pace: string;
  /** Destaque quando a corrida bate um recorde. */
  badge?: string;
  week?: string;
  /** Percurso real (GPS), quando a corrida foi gravada pelo FORGE. */
  path?: string;
}

const num = (v: number, d = 2) => v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: d });

/** Junta o que vai no cartão: data, números, recorde e a semana. */
export function runCardInfo(run: Pick<Run, "date" | "distanceKm" | "durationSec" | "path">, training: TrainingData): RunCardInfo {
  const others = training.runs.filter((r) => !(r.date === run.date && r.distanceKm === run.distanceKm && r.durationSec === run.durationSec));
  let badge: string | undefined;
  if (others.length) {
    const rec = runRecords(others);
    if (rec && run.distanceKm > rec.longest.distanceKm) badge = "Nova maior distância";
    else if (rec?.fastest && run.distanceKm >= 1 && paceOf(run as Run) < paceOf(rec.fastest)) badge = "Novo melhor ritmo";
  }
  const all = others.length === training.runs.length ? [...training.runs, run as Run] : training.runs;
  const w = trainingWeeks({ ...training, runs: all }, run.date, 1)[0];
  const week = w && w.runCount > 1 ? `${num(w.runKm, 1)} km na semana em ${w.runCount} corridas` : undefined;
  return {
    date: formatLongDate(run.date),
    km: num(run.distanceKm),
    time: formatClock(run.durationSec),
    pace: formatPace(paceOf(run as Run)).replace(/\s*\/km$/, ""),
    badge,
    week,
    path: run.path,
  };
}

const C = {
  bg: "#011510",
  accent: "#0CD56F",
  ink: "#eaf6ef",
  muted: "#8fb3a3",
  mark: "#04261D",
  markLine: "#134A38",
};
const FONT = "'Archivo Variable', Archivo, system-ui, sans-serif";

function font(ctx: CanvasRenderingContext2D, weight: number, size: number, stretch: "normal" | "expanded" | "semi-expanded" = "normal") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  try {
    (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = stretch;
  } catch {}
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** O "F" do FORGE, igual ao ícone do app. */
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = s / 32;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  roundRect(ctx, 1.5, 1.5, 29, 29, 8);
  ctx.fillStyle = C.mark;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = C.markLine;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, 19.5);
  ctx.lineTo(24, 19.5);
  ctx.lineTo(21.8, 24);
  ctx.lineTo(10.2, 24);
  ctx.closePath();
  ctx.fillStyle = C.accent;
  ctx.fill();
  roundRect(ctx, 9.5, 9, 13, 6.5, 1.6);
  ctx.fillStyle = C.ink;
  ctx.fill();
  ctx.restore();
}

/** O trajeto de verdade (GPS), encaixado na faixa do cartão. */
function drawRealRoute(ctx: CanvasRenderingContext2D, pts: { lat: number; lng: number }[], transparent: boolean) {
  const box = { x: 110, y: 1245, w: CARD_W - 220, h: 225 };
  const q = projectPath(pts, box.w, box.h, 14).map((p) => ({ x: p.x + box.x, y: p.y + box.y }));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const path = () => {
    ctx.beginPath();
    q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  };
  path();
  ctx.strokeStyle = "rgba(12,213,111,0.2)";
  ctx.lineWidth = 30;
  ctx.stroke();
  path();
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 9;
  if (transparent) {
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 18;
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.arc(q[0].x, q[0].y, 13, 0, Math.PI * 2);
  ctx.fill();
  const e = q[q.length - 1];
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.bg;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Um traçado de percurso, sempre o mesmo para a mesma corrida. */
function drawRoute(ctx: CanvasRenderingContext2D, seed: number, transparent: boolean) {
  let s = seed || 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts: [number, number][] = [];
  let x = 150;
  let y = 1350 + rnd() * 40;
  for (let i = 0; i < 7; i++) {
    pts.push([x, y]);
    x += 110 + rnd() * 30;
    y += (rnd() - 0.5) * 180;
    y = Math.min(1450, Math.max(1265, y));
  }
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1];
      const [cx, cy] = pts[i];
      ctx.quadraticCurveTo(px, py, (px + cx) / 2, (py + cy) / 2);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  };
  path();
  ctx.strokeStyle = "rgba(12,213,111,0.18)";
  ctx.lineWidth = 34;
  ctx.stroke();
  path();
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 10;
  if (transparent) {
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 18;
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  const [sx, sy] = pts[0];
  const [ex, ey] = pts[pts.length - 1];
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.arc(sx, sy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.arc(ex, ey, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.bg;
  ctx.beginPath();
  ctx.arc(ex, ey, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBrand(ctx: CanvasRenderingContext2D, L: number) {
  drawMark(ctx, L, 290, 92);
  font(ctx, 700, 50, "expanded");
  ctx.fillStyle = C.ink;
  ctx.textBaseline = "middle";
  ctx.letterSpacing = "10px";
  ctx.fillText("FORGE", L + 124, 337);
  ctx.letterSpacing = "0px";
  ctx.textBaseline = "alphabetic";
}

function drawStatPanel(
  ctx: CanvasRenderingContext2D,
  transparent: boolean,
  shadow: (on: boolean) => void,
  L: number,
  panelY: number,
  left: [string, string, string | null],
  right: [string, string, string | null],
) {
  // tempo e ritmo: um painel com duas metades, cada número cabe na sua
  const panelX = L;
  const panelW = CARD_W - L * 2;
  const panelH = 230;
  const half = panelW / 2;
  shadow(false);
  roundRect(ctx, panelX, panelY, panelW, panelH, 36);
  ctx.fillStyle = transparent ? "rgba(1,21,16,0.42)" : "rgba(234,246,239,0.045)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = transparent ? "rgba(234,246,239,0.18)" : "rgba(234,246,239,0.09)";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(panelX + half, panelY + 44);
  ctx.lineTo(panelX + half, panelY + panelH - 44);
  ctx.stroke();

  const pad = 52;
  const unitGap = 12;
  const widthAt = (value: string, unit: string | null, vs: number) => {
    font(ctx, 750, vs, "semi-expanded");
    let w = ctx.measureText(value).width;
    if (unit) {
      font(ctx, 600, Math.round(vs * 0.42));
      w += unitGap + ctx.measureText(unit).width;
    }
    return w;
  };
  // mesmo tamanho para os dois números, o maior que couber nas duas metades
  let vs = 100;
  while ((widthAt(left[1], left[2], vs) > half - pad * 2 || widthAt(right[1], right[2], vs) > half - pad * 2) && vs > 56) vs -= 4;
  const stat = (label: string, value: string, unit: string | null, x: number) => {
    font(ctx, 500, 38);
    ctx.fillStyle = transparent ? C.ink : C.muted;
    ctx.fillText(label, x + pad, panelY + 82);
    font(ctx, 750, vs, "semi-expanded");
    ctx.fillStyle = C.ink;
    const baseY = panelY + 82 + 28 + vs * 0.86;
    ctx.fillText(value, x + pad, baseY);
    if (unit) {
      const vw = ctx.measureText(value).width;
      font(ctx, 600, Math.round(vs * 0.42));
      ctx.fillStyle = C.accent;
      ctx.fillText(unit, x + pad + vw + unitGap, baseY);
    }
  };
  stat(left[0], left[1], left[2], panelX);
  stat(right[0], right[1], right[2], panelX + half);
  shadow(true);

}

async function setupCard(canvas: HTMLCanvasElement, style: CardStyle) {
  try {
    await Promise.all([
      document.fonts.load(`800 100px 'Archivo Variable'`),
      document.fonts.load(`500 40px 'Archivo Variable'`),
    ]);
  } catch {}
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const transparent = style === "transparente";
  ctx.clearRect(0, 0, CARD_W, CARD_H);

  if (!transparent) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    const g1 = ctx.createRadialGradient(CARD_W, 0, 0, CARD_W, 0, 1100);
    g1.addColorStop(0, "rgba(12,213,111,0.26)");
    g1.addColorStop(1, "rgba(12,213,111,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    const g2 = ctx.createRadialGradient(0, CARD_H, 0, 0, CARD_H, 900);
    g2.addColorStop(0, "rgba(12,213,111,0.12)");
    g2.addColorStop(1, "rgba(12,213,111,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    // curvas de nível, bem fracas
    ctx.strokeStyle = "rgba(234,246,239,0.045)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(CARD_W * 0.86, 1700, 260 + i * 120, 170 + i * 85, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const shadow = (on: boolean) => {
    ctx.shadowColor = on && transparent ? "rgba(0,0,0,0.55)" : "transparent";
    ctx.shadowBlur = on && transparent ? 24 : 0;
    ctx.shadowOffsetY = on && transparent ? 4 : 0;
  };
  shadow(true);
  return { ctx, transparent, shadow };
}

export async function drawRunCard(canvas: HTMLCanvasElement, info: RunCardInfo, style: CardStyle, seed: number) {
  const setup = await setupCard(canvas, style);
  if (!setup) return;
  const { ctx, transparent, shadow } = setup;
  const L = 110;

  drawBrand(ctx, L);

  // data
  ctx.textBaseline = "alphabetic";
  font(ctx, 500, 44);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText(`Corrida · ${info.date}`, L, 560);

  // distância
  let size = 330;
  font(ctx, 800, size, "expanded");
  while (ctx.measureText(info.km).width > CARD_W - L * 2 - 190 && size > 180) {
    size -= 10;
    font(ctx, 800, size, "expanded");
  }
  ctx.fillStyle = C.ink;
  ctx.fillText(info.km, L - 8, 560 + size * 0.95);
  const kmW = ctx.measureText(info.km).width;
  font(ctx, 700, 110, "expanded");
  ctx.fillStyle = C.accent;
  ctx.fillText("km", L + kmW + 22, 560 + size * 0.95);

  drawStatPanel(ctx, transparent, shadow, L, 985, ["Tempo", info.time, null], ["Ritmo", info.pace, "/km"]);

  // percurso
  shadow(false);
  if (info.path && decodePath(info.path).length > 1) drawRealRoute(ctx, decodePath(info.path), transparent);
  else drawRoute(ctx, seed, transparent);
  shadow(true);

  // recorde e semana
  let y = 1560;
  if (info.badge) {
    font(ctx, 700, 46);
    const text = `🔥 ${info.badge}`;
    const w = ctx.measureText(text).width + 72;
    shadow(false);
    roundRect(ctx, L, y - 62, w, 92, 46);
    ctx.fillStyle = C.accent;
    ctx.fill();
    ctx.fillStyle = C.bg;
    ctx.fillText(text, L + 36, y);
    shadow(true);
    y += 96;
  }
  if (info.week) {
    font(ctx, 500, 42);
    ctx.fillStyle = C.ink;
    ctx.fillText(info.week, L, y);
    y += 70;
  }
  font(ctx, 500, 40);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText("Disciplina se forja todo dia.", L, 1745);
}

export function canvasToFile(canvas: HTMLCanvasElement, name: string): Promise<File | null> {
  return new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b ? new File([b], name, { type: "image/png" }) : null), "image/png"),
  );
}

/* ---------- Treino de musculação ---------- */

export interface WorkoutCardInfo {
  date: string;
  title: string;
  first: [string, string, string | null];
  second: [string, string];
  exercises: { name: string; detail: string; pr: boolean }[];
  more: number;
  badge?: string;
}

export function workoutCardInfo(w: StrengthWorkout, prs: { name: string; kg: number }[] = []): WorkoutCardInfo {
  const prNames = new Set(prs.map((p) => p.name.toLocaleLowerCase("pt-BR")));
  const vol = workoutVolume(w);
  const sets = workoutSets(w);
  const shown = w.exercises.slice(0, 5);
  return {
    date: formatLongDate(w.date),
    title: w.title,
    first: vol ? ["Volume", num(vol, 0), "kg"] : ["Exercícios", String(w.exercises.length), null],
    second: w.durationMin ? ["Duração", formatDurationShort(w.durationMin)] : ["Séries", String(sets)],
    exercises: shown.map((e) => {
      const top = topLoad(e.sets);
      const reps = e.sets.length ? e.sets[0].reps : 0;
      return {
        name: e.name.trim(),
        detail: `${e.sets.length}×${reps}${top ? ` · ${num(top, 1)} kg` : ""}`,
        pr: prNames.has(e.name.trim().toLocaleLowerCase("pt-BR")),
      };
    }),
    more: Math.max(0, w.exercises.length - shown.length),
    badge: prs.length ? (prs.length === 1 ? `Recorde no ${prs[0].name}` : `${prs.length} recordes de carga`) : undefined,
  };
}

const formatDurationShort = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`);

export async function drawWorkoutCard(canvas: HTMLCanvasElement, info: WorkoutCardInfo, style: CardStyle) {
  const setup = await setupCard(canvas, style);
  if (!setup) return;
  const { ctx, transparent, shadow } = setup;
  const L = 110;
  const R = CARD_W - L;
  drawBrand(ctx, L);

  font(ctx, 500, 44);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText(`Musculação · ${info.date}`, L, 560);

  // título em até duas linhas
  let size = 128;
  const lines = (sz: number) => {
    font(ctx, 800, sz, "expanded");
    const words = info.title.split(/\s+/);
    const out: string[] = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(t).width > R - L && cur) {
        out.push(cur);
        cur = w;
      } else cur = t;
    }
    if (cur) out.push(cur);
    return out;
  };
  let ls = lines(size);
  while ((ls.length > 2 || ls.some((l) => ctx.measureText(l).width > R - L)) && size > 70) {
    size -= 6;
    ls = lines(size);
  }
  ctx.fillStyle = C.ink;
  ls.slice(0, 2).forEach((l, i) => ctx.fillText(l, L - 4, 590 + size * 0.95 + size * 1.04 * i));
  const titleBottom = 590 + size * 0.95 + size * 1.04 * (Math.min(ls.length, 2) - 1);

  const panelY = Math.max(titleBottom + 70, 850);
  drawStatPanel(ctx, transparent, shadow, L, panelY, info.first, [info.second[0], info.second[1], null]);

  // exercícios
  let y = panelY + 230 + 100;
  shadow(true);
  for (const e of info.exercises) {
    font(ctx, 600, 44);
    ctx.fillStyle = C.ink;
    let name = e.name;
    const maxName = R - L - 300;
    while (ctx.measureText(name).width > maxName && name.length > 4) name = name.slice(0, -2);
    if (name !== e.name) name = `${name.trimEnd()}…`;
    ctx.fillText(name, L, y);
    if (e.pr) {
      const w = ctx.measureText(name).width;
      ctx.fillText(" 🔥", L + w, y);
    }
    font(ctx, 600, 40, "semi-expanded");
    ctx.fillStyle = e.pr ? C.accent : transparent ? C.ink : C.muted;
    ctx.textAlign = "right";
    ctx.fillText(e.detail, R, y);
    ctx.textAlign = "left";
    y += 26;
    shadow(false);
    ctx.fillStyle = transparent ? "rgba(234,246,239,0.25)" : "rgba(234,246,239,0.08)";
    ctx.fillRect(L, y, R - L, 2);
    shadow(true);
    y += 68;
  }
  if (info.more) {
    font(ctx, 500, 38);
    ctx.fillStyle = transparent ? C.ink : C.muted;
    ctx.fillText(`+ ${info.more} ${info.more === 1 ? "exercício" : "exercícios"}`, L, y);
    y += 70;
  }

  if (info.badge && y < 1640) {
    font(ctx, 700, 46);
    const text = `🔥 ${info.badge}`;
    let t = text;
    while (ctx.measureText(t).width > R - L - 72 && t.length > 8) t = t.slice(0, -2);
    if (t !== text) t = `${t.trimEnd()}…`;
    const w = ctx.measureText(t).width + 72;
    shadow(false);
    roundRect(ctx, L, y - 20, w, 92, 46);
    ctx.fillStyle = C.accent;
    ctx.fill();
    ctx.fillStyle = C.bg;
    ctx.fillText(t, L + 36, y + 42);
    shadow(true);
  }

  font(ctx, 500, 40);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText("Disciplina se forja todo dia.", L, 1745);
}

/* ---------- Resumo da semana ---------- */

export interface WeekCardInfo {
  range: string;
  score: number | null;
  days: { label: string; score: number | null; closed: boolean }[];
  stats: [string, string][];
  streak: number;
}

export async function drawWeekCard(canvas: HTMLCanvasElement, info: WeekCardInfo, style: CardStyle) {
  const setup = await setupCard(canvas, style);
  if (!setup) return;
  const { ctx, transparent, shadow } = setup;
  const L = 110;
  const R = CARD_W - L;
  drawBrand(ctx, L);

  font(ctx, 500, 44);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText(`Minha semana · ${info.range}`, L, 560);

  // nota média grande
  font(ctx, 800, 300, "expanded");
  ctx.fillStyle = C.ink;
  const big = info.score === null ? "—" : `${Math.round(info.score * 100)}`;
  ctx.fillText(big, L - 8, 560 + 290);
  const bw = ctx.measureText(big).width;
  font(ctx, 700, 110, "expanded");
  ctx.fillStyle = C.accent;
  ctx.fillText("%", L + bw + 16, 560 + 290);
  font(ctx, 500, 40);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText("nota média do dia (rotina, treino, refeições e água)", L, 560 + 360);

  // barras dos 7 dias
  const top = 1010;
  const h = 300;
  const n = info.days.length;
  const gap = 22;
  const w = (R - L - gap * (n - 1)) / n;
  info.days.forEach((d, i) => {
    const x = L + i * (w + gap);
    shadow(false);
    roundRect(ctx, x, top, w, h, 22);
    ctx.fillStyle = transparent ? "rgba(1,21,16,0.35)" : "rgba(234,246,239,0.06)";
    ctx.fill();
    const v = d.score ?? 0;
    if (v > 0) {
      const bh = Math.max(24, h * v);
      const g = ctx.createLinearGradient(0, top + h - bh, 0, top + h);
      g.addColorStop(0, C.accent);
      g.addColorStop(1, "#0a8f4f");
      roundRect(ctx, x, top + h - bh, w, bh, 22);
      ctx.fillStyle = g;
      ctx.fill();
    }
    shadow(true);
    font(ctx, 600, 36);
    ctx.fillStyle = transparent ? C.ink : C.muted;
    ctx.textAlign = "center";
    ctx.fillText(d.label, x + w / 2, top + h + 56);
    if (d.closed) ctx.fillText("🔥", x + w / 2, top + h + 112);
    ctx.textAlign = "left";
  });

  drawStatPanel(ctx, transparent, shadow, L, 1430, [info.stats[0][0], info.stats[0][1], null], [info.stats[1][0], info.stats[1][1], null]);

  font(ctx, 600, 44);
  ctx.fillStyle = C.ink;
  ctx.fillText(`${info.stats[2][1]} ${info.stats[2][0]}${info.streak ? ` · 🔥 ${info.streak} seguidos` : ""}`, L, 1745);
}

/* ---------- Palavra de Ferro ---------- */

export interface PalavraCardInfo {
  variant: "entrei" | "fase" | "forjado";
  /** Palavras cumpridas e total de dias. */
  kept: number;
  days: number;
  /** Por fase: cumpridas / tamanho. */
  phases: { name: string; kept: number; length: number }[];
  phaseName?: string;
  startLabel: string;
}

export async function drawPalavraCard(canvas: HTMLCanvasElement, info: PalavraCardInfo, style: CardStyle) {
  const setup = await setupCard(canvas, style);
  if (!setup) return;
  const { ctx, transparent, shadow } = setup;
  const L = 110;
  drawBrand(ctx, L);
  const cx = CARD_W / 2;
  const cy = 860;
  const r = 300;
  const total = info.days;
  let start = -90;
  const gap = 7;
  info.phases.forEach((p) => {
    const span = (p.length / total) * 360;
    const a0 = ((start + gap / 2) * Math.PI) / 180;
    const a1 = ((start + span - gap / 2) * Math.PI) / 180;
    shadow(false);
    ctx.lineCap = "round";
    ctx.lineWidth = 46;
    ctx.strokeStyle = transparent ? "rgba(1,21,16,0.35)" : "rgba(234,246,239,0.08)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.stroke();
    const frac = info.variant === "entrei" ? 0 : p.kept / p.length;
    if (frac > 0) {
      const perfect = p.kept === p.length;
      ctx.strokeStyle = perfect ? "#f5b544" : C.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * frac);
      ctx.stroke();
    }
    shadow(true);
    start += span;
  });
  ctx.textAlign = "center";
  if (info.variant === "forjado") {
    const g = ctx.createRadialGradient(cx - 50, cy - 60, 10, cx, cy, 170);
    g.addColorStop(0, "#ffe08a");
    g.addColorStop(0.55, "#f5b544");
    g.addColorStop(1, "#c98314");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 165, 0, Math.PI * 2);
    ctx.fill();
    font(ctx, 800, 120, "expanded");
    ctx.fillStyle = "#5a3300";
    ctx.fillText(`${info.kept}`, cx, cy + 42);
  } else {
    font(ctx, 800, info.variant === "entrei" ? 170 : 230, "expanded");
    ctx.fillStyle = C.ink;
    ctx.fillText(info.variant === "entrei" ? `${info.days}` : `${info.kept}`, cx, cy + 70);
    font(ctx, 500, 40);
    ctx.fillStyle = transparent ? C.ink : C.muted;
    ctx.fillText(info.variant === "entrei" ? "dias" : info.kept === 1 ? "palavra cumprida" : "palavras cumpridas", cx, cy + 140);
  }
  ctx.textAlign = "left";

  const head = info.variant === "entrei" ? "Eu entrei no desafio" : info.variant === "fase" ? `Fase ${info.phaseName} concluída` : "Eu completei";
  font(ctx, 500, 44);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText(head, L, 1330);
  font(ctx, 800, 118, "expanded");
  ctx.fillStyle = C.ink;
  ctx.fillText("Palavra", L - 6, 1460);
  ctx.fillText("de Ferro", L - 6, 1580);
  font(ctx, 500, 44);
  ctx.fillStyle = C.accent;
  const line =
    info.variant === "forjado"
      ? `Forjado. Cumpri ${info.kept} ${info.kept === 1 ? "promessa" : "promessas"} comigo mesmo.`
      : info.variant === "fase"
        ? `${info.kept} de ${info.days} palavras cumpridas até aqui.`
        : `${info.days} dias cumprindo a palavra comigo mesmo. Bora junto?`;
  // quebra em até 2 linhas
  const words = line.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > CARD_W - L * 2 && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  lines.push(cur);
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, L, 1660 + i * 58));
  font(ctx, 500, 36);
  ctx.fillStyle = transparent ? C.ink : C.muted;
  ctx.fillText(info.variant === "entrei" ? `Começa ${info.startLabel}.` : "Tudo começa e termina na sua mente.", L, lines.length > 1 ? 1800 : 1760);
}
