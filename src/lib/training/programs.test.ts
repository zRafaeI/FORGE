import { describe, expect, it } from "vitest";
import { findExercise } from "./exercises";
import { nextPlanId, PROGRAMS, programPlans } from "./programs";
import type { StrengthWorkout, WorkoutPlan } from "@/lib/domain/types";
import { planInputSchema } from "@/lib/domain/schemas";

describe("treinos prontos", () => {
  it("todo exercício existe na biblioteca (menos os de peso do corpo sem aparelho)", () => {
    const missing = PROGRAMS.flatMap((p) => p.workouts.flatMap((w) => w.items.map((i) => i[0]))).filter((k) => !findExercise(k) && !k.includes(" "));
    expect(missing).toEqual([]);
  });
  it("as fichas passam na validação", () => {
    for (const p of PROGRAMS) for (const plan of programPlans(p)) expect(planInputSchema.safeParse(plan).success).toBe(true);
  });
  it("sugere a próxima ficha da sequência", () => {
    const plans = programPlans(PROGRAMS.find((p) => p.id === "abc")!).map((p, i) => ({ ...p, id: `p${i}`, createdAt: "", updatedAt: "" })) as WorkoutPlan[];
    const w = (title: string, date: string) => ({ id: date, date, title, exercises: [], createdAt: "" }) as unknown as StrengthWorkout;
    expect(nextPlanId(plans, [])).toEqual({ abc: "p0" });
    expect(nextPlanId(plans, [w(plans[0].title, "2027-01-01")])).toEqual({ abc: "p1" });
    expect(nextPlanId(plans, [w(plans[2].title, "2027-01-03"), w(plans[1].title, "2027-01-02")])).toEqual({ abc: "p0" });
  });
});
