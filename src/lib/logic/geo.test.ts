import { describe, expect, it } from "vitest";
import { acceptPoint, decodePath, distanceM, encodePath, splitsFrom, trackDistanceM, type TrackPoint } from "./geo";

// pontos em linha reta para o norte, ~11,1 m por 0,0001° de latitude
const line = (n: number, stepDeg: number, stepMs: number): TrackPoint[] =>
  Array.from({ length: n }, (_, i) => ({ lat: -23.55 + i * stepDeg, lng: -46.63, t: i * stepMs }));

describe("geo", () => {
  it("distância aproximada", () => {
    expect(distanceM({ lat: -23.55, lng: -46.63 }, { lat: -23.56, lng: -46.63 })).toBeCloseTo(1112, -1);
  });
  it("filtra precisão ruim, saltos e tremidas", () => {
    const a = { lat: -23.55, lng: -46.63, t: 0 };
    expect(acceptPoint(a, { lat: -23.5501, lng: -46.63, t: 4000, acc: 80 })).toBe(false);
    expect(acceptPoint(a, { lat: -23.56, lng: -46.63, t: 1000 })).toBe(false); // 1 km em 1 s
    expect(acceptPoint(a, { lat: -23.55001, lng: -46.63, t: 3000 })).toBe(false); // 1 m
    expect(acceptPoint(a, { lat: -23.5501, lng: -46.63, t: 4000, acc: 8 })).toBe(true);
  });
  it("parciais por km", () => {
    const pts = line(300, 0.0001, 4000); // ~3,3 km, 11 m a cada 4 s
    expect(trackDistanceM(pts)).toBeGreaterThan(3200);
    const sp = splitsFrom(pts);
    expect(sp.length).toBe(3);
    expect(sp[0]).toBeGreaterThan(350);
    expect(sp[0]).toBeLessThan(370);
  });
  it("traçado compactado ida e volta", () => {
    const pts = line(50, 0.00013, 1000);
    const back = decodePath(encodePath(pts));
    expect(back.length).toBe(50);
    expect(back[49].lat).toBeCloseTo(pts[49].lat, 4);
    expect(encodePath(pts).length).toBeLessThan(50 * 8);
  });
});
