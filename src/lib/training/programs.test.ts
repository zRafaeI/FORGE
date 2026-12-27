import { describe, expect, it } from "vitest";
import { findExercise } from "./exercises";
import { nextPlanId, PROGRAMS, programPlans } from "./programs";
import type { StrengthWorkout, WorkoutPlan } from "@/lib/domain/types";
import { planInputSchema } from "@/lib/domain/schemas";

describe("treinos prontos", () => {
  it("todo id de exercício existe na biblioteca (nomes livres começam com maiúscula)", () => {
    const missing = PROGRAMS.flatMap((p) => p.workouts.flatMap((w) => w.items.map((i) => i[0]))).filter((k) => !findExercise(k) && k === k.toLowerCase());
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

describe("semana de segunda a domingo", () => {
  it("marca a ficha de hoje pelo dia da semana", async () => {
    const { todayPlanId } = await import("./programs");
    const plans = programPlans(PROGRAMS.find((p) => p.id === "semana")!).map((p, i) => ({ ...p, id: `s${i}`, createdAt: "", updatedAt: "" })) as WorkoutPlan[];
    expect(plans).toHaveLength(7);
    expect(todayPlanId(plans, "2026-12-28")).toEqual({ semana: "s0" }); // segunda
    expect(todayPlanId(plans, "2027-01-02")).toEqual({ semana: "s5" }); // sábado
    expect(plans[5].kind).toBe("run");
    expect(nextPlanId(plans, [])).toEqual({});
  });
});
