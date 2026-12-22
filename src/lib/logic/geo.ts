/** Geografia da corrida: distância entre pontos, filtro do GPS, parciais por km e o traçado compactado. */

export interface TrackPoint {
  lat: number;
  lng: number;
  /** Momento (ms) em tempo de corrida, já descontando pausas. */
  t: number;
  acc?: number;
}

const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;

/** Distância em metros entre dois pontos (haversine). */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Precisão máxima aceita (m) e velocidade máxima plausível correndo (m/s, ~36 km/h). */
export const MAX_ACCURACY_M = 35;
export const MAX_SPEED_MS = 10;
/** Distância mínima entre pontos guardados, para o GPS parado não somar "tremidas". */
export const MIN_STEP_M = 4;

/**
 * Decide se um ponto novo do GPS entra no percurso: precisão ruim, salto impossível
 * ou passo pequeno demais são descartados.
 */
export function acceptPoint(prev: TrackPoint | undefined, p: TrackPoint): boolean {
  if (p.acc !== undefined && p.acc > MAX_ACCURACY_M) return false;
  if (!prev) return true;
  const d = distanceM(prev, p);
  if (d < MIN_STEP_M) return false;
  const dt = (p.t - prev.t) / 1000;
  if (dt <= 0) return false;
  return d / dt <= MAX_SPEED_MS;
}

export function trackDistanceM(pts: TrackPoint[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += distanceM(pts[i - 1], pts[i]);
  return d;
}

/** Tempo (s) de cada km completo, interpolando o instante em que o km fechou. */
export function splitsFrom(pts: TrackPoint[]): number[] {
  const out: number[] = [];
  let acc = 0;
  let next = 1000;
  let lastT = pts[0]?.t ?? 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = distanceM(pts[i - 1], pts[i]);
    while (acc + seg >= next) {
      const k = (next - acc) / seg;
      const t = pts[i - 1].t + k * (pts[i].t - pts[i - 1].t);
      out.push(Math.round((t - lastT) / 1000));
      lastT = t;
      next += 1000;
    }
    acc += seg;
  }
  return out;
}

/* Algoritmo de polyline (Google), precisão 5 casas: ~1 m, poucos bytes por ponto. */
function enc(v: number): string {
  let n = v < 0 ? ~(v << 1) : v << 1;
  let s = "";
  while (n >= 0x20) {
    s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
    n >>= 5;
  }
  return s + String.fromCharCode(n + 63);
}

export function encodePath(pts: { lat: number; lng: number }[]): string {
  let la = 0;
  let ln = 0;
  let s = "";
  for (const p of pts) {
    const a = Math.round(p.lat * 1e5);
    const b = Math.round(p.lng * 1e5);
    s += enc(a - la) + enc(b - ln);
    la = a;
    ln = b;
  }
  return s;
}

export function decodePath(s: string): { lat: number; lng: number }[] {
  const out: { lat: number; lng: number }[] = [];
  let i = 0;
  let la = 0;
  let ln = 0;
  const next = () => {
    let shift = 0;
    let res = 0;
    let b: number;
    do {
      b = s.charCodeAt(i++) - 63;
      res |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && i <= s.length);
    return res & 1 ? ~(res >> 1) : res >> 1;
  };
  while (i < s.length) {
    la += next();
    ln += next();
    out.push({ lat: la / 1e5, lng: ln / 1e5 });
  }
  return out;
}

/** Projeta o percurso num retângulo (para desenhar sem mapa), mantendo a proporção. */
export function projectPath(pts: { lat: number; lng: number }[], w: number, h: number, pad = 0): { x: number; y: number }[] {
  if (!pts.length) return [];
  const lat0 = pts.reduce((t, p) => t + p.lat, 0) / pts.length;
  const kx = Math.cos(rad(lat0));
  const xs = pts.map((p) => p.lng * kx);
  const ys = pts.map((p) => -p.lat);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const s = Math.min((w - pad * 2) / (maxX - minX || 1e-9), (h - pad * 2) / (maxY - minY || 1e-9));
  const ox = (w - (maxX - minX) * s) / 2;
  const oy = (h - (maxY - minY) * s) / 2;
  return xs.map((x, i) => ({ x: ox + (x - minX) * s, y: oy + (ys[i] - minY) * s }));
}
