import type { PlanExercise, StrengthWorkout, WorkoutPlan } from "@/lib/domain/types";
import { findExercise } from "./exercises";

/** Um exercício do programa: da biblioteca (id) ou só com nome. */
type Item = [idOrName: string, sets: number, reps: string, restSec?: number];

export interface ProgramWorkout {
  title: string;
  focus: string;
  items: Item[];
  /** Treino de corrida (abre a corrida com GPS). */
  run?: boolean;
}

export interface Program {
  id: string;
  name: string;
  level: "Iniciante" | "Intermediário";
  days: string;
  where: "Academia" | "Em casa";
  minutes: number;
  pitch: string;
  /** Como encaixar na semana. */
  howTo: string;
  /** Uma ficha por dia da semana, de segunda (0) a domingo (6). */
  weekly?: boolean;
  workouts: ProgramWorkout[];
}

export const PROGRAMS: Program[] = [
  {
    id: "semana",
    name: "Minha semana: segunda a domingo",
    level: "Intermediário",
    days: "7 dias",
    where: "Academia",
    minutes: 60,
    pitch: "Um grupo muscular por dia de segunda a sexta, e corrida no fim de semana.",
    howTo:
      "Segunda peito e tríceps, terça quadríceps, quarta costas e bíceps, quinta posterior e glúteos, sexta ombros. Sábado tiros e domingo longão leve. O FORGE mostra qual é o treino de hoje.",
    weekly: true,
    workouts: [
      {
        title: "Segunda",
        focus: "Peito e tríceps",
        items: [
          ["supino-reto", 4, "8-10", 90],
          ["supino-inclinado-halteres", 3, "10", 75],
          ["crucifixo", 3, "12", 60],
          ["crossover", 3, "12-15", 60],
          ["triceps-pulley", 3, "12", 60],
          ["triceps-testa", 3, "10", 60],
          ["triceps-corda", 3, "15", 45],
        ],
      },
      {
        title: "Terça",
        focus: "Quadríceps",
        items: [
          ["agachamento-livre", 4, "8-10", 120],
          ["leg-press", 4, "12", 90],
          ["hack", 3, "10", 90],
          ["cadeira-extensora", 4, "12-15", 60],
          ["afundo", 3, "10", 75],
          ["panturrilha-em-pe", 4, "15", 45],
        ],
      },
      {
        title: "Quarta",
        focus: "Costas e bíceps",
        items: [
          ["puxada-frente", 4, "10", 75],
          ["remada-curvada", 4, "8-10", 90],
          ["remada-baixa", 3, "12", 60],
          ["remada-unilateral", 3, "10", 60],
          ["rosca-direta", 3, "10", 60],
          ["rosca-martelo", 3, "12", 60],
          ["rosca-scott", 2, "12", 60],
        ],
      },
      {
        title: "Quinta",
        focus: "Posterior e glúteos",
        items: [
          ["terra-romeno", 4, "8", 120],
          ["mesa-flexora", 4, "10-12", 60],
          ["elevacao-pelvica", 4, "10", 90],
          ["bulgaro", 3, "10", 75],
          ["cadeira-flexora", 3, "12", 60],
          ["abdutora", 3, "15", 45],
          ["panturrilha-sentado", 4, "15", 45],
        ],
      },
      {
        title: "Sexta",
        focus: "Ombros",
        items: [
          ["desenvolvimento-halteres", 4, "8-10", 90],
          ["elevacao-lateral", 4, "12-15", 45],
          ["elevacao-frontal", 3, "12", 45],
          ["crucifixo-inverso", 3, "15", 45],
          ["face-pull", 3, "15", 45],
          ["encolhimento", 3, "12", 60],
          ["prancha", 3, "45s", 45],
        ],
      },
      {
        title: "Sábado",
        focus: "Corrida intervalada",
        run: true,
        items: [
          ["Aquecimento em trote leve", 1, "10 min"],
          ["Educativos de corrida", 3, "30 m", 30],
          ["Tiros de 400 m forte", 6, "400 m", 90],
          ["Trote de volta à calma", 1, "10 min"],
          ["Alongamento", 1, "5 min"],
        ],
      },
      {
        title: "Domingo",
        focus: "Longão leve",
        run: true,
        items: [
          ["Corrida longa e leve", 1, "40-60 min"],
          ["Mobilidade de quadril", 2, "10", 30],
          ["Alongamento", 1, "10 min"],
        ],
      },
    ],
  },
  {
    id: "corredor",
    name: "Força para corredores",
    level: "Iniciante",
    days: "2x por semana",
    where: "Academia",
    minutes: 45,
    pitch: "Pernas, glúteos e core mais fortes para correr melhor e com menos lesão.",
    howTo: "Faça em dias sem treino forte de corrida, com pelo menos um dia entre um e outro.",
    workouts: [
      {
        title: "Corredor A",
        focus: "Pernas unilaterais e core",
        items: [
          ["bulgaro", 3, "8", 90],
          ["terra-romeno", 3, "8", 90],
          ["elevacao-pelvica", 3, "10", 75],
          ["panturrilha-em-pe", 3, "15", 45],
          ["prancha", 3, "40s", 45],
        ],
      },
      {
        title: "Corredor B",
        focus: "Força geral e estabilidade",
        items: [
          ["agachamento-goblet", 3, "10", 90],
          ["mesa-flexora", 3, "10", 60],
          ["afundo", 3, "10", 75],
          ["panturrilha-sentado", 3, "15", 45],
          ["remada-baixa", 3, "12", 60],
          ["russian-twist", 3, "20", 45],
        ],
      },
    ],
  },
  {
    id: "full-body",
    name: "Corpo todo para começar",
    level: "Iniciante",
    days: "3x por semana",
    where: "Academia",
    minutes: 50,
    pitch: "O jeito mais simples de começar: o corpo todo em cada treino, alternando A e B.",
    howTo: "Alterne A e B em dias não seguidos, por exemplo segunda, quarta e sexta.",
    workouts: [
      {
        title: "Corpo todo A",
        focus: "Máquinas",
        items: [
          ["leg-press", 3, "12", 75],
          ["supino-maquina", 3, "12", 60],
          ["puxada-frente", 3, "12", 60],
          ["desenvolvimento-maquina", 3, "12", 60],
          ["mesa-flexora", 3, "12", 60],
          ["prancha", 3, "30s", 45],
        ],
      },
      {
        title: "Corpo todo B",
        focus: "Halteres e polia",
        items: [
          ["agachamento-goblet", 3, "12", 75],
          ["remada-baixa", 3, "12", 60],
          ["supino-halteres", 3, "12", 60],
          ["cadeira-extensora", 3, "12", 60],
          ["elevacao-lateral", 3, "15", 45],
          ["abdominal", 3, "15", 45],
        ],
      },
    ],
  },
  {
    id: "abc",
    name: "ABC clássico",
    level: "Intermediário",
    days: "3 a 6x por semana",
    where: "Academia",
    minutes: 60,
    pitch: "A divisão mais usada nas academias: empurrar, puxar e pernas.",
    howTo: "Siga A, B, C e recomece. Com 3 dias por semana, cada grupo treina uma vez; com 6, duas.",
    workouts: [
      {
        title: "Treino A",
        focus: "Peito, ombros e tríceps",
        items: [
          ["supino-reto", 4, "8-10", 90],
          ["supino-inclinado-halteres", 3, "10", 75],
          ["voador", 3, "12", 60],
          ["desenvolvimento-halteres", 3, "10", 75],
          ["elevacao-lateral", 3, "15", 45],
          ["triceps-corda", 3, "12", 60],
          ["triceps-frances", 3, "12", 60],
        ],
      },
      {
        title: "Treino B",
        focus: "Costas e bíceps",
        items: [
          ["puxada-frente", 4, "10", 75],
          ["remada-curvada", 4, "8-10", 90],
          ["remada-unilateral", 3, "10", 60],
          ["face-pull", 3, "15", 45],
          ["rosca-direta", 3, "10", 60],
          ["rosca-martelo", 3, "12", 60],
        ],
      },
      {
        title: "Treino C",
        focus: "Pernas e glúteos",
        items: [
          ["agachamento-livre", 4, "8-10", 120],
          ["leg-press", 3, "12", 90],
          ["cadeira-extensora", 3, "12", 60],
          ["mesa-flexora", 3, "12", 60],
          ["stiff", 3, "10", 90],
          ["elevacao-pelvica", 3, "10", 75],
          ["panturrilha-em-pe", 4, "15", 45],
        ],
      },
    ],
  },
  {
    id: "upper-lower",
    name: "Superior e inferior",
    level: "Intermediário",
    days: "4x por semana",
    where: "Academia",
    minutes: 60,
    pitch: "Cada grupo duas vezes por semana, com um dia mais pesado e outro mais volume.",
    howTo: "Por exemplo: segunda Superior A, terça Inferior A, quinta Superior B, sexta Inferior B.",
    workouts: [
      {
        title: "Superior A",
        focus: "Mais pesado",
        items: [
          ["supino-reto", 4, "6-8", 120],
          ["remada-curvada", 4, "8", 90],
          ["desenvolvimento-halteres", 3, "10", 75],
          ["puxada-frente", 3, "10", 75],
          ["rosca-alternada", 2, "12", 60],
          ["triceps-pulley", 2, "12", 60],
        ],
      },
      {
        title: "Inferior A",
        focus: "Mais pesado",
        items: [
          ["agachamento-livre", 4, "6-8", 150],
          ["terra-romeno", 3, "8", 120],
          ["leg-press", 3, "12", 90],
          ["mesa-flexora", 3, "12", 60],
          ["panturrilha-sentado", 4, "15", 45],
          ["prancha", 3, "45s", 45],
        ],
      },
      {
        title: "Superior B",
        focus: "Mais volume",
        items: [
          ["supino-inclinado-halteres", 4, "10", 75],
          ["barra-fixa", 4, "máx", 90],
          ["crucifixo", 3, "12", 60],
          ["remada-baixa", 3, "12", 60],
          ["elevacao-lateral", 3, "15", 45],
          ["rosca-scott", 2, "12", 60],
          ["triceps-testa", 2, "12", 60],
        ],
      },
      {
        title: "Inferior B",
        focus: "Mais volume",
        items: [
          ["bulgaro", 3, "10", 90],
          ["elevacao-pelvica", 4, "10", 75],
          ["cadeira-extensora", 3, "15", 60],
          ["cadeira-flexora", 3, "12", 60],
          ["abdutora", 3, "15", 45],
          ["elevacao-pernas", 3, "12", 60],
        ],
      },
    ],
  },
  {
    id: "rapido",
    name: "Treino rápido de 30 minutos",
    level: "Iniciante",
    days: "Quando der",
    where: "Academia",
    minutes: 30,
    pitch: "Para os dias corridos: o essencial do corpo todo, com pouco descanso.",
    howTo: "Use nos dias em que o tempo apertar. Melhor 30 minutos do que nada.",
    workouts: [
      {
        title: "Rápido 30 min",
        focus: "Corpo todo",
        items: [
          ["agachamento-goblet", 3, "12", 45],
          ["supino-halteres", 3, "12", 45],
          ["remada-unilateral", 3, "12", 45],
          ["desenvolvimento-halteres", 3, "10", 45],
          ["prancha", 3, "30s", 30],
        ],
      },
    ],
  },
  {
    id: "casa",
    name: "Em casa, sem equipamento",
    level: "Iniciante",
    days: "3x por semana",
    where: "Em casa",
    minutes: 35,
    pitch: "Só o peso do corpo e uma cadeira. Para quando não der para ir à academia.",
    howTo: "Faça em dias não seguidos. Quando ficar fácil, aumente as repetições.",
    workouts: [
      {
        title: "Em casa",
        focus: "Corpo todo",
        items: [
          ["flexao", 4, "10-15", 60],
          ["Agachamento (peso do corpo)", 4, "20", 60],
          ["bulgaro", 3, "12", 60],
          ["gluteo-4-apoios", 3, "15", 45],
          ["triceps-banco", 3, "12", 60],
          ["prancha", 3, "40s", 45],
          ["escalador", 3, "30s", 45],
        ],
      },
    ],
  },
];

let seq = 0;
const pid = () => `px${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function itemToExercise([key, sets, reps, restSec]: Item): PlanExercise {
  const c = findExercise(key);
  return { id: pid(), exerciseId: c?.id, name: c?.name ?? key, sets, reps, restSec };
}

/** As fichas de um programa, prontas para ir para "Meus treinos". */
export function programPlans(p: Program): { title: string; exercises: PlanExercise[]; programId: string; order: number; kind?: "run" }[] {
  return p.workouts.map((w, i) => ({
    title: p.workouts.length > 1 && !w.title.includes(p.name) ? `${w.title} · ${w.focus}` : w.title,
    exercises: w.items.map(itemToExercise),
    programId: p.id,
    order: i,
    ...(w.run ? { kind: "run" as const } : {}),
  }));
}

export const findProgram = (id: string | undefined) => PROGRAMS.find((p) => p.id === id);

/** Dia da semana de segunda (0) a domingo (6). */
export const weekdayIndex = (date: string) => (new Date(`${date}T12:00:00`).getDay() + 6) % 7;

/** A ficha de hoje em programas semanais (por id do programa). */
export function todayPlanId(plans: WorkoutPlan[], today: string): Record<string, string> {
  const out: Record<string, string> = {};
  const wd = weekdayIndex(today);
  for (const p of plans) if (p.programId && findProgram(p.programId)?.weekly && p.order === wd) out[p.programId] = p.id;
  return out;
}

/** Qual ficha vem agora na sequência do programa (depois da última registrada). */
export function nextPlanId(plans: WorkoutPlan[], workouts: StrengthWorkout[]): Record<string, string> {
  const out: Record<string, string> = {};
  const byProgram = new Map<string, WorkoutPlan[]>();
  for (const p of plans) if (p.programId) byProgram.set(p.programId, [...(byProgram.get(p.programId) ?? []), p]);
  const sorted = [...workouts].sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
  for (const [prog, list] of byProgram) {
    if (list.length < 2 || findProgram(prog)?.weekly) continue;
    const ordered = [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const last = sorted.find((w) => ordered.some((p) => p.title === w.title));
    const i = last ? ordered.findIndex((p) => p.title === last.title) : -1;
    out[prog] = ordered[(i + 1) % ordered.length].id;
  }
  return out;
}

/** Tempo total aproximado de descanso + execução, em minutos. */
export function estimateMinutes(items: { sets: number; restSec?: number }[]): number {
  const sec = items.reduce((t, e) => t + e.sets * (45 + (e.restSec ?? 60)), 0);
  return Math.max(10, Math.round(sec / 60 / 5) * 5);
}
