import { describe, expect, it } from "vitest";
import { EMPTY_DATA } from "@/lib/domain/types";
import { activityInputSchema, forgeDataSchema } from "@/lib/domain/schemas";
import { applyRoutine, buildRoutine, WEEKDAYS, type RoutineAnswers } from "./routine-template";

const rafael: RoutineAnswers = {
  wake: "05:00",
  sleep: "22:00",
  run: { time: "05:15", durationMin: 45, days: WEEKDAYS },
  work: { start: "08:00", end: "20:00", days: WEEKDAYS },
  gym: { time: "20:15", durationMin: 60, days: WEEKDAYS },
  meals: true,
  waterGoalMl: 3000,
};

describe("montador de rotina", () => {
  it("monta o dia em ordem, com atividades válidas", () => {
    const b = buildRoutine(rafael);
    expect(b.activities.map((a) => `${a.time} ${a.title}`)).toEqual([
      "05:00 Acordar e beber água",
      "05:15 Corrida",
      "08:00 Trabalho",
      "20:15 Academia",
      "21:45 Fechar o dia",
      "22:00 Dormir",
    ]);
    for (const a of b.activities) expect(activityInputSchema.safeParse(a).success).toBe(true);
    expect(b.activities.find((a) => a.title === "Trabalho")?.durationMin).toBe(720);
    expect(b.meals.map((m) => m.time)).toEqual(["06:15", "12:00", "16:00", "21:30"]);
  });
  it("aplica sem duplicar e o resultado passa na validação", () => {
    const base = { ...EMPTY_DATA, profile: { name: "R", wakeTime: "06:00", sleepTime: "23:00", focusAreas: ["treino" as const], faithEnabled: false, onboardedAt: "x" } };
    const once = applyRoutine(base, rafael);
    expect(once.created).toBe(6);
    expect(once.data.profile?.wakeTime).toBe("05:00");
    expect(once.data.nutrition.waterGoalMl).toBe(3000);
    const twice = applyRoutine(once.data, rafael);
    expect(twice.created).toBe(0);
    expect(twice.data.activities.length).toBe(6);
    expect(forgeDataSchema.safeParse(JSON.parse(JSON.stringify(twice.data))).success).toBe(true);
  });
});
