import { describe, expect, it } from "vitest";
import { EMPTY_DATA } from "@/lib/domain/types";
import { forgeDataSchema } from "@/lib/domain/schemas";
import { closeDay, reopenDay, setDailyReminder, setMissions, toggleMission } from "./actions";

const D = "2026-12-14";

describe("ritual do dia", () => {
  it("define até 3 missões e guarda o feito das escritas", () => {
    let d = setMissions(EMPTY_DATA, D, [{ title: "Treino", activityId: "a1" }, { title: "Ligar pra mãe" }, { title: "Ler" }, { title: "Quarta" }]);
    expect(d.rituals![D].missions).toHaveLength(3);
    const ligar = d.rituals![D].missions[1];
    d = toggleMission(d, D, ligar.id);
    expect(d.rituals![D].missions[1].done).toBe(true);
    // editar a missão mantém o id e o feito do que continua
    d = setMissions(d, D, [{ title: "Ligar pra mãe" }]);
    expect(d.rituals![D].missions[0]).toMatchObject({ id: ligar.id, done: true });
    // missão da agenda não é marcada por aqui
    d = setMissions(d, D, [{ title: "Treino", activityId: "a1" }]);
    expect(toggleMission(d, D, d.rituals![D].missions[0].id).rituals![D].missions[0].done).toBeUndefined();
  });
  it("fechar o dia guarda a nota e avisa o lembrete; reabrir desfaz", () => {
    let d = setDailyReminder(EMPTY_DATA, { enabled: true, time: "21:00" });
    d = closeDay(d, D, { mood: 5, tomorrow: "  acordar 6h  " }, new Date("2026-12-14T23:00:00Z"));
    expect(d.rituals![D]).toMatchObject({ mood: 5, tomorrow: "acordar 6h", closedAt: "2026-12-14T23:00:00.000Z" });
    expect(d.dailyReminder).toMatchObject({ enabled: true, time: "21:00", closedOn: D, week: { start: D, closed: 1 } });
    // mudar o horário do lembrete não apaga o dia fechado
    expect(setDailyReminder(d, { enabled: true, time: "22:00" }).dailyReminder?.closedOn).toBe(D);
    d = reopenDay(d, D);
    expect(d.rituals![D].closedAt).toBeUndefined();
    expect(d.dailyReminder?.closedOn).toBeUndefined();
  });
  it("promessa: com horário e frase, vale para o dia seguinte; sem horário, sai", () => {
    let d = setDailyReminder(EMPTY_DATA, { enabled: true, time: "21:00" });
    d = closeDay(d, D, { mood: 4, tomorrow: "correr 5 km", promiseTime: "05:00" });
    expect(d.dailyReminder?.promise).toEqual({ on: "2026-12-15", time: "05:00", text: "correr 5 km" });
    d = closeDay(d, D, { mood: 4, tomorrow: "correr 5 km" });
    expect(d.dailyReminder?.promise).toBeUndefined();
    expect(forgeDataSchema.safeParse(JSON.parse(JSON.stringify(closeDay(d, D, { mood: 4, tomorrow: "x", promiseTime: "06:30" })))).success).toBe(true);
  });
  it("sem lembrete configurado, fechar o dia não cria um", () => {
    expect(closeDay(EMPTY_DATA, D, { mood: 3 }).dailyReminder).toBeUndefined();
  });
  it("o backup com rituais passa na validação", () => {
    let d = setMissions(EMPTY_DATA, D, [{ title: "Treino", activityId: "a1" }]);
    d = closeDay(setDailyReminder(d, { enabled: true, time: "21:00" }), D, { mood: 4 });
    const r = forgeDataSchema.safeParse(JSON.parse(JSON.stringify(d)));
    expect(r.success).toBe(true);
  });
});
