import { describe, expect, it } from "vitest";
import { EMPTY_DATA } from "@/lib/domain/types";
import { forgeDataSchema } from "@/lib/domain/schemas";
import { addHabit, archiveAllHabits, habitsToActivities } from "./actions";

describe("hábitos viram rotina", () => {
  it("cria atividades e arquiva os hábitos, sem duplicar", () => {
    let d = addHabit(EMPTY_DATA, { title: "Beber 2L de água", category: "alimentacao", recurrence: { type: "daily" } });
    d = addHabit(d, { title: "Ler 10 páginas", category: "estudos", recurrence: { type: "weekly", weekdays: [1, 3] }, targetTime: "21:00" });
    const r = habitsToActivities(d);
    expect(r.moved).toBe(2);
    expect(r.data.activities.map((a) => a.title)).toEqual(["Beber 2L de água", "Ler 10 páginas"]);
    expect(r.data.activities[1]).toMatchObject({ time: "21:00", recurrence: { type: "weekly", weekdays: [1, 3] } });
    expect(r.data.habits.every((h) => h.archivedAt)).toBe(true);
    expect(habitsToActivities(r.data).moved).toBe(0);
    expect(forgeDataSchema.safeParse(JSON.parse(JSON.stringify(r.data))).success).toBe(true);
  });
  it("arquivar todos", () => {
    const d = addHabit(EMPTY_DATA, { title: "X", category: "pessoal", recurrence: { type: "daily" } });
    expect(archiveAllHabits(d).habits[0].archivedAt).toBeTruthy();
  });
});
