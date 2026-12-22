import { describe, expect, it } from "vitest";
import { bestStreak, closedStreak, countdownState, streakGoal } from "./countdown";

const closed = (...dates: string[]) => Object.fromEntries(dates.map((d) => [d, { missions: [], closedAt: `${d}T22:00:00.000Z` }]));

describe("contagem para o ano novo", () => {
  it("só aparece de 21/12 a 7/1", () => {
    expect(countdownState({}, "2026-12-20")).toBeNull();
    expect(countdownState({}, "2027-01-08")).toBeNull();
    expect(countdownState({}, "2026-12-21")?.phase).toBe("running");
    expect(countdownState({}, "2027-01-07")?.phase).toBe("done");
  });
  it("no primeiro dia: 11 dias pela frente, todos possíveis", () => {
    const s = countdownState({}, "2026-12-21")!;
    expect(s.year).toBe(2027);
    expect(s.total).toBe(11);
    expect(s.left).toBe(11);
    expect(s.possible).toBe(11);
    expect(s.days[0].state).toBe("today");
    expect(s.days[10]).toMatchObject({ day: 31, state: "future" });
  });
  it("conta fechados e perdidos", () => {
    const s = countdownState(closed("2026-12-21", "2026-12-23", "2026-12-24"), "2026-12-24")!;
    expect(s.closed).toBe(3);
    expect(s.days.map((d) => d.state).slice(0, 5)).toEqual(["closed", "missed", "closed", "closed", "future"]);
    expect(s.closedToday).toBe(true);
    expect(s.left).toBe(8);
    expect(s.possible).toBe(10);
  });
  it("depois da virada mostra o resultado", () => {
    const s = countdownState(closed("2026-12-21", "2026-12-31"), "2027-01-02")!;
    expect(s.phase).toBe("done");
    expect(s.closed).toBe(2);
    expect(s.left).toBe(0);
    expect(s.days[1].state).toBe("missed");
  });
});

describe("closedStreak", () => {
  it("conta dias fechados seguidos; hoje aberto não quebra", () => {
    const r = closed("2026-12-19", "2026-12-20", "2026-12-21");
    expect(closedStreak(r, "2026-12-22")).toBe(3);
    expect(closedStreak({ ...r, ...closed("2026-12-22") }, "2026-12-22")).toBe(4);
    expect(closedStreak(closed("2026-12-19"), "2026-12-22")).toBe(0);
  });
});

describe("bestStreak e streakGoal", () => {
  it("acha a maior sequência", () => {
    expect(bestStreak(closed("2026-12-01", "2026-12-02", "2026-12-03", "2026-12-10", "2026-12-11"))).toBe(3);
    expect(bestStreak({})).toBe(0);
  });
  it("metas", () => {
    expect(streakGoal(0)).toEqual({ prev: 0, next: 3 });
    expect(streakGoal(7)).toEqual({ prev: 7, next: 14 });
    expect(streakGoal(400)).toEqual({ prev: 365, next: 500 });
  });
});
