import { describe, expect, it } from "vitest";
import { EMPTY_DATA, type ForgeData, type JoinedChallenge } from "@/lib/domain/types";
import { NO_MARK, palavraPhases, palavraView, promiseFor, tomorrowHint } from "./palavra";

const c: JoinedChallenge = { id: "c1", code: "FERRO2027", name: "Palavra de Ferro", startDate: "2027-01-01", days: 31, tasks: [{ id: "palavra", label: "Cumprir", kind: "promise" }], joinedAt: "" };
const withMarks = (marks: Record<string, string[]>, rituals: ForgeData["rituals"] = {}): ForgeData => ({
  ...structuredClone(EMPTY_DATA),
  rituals,
  challenges: { joined: [c], checks: { c1: marks }, photos: {} },
});

describe("Palavra de Ferro", () => {
  it("divide 31 dias em 7, 7, 7 e 10", () => {
    expect(palavraPhases(31).map((p) => [p.from, p.to])).toEqual([
      [1, 7],
      [8, 14],
      [15, 21],
      [22, 31],
    ]);
  });
  it("a promessa de hoje vem do fechamento de ontem", () => {
    const d = withMarks({}, { "2027-01-01": { missions: [], tomorrow: "Correr 5 km" } });
    expect(promiseFor(d, "2027-01-02")).toBe("Correr 5 km");
  });
  it("conta palavras cumpridas, sequência e fase atual", () => {
    const d = withMarks({ "2027-01-01": ["palavra"], "2027-01-02": [NO_MARK], "2027-01-03": ["palavra"], "2027-01-04": ["palavra"] });
    const v = palavraView(c, d, "2027-01-05");
    expect(v.kept).toBe(3);
    expect(v.streak).toBe(2);
    expect(v.day).toBe(5);
    expect(v.current?.name).toBe("Aquecer");
    expect(v.today?.answer).toBeNull();
    expect(v.days[1].state).toBe("no");
  });
  it("antes de começar mostra os dias que faltam e a dica do dia 1", () => {
    const v = palavraView(c, withMarks({}), "2026-12-26");
    expect(v.phase).toBe("upcoming");
    expect(v.startsIn).toBe(6);
    expect(tomorrowHint(c, "2026-12-31")?.day).toBe(1);
    expect(tomorrowHint(c, "2026-12-30")).toBeNull();
  });
  it("fase perfeita quando todas as palavras foram cumpridas", () => {
    const marks = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`2027-01-0${i + 1}`, ["palavra"]]));
    const v = palavraView(c, withMarks(marks), "2027-01-08");
    expect(v.phases[0].perfect).toBe(true);
    expect(v.current?.name).toBe("Martelar");
  });
});
