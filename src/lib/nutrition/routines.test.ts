import { describe, expect, it } from "vitest";
import { EMPTY_DATA, type MealLog } from "@/lib/domain/types";
import { forgeDataSchema } from "@/lib/domain/schemas";
import { addMeal, applyMealRoutine, setPlan, toggleMealGroup, toggleShoppingItem, updateMeal } from "@/lib/store/actions";
import { MEAL_ROUTINES, plateOf } from "./routines";

const r = MEAL_ROUTINES[0];

describe("rotinas de refeição", () => {
  it("aplica a rotina com horários e ideias, e passa na validação", () => {
    const d = applyMealRoutine(structuredClone(EMPTY_DATA), r.id, r.meals);
    expect(d.nutrition.plan).toHaveLength(r.meals.length);
    expect(d.nutrition.plan[0].ideas?.length).toBeGreaterThan(0);
    expect(d.nutrition.routineId).toBe(r.id);
    expect(forgeDataSchema.safeParse(d).success).toBe(true);
  });
  it("editar os horários não apaga as ideias", () => {
    const d = applyMealRoutine(structuredClone(EMPTY_DATA), r.id, r.meals);
    const p = d.nutrition.plan[1];
    const e = setPlan(d, d.nutrition.plan.map((x) => (x.id === p.id ? { ...x, time: "07:00" } : x)));
    expect(e.nutrition.plan.find((x) => x.id === p.id)?.ideas).toEqual(p.ideas);
  });
  it("marca o prato e editar a refeição mantém o que teve", () => {
    let d = addMeal(structuredClone(EMPTY_DATA), { date: "2026-12-28", name: "Almoço" });
    const id = d.nutrition.meals[0].id;
    d = toggleMealGroup(toggleMealGroup(d, id, "proteina"), id, "vegetais");
    d = updateMeal(d, id, { date: "2026-12-28", name: "Almoço", description: "frango e salada" });
    expect(d.nutrition.meals[0].groups).toEqual(["proteina", "vegetais"]);
    expect(forgeDataSchema.safeParse(d).success).toBe(true);
  });
  it("resumo do prato e dica", () => {
    const m = (groups: MealLog["groups"]) => ({ id: "x", date: "d", name: "n", createdAt: "", groups }) as MealLog;
    expect(plateOf([m(["proteina", "vegetais", "fruta"]), m(["carbo"])]).tip).toMatch(/Proteína em 1 de 2/);
    expect(plateOf([m(["proteina", "vegetais", "fruta"])]).tip).toMatch(/equilibrado/);
  });
  it("lista de compras marca e desmarca", () => {
    const d = toggleShoppingItem(structuredClone(EMPTY_DATA), "Ovos (2 dúzias)");
    expect(d.nutrition.shopping?.checked).toEqual(["Ovos (2 dúzias)"]);
    expect(toggleShoppingItem(d, "Ovos (2 dúzias)").nutrition.shopping?.checked).toEqual([]);
  });
});

describe("trocar de rotina sem duplicar", () => {
  it("refeição já marcada com o mesmo nome vai para o horário novo", async () => {
    const { dayPlan } = await import("@/lib/logic/nutrition");
    let d = setPlan(structuredClone(EMPTY_DATA), [{ name: "Almoço", time: "12:00" }, { name: "Ceia", time: "23:00" }]);
    const almoco = d.nutrition.plan[0].id;
    d = addMeal(d, { date: "2026-12-27", name: "Almoço", plannedMealId: almoco, time: "12:10" });
    d = addMeal(d, { date: "2026-12-27", name: "Ceia", plannedMealId: d.nutrition.plan[1].id, time: "23:00" });
    d = applyMealRoutine(d, MEAL_ROUTINES[1].id, MEAL_ROUTINES[1].meals);
    const { slots, extras } = dayPlan(d.nutrition, "2026-12-27");
    expect(slots.find((s) => s.planned.name === "Almoço")?.log?.time).toBe("12:10");
    expect(extras.map((e) => e.name)).toEqual(["Ceia"]);
  });
  it("refeições soltas com o mesmo nome também ocupam o horário", async () => {
    const { dayPlan } = await import("@/lib/logic/nutrition");
    let d = applyMealRoutine(structuredClone(EMPTY_DATA), MEAL_ROUTINES[1].id, MEAL_ROUTINES[1].meals);
    d = addMeal(d, { date: "2026-12-27", name: "Jantar", time: "19:25" });
    const { slots, extras } = dayPlan(d.nutrition, "2026-12-27");
    expect(slots.find((s) => s.planned.name === "Jantar")?.log).toBeTruthy();
    expect(extras).toHaveLength(0);
  });
});

describe("fotos dos pratos", () => {
  it("toda refeição das rotinas de treino tem foto na primeira ideia, e os arquivos existem", async () => {
    const { photoFor } = await import("./routines");
    const fs = await import("node:fs");
    for (const r of MEAL_ROUTINES)
      for (const m of r.meals) {
        if (m.name.includes("Antes do treino") && r.id === "barriga-manha") continue;
        const p = photoFor(m.ideas[0]);
        expect(p, `${r.id} · ${m.name}`).toBeTruthy();
        expect(fs.existsSync(`public${p}`)).toBe(true);
      }
  });
});
