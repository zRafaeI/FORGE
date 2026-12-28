import type { ThemeId } from "@/lib/theme/theme";
/**
 * Modelo de domínio do FORGE.
 * Estes tipos são a fonte da verdade compartilhada entre interface, lógica e dados.
 * Datas de calendário usam o formato local "YYYY-MM-DD" (DateKey) para evitar
 * problemas de fuso horário; instantes usam ISO 8601.
 */

export type DateKey = string; // "2026-11-22"
export type TimeOfDay = string; // "05:30"

export const CATEGORY_IDS = [
  "disciplina",
  "treino",
  "alimentacao",
  "estudos",
  "fe",
  "financas",
  "trabalho",
  "pessoal",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const PRIORITIES = ["baixa", "media", "alta"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** Regra de recorrência. weekdays usa 0 = domingo … 6 = sábado. */
export type Recurrence =
  | { type: "once"; date: DateKey }
  | { type: "daily" }
  | { type: "weekly"; weekdays: number[] }
  | { type: "interval"; every: number; start: DateKey };

/** Uma atividade da rotina: algo com horário, prioridade e recorrência. */
export interface Activity {
  id: string;
  title: string;
  notes?: string;
  category: CategoryId;
  priority: Priority;
  time?: TimeOfDay;
  durationMin?: number;
  recurrence: Recurrence;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

/** Um hábito: comportamento recorrente acompanhado por consistência. */
export interface Habit {
  id: string;
  title: string;
  category: CategoryId;
  recurrence: Exclude<Recurrence, { type: "once" }>;
  targetTime?: TimeOfDay;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export type ItemKind = "activity" | "habit";

/**
 * Registro de um dia para um item.
 * "done" = concluído. "rest" = descanso/pausa consciente: não conta como falha
 * e não quebra sequências — o FORGE não pune o usuário por descansar.
 */
export type CheckStatus = "done" | "rest";

export interface CheckIn {
  id: string;
  itemId: string;
  kind: ItemKind;
  date: DateKey;
  status: CheckStatus;
  at: string;
}

export interface Profile {
  name: string;
  wakeTime: TimeOfDay;
  sleepTime: TimeOfDay;
  focusAreas: CategoryId[];
  faithEnabled: boolean;
  /** Foto de perfil pequena (JPEG em data URL, ~256 px). */
  avatar?: string;
  onboardedAt: string;
}

/* ---------- Treinamento ---------- */

/** Esforço percebido, de 1 (muito leve) a 5 (máximo). */
export type Effort = 1 | 2 | 3 | 4 | 5;

export interface Run {
  id: string;
  date: DateKey;
  distanceKm: number;
  durationSec: number;
  effort?: Effort;
  notes?: string;
  /** Percurso gravado pelo GPS, compactado (polyline, 5 casas). */
  path?: string;
  /** Tempo (s) de cada km completo, quando a corrida foi gravada pelo GPS. */
  splits?: number[];
  createdAt: string;
}

export interface StrengthSet {
  reps: number;
  /** Carga em kg. Ausente = peso corporal. */
  loadKg?: number;
}

export interface StrengthExercise {
  name: string;
  sets: StrengthSet[];
}

export interface StrengthWorkout {
  id: string;
  date: DateKey;
  title: string;
  exercises: StrengthExercise[];
  durationMin?: number;
  notes?: string;
  createdAt: string;
}

/** Descanso planejado: recuperação faz parte do treino. */
export interface RestDay {
  id: string;
  date: DateKey;
  note?: string;
  createdAt: string;
}

/** Exercício dentro de um treino montado (ficha). */
export interface PlanExercise {
  id: string;
  /** Exercício da biblioteca, quando veio de lá. */
  exerciseId?: string;
  name: string;
  sets: number;
  /** Repetições como texto livre: "12", "10-12", "30s". */
  reps: string;
  loadKg?: number;
  restSec?: number;
}

/** Treino montado pela pessoa (ex.: Treino A — Pernas). */
export interface WorkoutPlan {
  id: string;
  title: string;
  exercises: PlanExercise[];
  /** Veio de um treino pronto: qual programa e a posição na sequência (A, B, C…). */
  programId?: string;
  order?: number;
  /** "run": ficha de corrida (abre a corrida com GPS em vez do registro de musculação). */
  kind?: "run";
  createdAt: string;
  updatedAt: string;
}

export interface TrainingData {
  runs: Run[];
  workouts: StrengthWorkout[];
  restDays: RestDay[];
  /** Fichas de treino. Ausente em documentos antigos. */
  plans?: WorkoutPlan[];
}

/* ---------- Estudos ---------- */

export interface Subject {
  id: string;
  name: string;
  /** Meta semanal em minutos, definida pelo usuário. */
  weeklyGoalMin?: number;
  createdAt: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  date: DateKey;
  minutes: number;
  notes?: string;
  source: "timer" | "manual";
  createdAt: string;
}

/** Temporizador em andamento. startedAt nulo = pausado. Persistido para sobreviver a recarregamentos. */
export interface StudyTimer {
  subjectId: string;
  startedAt: string | null;
  elapsedMs: number;
}

export const BOOK_STATUSES = ["quero-ler", "lendo", "lido"] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export interface Book {
  id: string;
  title: string;
  author?: string;
  totalPages?: number;
  currentPage: number;
  status: BookStatus;
  startedOn?: DateKey;
  finishedOn?: DateKey;
  createdAt: string;
}

export interface ReadingLog {
  id: string;
  bookId: string;
  date: DateKey;
  fromPage: number;
  toPage: number;
  createdAt: string;
}

export interface StudyData {
  subjects: Subject[];
  sessions: StudySession[];
  books: Book[];
  readingLogs: ReadingLog[];
  timer: StudyTimer | null;
}

/* ---------- Alimentação ---------- */

/** Refeição do planejamento diário (ex.: Café da manhã às 07:00). */
export interface PlannedMeal {
  id: string;
  name: string;
  time: TimeOfDay;
  /** Ideias do que comer (vêm das rotinas prontas). */
  ideas?: string[];
}

/** O que teve no prato: o "prato do FORGE". */
export type FoodGroup = "proteina" | "carbo" | "vegetais" | "fruta";

export interface MealLog {
  id: string;
  date: DateKey;
  time?: TimeOfDay;
  name: string;
  description?: string;
  plannedMealId?: string;
  /** O que teve na refeição (opcional). */
  groups?: FoodGroup[];
  createdAt: string;
}

export interface WaterLog {
  id: string;
  date: DateKey;
  ml: number;
  at: string;
}

export interface WeightLog {
  id: string;
  date: DateKey;
  kg: number;
  createdAt: string;
}

export interface WaterReminder {
  enabled: boolean;
  /** Intervalo entre lembretes, em minutos. */
  intervalMin: number;
  /** Janela do dia em que pode lembrar. */
  start: TimeOfDay;
  end: TimeOfDay;
  /** Só lembra quando o total estiver abaixo do ritmo esperado para a meta. */
  onlyWhenBehind: boolean;
}

export interface NutritionData {
  plan: PlannedMeal[];
  meals: MealLog[];
  water: WaterLog[];
  /** Meta diária de água definida pelo próprio usuário. */
  waterGoalMl?: number;
  /** Lembretes de água (opcionais). Ausente = desligados. */
  waterReminder?: WaterReminder;
  /** Acompanhamento de peso é opcional e desligado por padrão. */
  weightEnabled: boolean;
  weights: WeightLog[];
  /** Rotina de refeições pronta em uso. */
  routineId?: string;
  /** Lista de compras: itens já pegos e itens a mais. */
  shopping?: { checked: string[]; extra: string[] };
}

/* ---------- Fé e propósito ---------- */

export const FAITH_KINDS = ["devocional", "leitura", "oracao", "reflexao", "gratidao", "aprendizado"] as const;
export type FaithKind = (typeof FAITH_KINDS)[number];

export interface FaithEntry {
  id: string;
  date: DateKey;
  kind: FaithKind;
  /** Passagem ou referência, ex.: "Salmos 23" (devocional e leitura). */
  reference?: string;
  text: string;
  /** Itens de gratidão, quando kind = "gratidao". */
  items?: string[];
  createdAt: string;
}

export interface PrayerRequest {
  id: string;
  text: string;
  createdAt: string;
  answeredOn?: DateKey;
  answerNote?: string;
}

export interface FaithData {
  /** Práticas que o usuário escolheu acompanhar. */
  kinds: FaithKind[];
  entries: FaithEntry[];
  prayers: PrayerRequest[];
}

/* ---------- Finanças ---------- */

export type MoneyFlow = "entrada" | "despesa";

export interface FinanceCategory {
  id: string;
  name: string;
  flow: MoneyFlow;
}

/** Valores em centavos (inteiros) para evitar erros de arredondamento. */
export interface Transaction {
  id: string;
  date: DateKey;
  flow: MoneyFlow;
  amountCents: number;
  categoryId: string;
  description?: string;
  createdAt: string;
}

export interface FinancialGoal {
  id: string;
  name: string;
  targetCents: number;
  deadline?: DateKey;
  /** A reserva de emergência é uma meta especial (no máximo uma). */
  emergency: boolean;
  createdAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  date: DateKey;
  /** Positivo = guardou; negativo = retirou. */
  amountCents: number;
  createdAt: string;
}

export interface FinanceData {
  categories: FinanceCategory[];
  transactions: Transaction[];
  goals: FinancialGoal[];
  contributions: GoalContribution[];
  /** Saldo de partida informado pelo usuário, para estimar o saldo atual. */
  openingBalanceCents?: number;
}

export const SCHEMA_VERSION = 4 as const;

/* ---------- Desafios ---------- */

/** Tarefas automáticas se marcam sozinhas com o que a pessoa registra no app; "manual" é um check simples. */
export type ChallengeTaskKind = "manual" | "water" | "training" | "meals" | "reading" | "study" | "faith" | "promise";

export interface ChallengeTask {
  id: string;
  label: string;
  kind: ChallengeTaskKind;
  /** Para "meals": quantas refeições registradas contam como feito (padrão 1). */
  target?: number;
}

/** Cópia do desafio guardada no documento (funciona offline). A fonte é o servidor. */
export interface JoinedChallenge {
  id: string;
  code: string;
  name: string;
  description?: string;
  startDate: DateKey;
  days: number;
  tasks: ChallengeTask[];
  joinedAt: string;
}

export interface ChallengeData {
  joined: JoinedChallenge[];
  /** Tarefas marcadas à mão: desafio → dia → ids das tarefas. */
  checks: Record<string, Record<DateKey, string[]>>;
  /** Foto opcional do dia (caminho no armazenamento privado): desafio → dia → caminho. */
  photos: Record<string, Record<DateKey, string>>;
}

export const EMPTY_CHALLENGES: ChallengeData = { joined: [], checks: {}, photos: {} };

/** Lembrete diário: no horário escolhido, avisa se ainda faltar algo do dia (hábitos e compromissos). */
export interface DailyReminder {
  enabled: boolean;
  time: TimeOfDay;
  /** Último dia fechado no ritual da noite. O lembrete não toca num dia já fechado. */
  closedOn?: DateKey;
  /** Promessa da manhã: feita ao fechar o dia, toca no horário escolhido do dia seguinte. */
  promise?: { on: DateKey; time: TimeOfDay; text: string };
  /** Resumo da semana corrente, para o lembrete de domingo (o servidor só enxerga este objeto). */
  week?: { start: DateKey; km: number; workouts: number; closed: number };
}

/** Item da missão do dia: um compromisso da agenda (activityId) ou algo escrito na hora. */
export interface Mission {
  id: string;
  title: string;
  activityId?: string;
  /** Só para missões escritas na hora; as da agenda seguem a marcação do compromisso. */
  done?: boolean;
}

export const DAY_MOODS = [1, 2, 3, 4, 5] as const;
export type DayMood = (typeof DAY_MOODS)[number];

/** Ritual do dia: a missão de manhã e o fechamento à noite. */
export interface DayRitual {
  missions: Mission[];
  closedAt?: string;
  mood?: DayMood;
  /** "Amanhã eu vou…" */
  tomorrow?: string;
}

export const DEFAULT_DAILY_REMINDER_TIME = "19:00";

export interface ForgeData {
  schemaVersion: typeof SCHEMA_VERSION;
  profile: Profile | null;
  activities: Activity[];
  habits: Habit[];
  checkIns: CheckIn[];
  training: TrainingData;
  study: StudyData;
  nutrition: NutritionData;
  faith: FaithData;
  finance: FinanceData;
  /** Opcional: só existe para quem entrou em algum desafio. */
  challenges?: ChallengeData;
  /** Opcional: só existe para quem configurou o lembrete diário. */
  dailyReminder?: DailyReminder;
  /** Opcional: missão e fechamento de cada dia. */
  rituals?: Record<DateKey, DayRitual>;
  /** Opcional: tema escolhido (padrão: FORGE escuro). */
  appearance?: AppearancePref;
  /** Opcional: parceira pelo link de quem a pessoa chegou (fica a primeira). */
  referral?: Referral;
  /** Opcional: metas do ano (ex.: 2027). */
  goals?: Goal[];
}

/** O que o app conta sozinho numa meta automática. */
export type GoalMetric = "km" | "corridas" | "treinos" | "dias-fechados";
export type GoalKind = "auto" | "count" | "steps";
export type GoalArea = "financas" | "saude" | "estudos" | "carreira" | "pessoal" | "fe" | "treino";

export interface GoalStep {
  id: string;
  title: string;
  doneOn?: DateKey;
}

export interface Goal {
  id: string;
  title: string;
  kind: GoalKind;
  /** Ano da meta: conta de 1º de janeiro até o prazo. */
  year: number;
  /** Prazo (padrão: 31 de dezembro do ano). */
  deadline?: DateKey;
  /** Automática: o que contar. */
  metric?: GoalMetric;
  /** Automática e contador: o alvo. */
  target?: number;
  /** Contador: quanto já foi feito e o nome da unidade (ex.: "livros"). */
  count?: number;
  unit?: string;
  /** Conquista com etapas. */
  steps?: GoalStep[];
  /** Conquista sem etapas: o dia em que foi marcada como feita. */
  doneOn?: DateKey;
  /** Área da vida (define o ícone). */
  area?: GoalArea;
  /** O porquê da meta, em palavras da pessoa. */
  why?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface AppearancePref {
  theme: ThemeId;
  mode: "light" | "dark" | "system";
}

export interface Referral {
  partner: string;
  /** Quando a pessoa chegou pelo link (ISO). */
  at: string;
}

export const EMPTY_STUDY: StudyData = { subjects: [], sessions: [], books: [], readingLogs: [], timer: null };
export const EMPTY_NUTRITION: NutritionData = { plan: [], meals: [], water: [], weightEnabled: false, weights: [] };
export const EMPTY_FAITH: FaithData = { kinds: ["devocional", "leitura", "oracao", "gratidao"], entries: [], prayers: [] };
export const EMPTY_FINANCE: FinanceData = { categories: [], transactions: [], goals: [], contributions: [] };

export const EMPTY_DATA: ForgeData = {
  schemaVersion: SCHEMA_VERSION,
  profile: null,
  activities: [],
  habits: [],
  checkIns: [],
  training: { runs: [], workouts: [], restDays: [] },
  study: EMPTY_STUDY,
  nutrition: EMPTY_NUTRITION,
  faith: EMPTY_FAITH,
  finance: EMPTY_FINANCE,
};
