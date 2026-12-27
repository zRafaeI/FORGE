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
