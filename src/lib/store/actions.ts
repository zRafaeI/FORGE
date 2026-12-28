/**
 * Operações puras sobre o documento do usuário. Sem React, sem armazenamento:
 * recebem o estado atual e devolvem o próximo. Testáveis isoladamente.
 */
import { marksFor } from "@/lib/logic/palavra";
import { EMPTY_CHALLENGES } from "@/lib/domain/types";
import { addDays as addDaysKey } from "@/lib/logic/dates";
import { weekStart as weekStartOf } from "@/lib/logic/training";
import type {
  FoodGroup,
  Goal,
  Activity,
  ChallengeData,
  JoinedChallenge,
  CheckStatus,
  DateKey,
  DailyReminder,
  DayMood,
  DayRitual,
  Mission,
  AppearancePref,
  ForgeData,
  Habit,
  ItemKind,
  RestDay,
  Run,
  StrengthWorkout,
  TrainingData,
  WorkoutPlan,
  Book,
  MealLog,
  NutritionData,
  ReadingLog,
  StudyData,
  StudySession,
  StudyTimer,
  Subject,
  WaterLog,
  WeightLog,
  WaterReminder,
  FaithData,
  FaithEntry,
  FaithKind,
  FinanceCategory,
  FinanceData,
  FinancialGoal,
  GoalContribution,
  PrayerRequest,
  Transaction,
} from "@/lib/domain/types";
import type {
  ActivityInput,
  BookInput,
  HabitInput,
  MealInput,
  PlannedMealInput,
  ProfileInput,
  RestDayInput,
  RunInput,
  StudySessionInput,
  SubjectInput,
  WorkoutInput,
  PlanInput,
  FaithEntryInput,
  GoalInput,
  TransactionInput,
} from "@/lib/domain/schemas";

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function completeOnboarding(
  data: ForgeData,
  profile: ProfileInput,
  starterHabits: HabitInput[],
  now = new Date(),
): ForgeData {
  const iso = now.toISOString();
  const habits: Habit[] = starterHabits.map((h) => ({ ...h, id: newId(), createdAt: iso, updatedAt: iso }) as Habit);
  return {
    ...data,
    profile: { ...profile, onboardedAt: iso },
    habits: [...data.habits, ...habits],
  };
}

export function updateProfile(data: ForgeData, profile: ProfileInput): ForgeData {
  if (!data.profile) return data;
  return { ...data, profile: { ...data.profile, ...profile } };
}

export function addActivity(data: ForgeData, input: ActivityInput, now = new Date()): ForgeData {
  const iso = now.toISOString();
  const activity: Activity = { ...input, id: newId(), createdAt: iso, updatedAt: iso };
  return { ...data, activities: [...data.activities, activity] };
}

export function updateActivity(data: ForgeData, id: string, input: ActivityInput, now = new Date()): ForgeData {
  return {
    ...data,
    activities: data.activities.map((a) =>
      a.id === id
        ? { id: a.id, createdAt: a.createdAt, archivedAt: a.archivedAt, ...input, updatedAt: now.toISOString() }
        : a,
    ),
  };
}

export function addHabit(data: ForgeData, input: HabitInput, now = new Date()): ForgeData {
  const iso = now.toISOString();
  const habit = { ...input, id: newId(), createdAt: iso, updatedAt: iso } as Habit;
  return { ...data, habits: [...data.habits, habit] };
}

export function updateHabit(data: ForgeData, id: string, input: HabitInput, now = new Date()): ForgeData {
  return {
    ...data,
    habits: data.habits.map((h) =>
      h.id === id
        ? ({ id: h.id, createdAt: h.createdAt, archivedAt: h.archivedAt, ...input, updatedAt: now.toISOString() } as Habit)
        : h,
    ),
  };
}

/** Exclui o item e todos os seus registros. */
export function deleteItem(data: ForgeData, kind: ItemKind, id: string): ForgeData {
  return {
    ...data,
    activities: kind === "activity" ? data.activities.filter((a) => a.id !== id) : data.activities,
    habits: kind === "habit" ? data.habits.filter((h) => h.id !== id) : data.habits,
    checkIns: data.checkIns.filter((c) => c.itemId !== id),
  };
}

/** Define o status de um item num dia. `null` desfaz o registro. */
export function setCheck(
  data: ForgeData,
  kind: ItemKind,
  itemId: string,
  date: DateKey,
  status: CheckStatus | null,
  now = new Date(),
): ForgeData {
  const rest = data.checkIns.filter((c) => !(c.itemId === itemId && c.date === date));
  if (status === null) return { ...data, checkIns: rest };
  return {
    ...data,
    checkIns: [...rest, { id: newId(), itemId, kind, date, status, at: now.toISOString() }],
  };
}

/* ---------- Treinamento ---------- */


type TrainingCollection = Exclude<keyof TrainingData, "plans">;

function withTraining(data: ForgeData, fn: (t: TrainingData) => TrainingData): ForgeData {
  return { ...data, training: fn(data.training) };
}

export function addRun(data: ForgeData, input: RunInput, now = new Date()): ForgeData {
  const run = { ...input, id: newId(), createdAt: now.toISOString() } as Run;
  return withTraining(data, (t) => ({ ...t, runs: [...t.runs, run] }));
}

export function updateRun(data: ForgeData, id: string, input: RunInput): ForgeData {
  return withTraining(data, (t) => ({
    ...t,
    // Editar pelo formulário não apaga o percurso gravado pelo GPS.
    runs: t.runs.map((r) =>
      r.id === id ? ({ id, createdAt: r.createdAt, path: r.path, splits: r.splits, ...input } as Run) : r,
    ),
  }));
}

export function addWorkout(data: ForgeData, input: WorkoutInput, now = new Date()): ForgeData {
  const w: StrengthWorkout = { ...input, id: newId(), createdAt: now.toISOString() };
  return withTraining(data, (t) => ({ ...t, workouts: [...t.workouts, w] }));
}

export function updateWorkout(data: ForgeData, id: string, input: WorkoutInput): ForgeData {
  return withTraining(data, (t) => ({
    ...t,
    workouts: t.workouts.map((w) => (w.id === id ? { id, createdAt: w.createdAt, ...input } : w)),
  }));
}

/* ---------- Fichas de treino ---------- */

export function addPlan(data: ForgeData, input: PlanInput, now = new Date()): ForgeData {
  const ts = now.toISOString();
  const plan: WorkoutPlan = { ...input, id: newId(), createdAt: ts, updatedAt: ts };
  return withTraining(data, (t) => ({ ...t, plans: [...(t.plans ?? []), plan] }));
}

export function updatePlan(data: ForgeData, id: string, input: PlanInput, now = new Date()): ForgeData {
  return withTraining(data, (t) => ({
    ...t,
    plans: (t.plans ?? []).map((p) => (p.id === id ? { ...p, ...input, updatedAt: now.toISOString() } : p)),
  }));
}

export function deletePlan(data: ForgeData, id: string): ForgeData {
  return withTraining(data, (t) => ({ ...t, plans: (t.plans ?? []).filter((p) => p.id !== id) }));
}

export function restorePlan(data: ForgeData, plan: WorkoutPlan): ForgeData {
  return withTraining(data, (t) => ({ ...t, plans: [...(t.plans ?? []).filter((p) => p.id !== plan.id), plan] }));
}

/** Um descanso por dia: registrar de novo no mesmo dia apenas atualiza a nota. */
export function setRestDay(data: ForgeData, input: RestDayInput, now = new Date()): ForgeData {
  return withTraining(data, (t) => {
    const existing = t.restDays.find((r) => r.date === input.date);
    if (existing) return { ...t, restDays: t.restDays.map((r) => (r === existing ? { ...r, note: input.note } : r)) };
    const rest: RestDay = { ...input, id: newId(), createdAt: now.toISOString() };
    return { ...t, restDays: [...t.restDays, rest] };
  });
}

export function deleteTrainingEntry(data: ForgeData, collection: TrainingCollection, id: string): ForgeData {
  return withTraining(data, (t) => ({ ...t, [collection]: (t[collection] as { id: string }[]).filter((e) => e.id !== id) }));
}

export function restoreTrainingEntry<C extends TrainingCollection>(
  data: ForgeData,
  collection: C,
  entry: TrainingData[C][number],
): ForgeData {
  return withTraining(data, (t) => ({ ...t, [collection]: [...(t[collection] as unknown[]), entry] }));
}

/* ---------- Estudos ---------- */

function withStudy(data: ForgeData, fn: (s: StudyData) => StudyData): ForgeData {
  return { ...data, study: fn(data.study) };
}

export function addSubject(data: ForgeData, input: SubjectInput, now = new Date()): ForgeData {
  const subject: Subject = { ...input, id: newId(), createdAt: now.toISOString() };
  return withStudy(data, (s) => ({ ...s, subjects: [...s.subjects, subject] }));
}

export function updateSubject(data: ForgeData, id: string, input: SubjectInput): ForgeData {
  return withStudy(data, (s) => ({
    ...s,
    subjects: s.subjects.map((x) => (x.id === id ? { id, createdAt: x.createdAt, ...input } : x)),
  }));
}

/** Exclui a matéria, suas sessões e um temporizador dela em andamento. */
export function deleteSubject(data: ForgeData, id: string): ForgeData {
  return withStudy(data, (s) => ({
    ...s,
    subjects: s.subjects.filter((x) => x.id !== id),
    sessions: s.sessions.filter((x) => x.subjectId !== id),
    timer: s.timer?.subjectId === id ? null : s.timer,
  }));
}

export function restoreSubject(data: ForgeData, subject: Subject, sessions: StudySession[]): ForgeData {
  return withStudy(data, (s) => ({ ...s, subjects: [...s.subjects, subject], sessions: [...s.sessions, ...sessions] }));
}

export function addSession(data: ForgeData, input: StudySessionInput, now = new Date()): ForgeData {
  const session: StudySession = { ...input, id: newId(), createdAt: now.toISOString() };
  return withStudy(data, (s) => ({ ...s, sessions: [...s.sessions, session] }));
}

export function updateSession(data: ForgeData, id: string, input: StudySessionInput): ForgeData {
  return withStudy(data, (s) => ({
    ...s,
    sessions: s.sessions.map((x) => (x.id === id ? { id, createdAt: x.createdAt, ...input } : x)),
  }));
}

export function deleteSession(data: ForgeData, id: string): ForgeData {
  return withStudy(data, (s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== id) }));
}

export function restoreSession(data: ForgeData, session: StudySession): ForgeData {
  return withStudy(data, (s) => ({ ...s, sessions: [...s.sessions, session] }));
}

export function setTimer(data: ForgeData, timer: StudyTimer | null): ForgeData {
  return withStudy(data, (s) => ({ ...s, timer }));
}

/** Encerra o temporizador e registra a sessão com o tempo decorrido. */
export function finishTimer(data: ForgeData, date: DateKey, minutes: number, notes?: string, now = new Date()): ForgeData {
  const timer = data.study.timer;
  if (!timer) return data;
  const next = addSession(data, { subjectId: timer.subjectId, date, minutes, notes, source: "timer" }, now);
  return setTimer(next, null);
}

export function addBook(data: ForgeData, input: BookInput, today: DateKey, now = new Date()): ForgeData {
  const book: Book = {
    ...input,
    currentPage: input.status === "lido" && input.totalPages ? input.totalPages : input.currentPage,
    id: newId(),
    createdAt: now.toISOString(),
    startedOn: input.status !== "quero-ler" ? today : undefined,
    finishedOn: input.status === "lido" ? today : undefined,
  };
  return withStudy(data, (s) => ({ ...s, books: [...s.books, book] }));
}

export function updateBook(data: ForgeData, id: string, input: BookInput, today: DateKey): ForgeData {
  return withStudy(data, (s) => ({
    ...s,
    books: s.books.map((b) => {
      if (b.id !== id) return b;
      const finished = input.status === "lido";
      return {
        ...b,
        ...input,
        currentPage: finished && input.totalPages ? input.totalPages : input.currentPage,
        startedOn: input.status === "quero-ler" ? undefined : (b.startedOn ?? today),
        finishedOn: finished ? (b.finishedOn ?? today) : undefined,
      };
    }),
  }));
}

export function deleteBook(data: ForgeData, id: string): ForgeData {
  return withStudy(data, (s) => ({
    ...s,
    books: s.books.filter((b) => b.id !== id),
    readingLogs: s.readingLogs.filter((l) => l.bookId !== id),
  }));
}

export function restoreBook(data: ForgeData, book: Book, logs: ReadingLog[]): ForgeData {
  return withStudy(data, (s) => ({ ...s, books: [...s.books, book], readingLogs: [...s.readingLogs, ...logs] }));
}

/**
 * Registra a leitura até `toPage`. Começa o livro se ainda estava na fila e
 * conclui quando chega à última página.
 */
export function logReading(data: ForgeData, bookId: string, toPage: number, date: DateKey, now = new Date()): ForgeData {
  const book = data.study.books.find((b) => b.id === bookId);
  if (!book || toPage === book.currentPage) return data;
  const log: ReadingLog = { id: newId(), bookId, date, fromPage: book.currentPage, toPage, createdAt: now.toISOString() };
  const finished = book.totalPages !== undefined && toPage >= book.totalPages;
  return withStudy(data, (s) => ({
    ...s,
    readingLogs: [...s.readingLogs, log],
    books: s.books.map((b) =>
      b.id === bookId
        ? {
            ...b,
            currentPage: toPage,
            status: finished ? "lido" : "lendo",
            startedOn: b.startedOn ?? date,
            finishedOn: finished ? date : undefined,
          }
        : b,
    ),
  }));
}

/* ---------- Alimentação ---------- */

function withNutrition(data: ForgeData, fn: (n: NutritionData) => NutritionData): ForgeData {
  return { ...data, nutrition: fn(data.nutrition) };
}

export function addPlannedMeal(data: ForgeData, input: PlannedMealInput): ForgeData {
  return withNutrition(data, (n) => ({ ...n, plan: [...n.plan, { ...input, id: newId() }] }));
}

export function updatePlannedMeal(data: ForgeData, id: string, input: PlannedMealInput): ForgeData {
  return withNutrition(data, (n) => ({ ...n, plan: n.plan.map((p) => (p.id === id ? { id, ...input } : p)) }));
}

/** Remove do plano; refeições já registradas continuam no histórico. */
export function deletePlannedMeal(data: ForgeData, id: string): ForgeData {
  return withNutrition(data, (n) => ({
    ...n,
    plan: n.plan.filter((p) => p.id !== id),
    meals: n.meals.map((m) => (m.plannedMealId === id ? { ...m, plannedMealId: undefined } : m)),
  }));
}

export function addMeal(data: ForgeData, input: MealInput, now = new Date()): ForgeData {
  const meal: MealLog = { ...input, id: newId(), createdAt: now.toISOString() };
  return withNutrition(data, (n) => ({ ...n, meals: [...n.meals, meal] }));
}

export function updateMeal(data: ForgeData, id: string, input: MealInput): ForgeData {
  return withNutrition(data, (n) => ({
    ...n,
    meals: n.meals.map((m) => (m.id === id ? { id, createdAt: m.createdAt, groups: m.groups, ...input } : m)),
  }));
}

export function deleteMeal(data: ForgeData, id: string): ForgeData {
  return withNutrition(data, (n) => ({ ...n, meals: n.meals.filter((m) => m.id !== id) }));
}

export function restoreMeal(data: ForgeData, meal: MealLog): ForgeData {
  return withNutrition(data, (n) => ({ ...n, meals: [...n.meals, meal] }));
}

export function addWater(data: ForgeData, date: DateKey, ml: number, now = new Date()): ForgeData {
  const log: WaterLog = { id: newId(), date, ml, at: now.toISOString() };
  return withNutrition(data, (n) => ({ ...n, water: [...n.water, log] }));
}

export function deleteWater(data: ForgeData, id: string): ForgeData {
  return withNutrition(data, (n) => ({ ...n, water: n.water.filter((w) => w.id !== id) }));
}

export function setWaterGoal(data: ForgeData, ml: number | undefined): ForgeData {
  return withNutrition(data, (n) => ({ ...n, waterGoalMl: ml }));
}

export function setWeightEnabled(data: ForgeData, enabled: boolean): ForgeData {
  return withNutrition(data, (n) => ({ ...n, weightEnabled: enabled }));
}

export function addWeight(data: ForgeData, date: DateKey, kg: number, now = new Date()): ForgeData {
  const log: WeightLog = { id: newId(), date, kg, createdAt: now.toISOString() };
  // Uma pesagem por dia: a nova substitui a anterior do mesmo dia.
  return withNutrition(data, (n) => ({ ...n, weights: [...n.weights.filter((w) => w.date !== date), log] }));
}

export function deleteWeight(data: ForgeData, id: string): ForgeData {
  return withNutrition(data, (n) => ({ ...n, weights: n.weights.filter((w) => w.id !== id) }));
}

/** Substitui o plano diário inteiro. Itens removidos deixam de vincular registros antigos. */
export function setPlan(data: ForgeData, items: (PlannedMealInput & { id?: string })[]): ForgeData {
  const old = new Map(data.nutrition.plan.map((p) => [p.id, p]));
  const plan = items.map((i) => {
    const id = i.id ?? newId();
    const ideas = old.get(id)?.ideas;
    return ideas ? { id, name: i.name, time: i.time, ideas } : { id, name: i.name, time: i.time };
  });
  const keep = new Set(plan.map((p) => p.id));
  return withNutrition(data, (n) => ({
    ...n,
    plan,
    meals: n.meals.map((m) => (m.plannedMealId && !keep.has(m.plannedMealId) ? { ...m, plannedMealId: undefined } : m)),
  }));
}

/* ---------- Fé e propósito ---------- */

function withFaith(data: ForgeData, fn: (f: FaithData) => FaithData): ForgeData {
  return { ...data, faith: fn(data.faith) };
}

export function setFaithKinds(data: ForgeData, kinds: FaithKind[]): ForgeData {
  return withFaith(data, (f) => ({ ...f, kinds }));
}

export function addFaithEntry(data: ForgeData, input: FaithEntryInput, now = new Date()): ForgeData {
  const entry: FaithEntry = { ...input, id: newId(), createdAt: now.toISOString() };
  return withFaith(data, (f) => ({ ...f, entries: [...f.entries, entry] }));
}

export function updateFaithEntry(data: ForgeData, id: string, input: FaithEntryInput): ForgeData {
  return withFaith(data, (f) => ({
    ...f,
    entries: f.entries.map((e) => (e.id === id ? { id, createdAt: e.createdAt, ...input } : e)),
  }));
}

export function deleteFaithEntry(data: ForgeData, id: string): ForgeData {
  return withFaith(data, (f) => ({ ...f, entries: f.entries.filter((e) => e.id !== id) }));
}

export function restoreFaithEntry(data: ForgeData, entry: FaithEntry): ForgeData {
  return withFaith(data, (f) => ({ ...f, entries: [...f.entries, entry] }));
}

export function addPrayer(data: ForgeData, text: string, now = new Date()): ForgeData {
  const p: PrayerRequest = { id: newId(), text, createdAt: now.toISOString() };
  return withFaith(data, (f) => ({ ...f, prayers: [...f.prayers, p] }));
}

export function answerPrayer(data: ForgeData, id: string, date: DateKey | null, note?: string): ForgeData {
  return withFaith(data, (f) => ({
    ...f,
    prayers: f.prayers.map((p) =>
      p.id === id ? { ...p, answeredOn: date ?? undefined, answerNote: date ? note : undefined } : p,
    ),
  }));
}

export function deletePrayer(data: ForgeData, id: string): ForgeData {
  return withFaith(data, (f) => ({ ...f, prayers: f.prayers.filter((p) => p.id !== id) }));
}

/* ---------- Finanças ---------- */

function withFinance(data: ForgeData, fn: (f: FinanceData) => FinanceData): ForgeData {
  return { ...data, finance: fn(data.finance) };
}

/** Cria as categorias iniciais se ainda não houver nenhuma. */
export function ensureCategories(data: ForgeData, defaults: Omit<FinanceCategory, "id">[]): ForgeData {
  if (data.finance.categories.length) return data;
  return withFinance(data, (f) => ({ ...f, categories: defaults.map((c) => ({ ...c, id: newId() })) }));
}

export function addCategory(data: ForgeData, input: Omit<FinanceCategory, "id">): ForgeData {
  return withFinance(data, (f) => ({ ...f, categories: [...f.categories, { ...input, id: newId() }] }));
}

export function renameCategory(data: ForgeData, id: string, name: string): ForgeData {
  return withFinance(data, (f) => ({ ...f, categories: f.categories.map((c) => (c.id === id ? { ...c, name } : c)) }));
}

/** Só remove categorias sem lançamentos — o histórico nunca perde a classificação. */
export function deleteCategory(data: ForgeData, id: string): ForgeData {
  if (data.finance.transactions.some((t) => t.categoryId === id)) return data;
  return withFinance(data, (f) => ({ ...f, categories: f.categories.filter((c) => c.id !== id) }));
}

export function addTransaction(data: ForgeData, input: TransactionInput, now = new Date()): ForgeData {
  const t: Transaction = { ...input, id: newId(), createdAt: now.toISOString() };
  return withFinance(data, (f) => ({ ...f, transactions: [...f.transactions, t] }));
}

export function updateTransaction(data: ForgeData, id: string, input: TransactionInput): ForgeData {
  return withFinance(data, (f) => ({
    ...f,
    transactions: f.transactions.map((t) => (t.id === id ? { id, createdAt: t.createdAt, ...input } : t)),
  }));
}

export function deleteTransaction(data: ForgeData, id: string): ForgeData {
  return withFinance(data, (f) => ({ ...f, transactions: f.transactions.filter((t) => t.id !== id) }));
}

export function restoreTransaction(data: ForgeData, t: Transaction): ForgeData {
  return withFinance(data, (f) => ({ ...f, transactions: [...f.transactions, t] }));
}

export function addGoal(data: ForgeData, input: GoalInput, now = new Date()): ForgeData {
  if (input.emergency && data.finance.goals.some((g) => g.emergency)) return data;
  const g: FinancialGoal = { ...input, id: newId(), createdAt: now.toISOString() };
  return withFinance(data, (f) => ({ ...f, goals: [...f.goals, g] }));
}

export function updateGoal(data: ForgeData, id: string, input: GoalInput): ForgeData {
  return withFinance(data, (f) => ({
    ...f,
    goals: f.goals.map((g) => (g.id === id ? { id, createdAt: g.createdAt, ...input, emergency: g.emergency } : g)),
  }));
}

export function deleteGoal(data: ForgeData, id: string): ForgeData {
  return withFinance(data, (f) => ({
    ...f,
    goals: f.goals.filter((g) => g.id !== id),
    contributions: f.contributions.filter((c) => c.goalId !== id),
  }));
}

export function restoreGoal(data: ForgeData, goal: FinancialGoal, contributions: GoalContribution[]): ForgeData {
  return withFinance(data, (f) => ({ ...f, goals: [...f.goals, goal], contributions: [...f.contributions, ...contributions] }));
}

export function addContribution(data: ForgeData, goalId: string, date: DateKey, amountCents: number, now = new Date()): ForgeData {
  const c: GoalContribution = { id: newId(), goalId, date, amountCents, createdAt: now.toISOString() };
  return withFinance(data, (f) => ({ ...f, contributions: [...f.contributions, c] }));
}

export function setOpeningBalance(data: ForgeData, cents: number | undefined): ForgeData {
  return withFinance(data, (f) => ({ ...f, openingBalanceCents: cents }));
}

export function setWaterReminder(data: ForgeData, reminder: WaterReminder | undefined): ForgeData {
  return withNutrition(data, (n) => ({ ...n, waterReminder: reminder }));
}

/* ---------- Desafios ---------- */

const challengesOf = (data: ForgeData): ChallengeData => data.challenges ?? EMPTY_CHALLENGES;

/** Entra no desafio ou atualiza a cópia local (nome, datas e tarefas vêm do servidor). */
export function upsertJoinedChallenge(data: ForgeData, c: Omit<JoinedChallenge, "joinedAt">, now = new Date()): ForgeData {
  const ch = challengesOf(data);
  const existing = ch.joined.find((j) => j.id === c.id);
  const next: JoinedChallenge = { ...c, joinedAt: existing?.joinedAt ?? now.toISOString() };
  return {
    ...data,
    challenges: { ...ch, joined: existing ? ch.joined.map((j) => (j.id === c.id ? next : j)) : [...ch.joined, next] },
  };
}

export function leaveChallenge(data: ForgeData, id: string): ForgeData {
  const ch = challengesOf(data);
  const checks = { ...ch.checks };
  const photos = { ...ch.photos };
  delete checks[id];
  delete photos[id];
  return { ...data, challenges: { joined: ch.joined.filter((j) => j.id !== id), checks, photos } };
}

export function setChallengeCheck(data: ForgeData, id: string, date: DateKey, taskId: string, on: boolean): ForgeData {
  const ch = challengesOf(data);
  const day = ch.checks[id]?.[date] ?? [];
  const nextDay = on ? [...new Set([...day, taskId])] : day.filter((t) => t !== taskId);
  return { ...data, challenges: { ...ch, checks: { ...ch.checks, [id]: { ...ch.checks[id], [date]: nextDay } } } };
}

export function setChallengePhoto(data: ForgeData, id: string, date: DateKey, path: string | null): ForgeData {
  const ch = challengesOf(data);
  const forChallenge = { ...ch.photos[id] };
  if (path) forChallenge[date] = path;
  else delete forChallenge[date];
  return { ...data, challenges: { ...ch, photos: { ...ch.photos, [id]: forChallenge } } };
}

/* ---------- Lembrete diário ---------- */

export function setDailyReminder(data: ForgeData, reminder: DailyReminder): ForgeData {
  const prev = data.dailyReminder;
  const closedOn = reminder.closedOn ?? prev?.closedOn;
  const promise = reminder.promise ?? prev?.promise;
  const week = reminder.week ?? prev?.week;
  return {
    ...data,
    dailyReminder: { enabled: reminder.enabled, time: reminder.time, ...(closedOn ? { closedOn } : {}), ...(promise ? { promise } : {}), ...(week ? { week } : {}) },
  };
}

export function setAppearance(data: ForgeData, appearance: AppearancePref): ForgeData {
  return { ...data, appearance: { theme: appearance.theme, mode: appearance.mode } };
}

/* ---------- Ritual do dia: missão e fechamento ---------- */

const ritualOf = (data: ForgeData, date: DateKey): DayRitual => data.rituals?.[date] ?? { missions: [] };
const withRitual = (data: ForgeData, date: DateKey, fn: (r: DayRitual) => DayRitual): ForgeData => ({
  ...data,
  rituals: { ...(data.rituals ?? {}), [date]: fn(ritualOf(data, date)) },
});

/** Define a missão do dia (até 3 itens). Mantém o "feito" das missões escritas que continuam. */
export function setMissions(data: ForgeData, date: DateKey, missions: Omit<Mission, "id">[]): ForgeData {
  return withRitual(data, date, (r) => ({
    ...r,
    missions: missions.slice(0, 3).map((m) => {
      const same = r.missions.find((x) => (m.activityId ? x.activityId === m.activityId : !x.activityId && x.title === m.title));
      return { id: same?.id ?? newId(), title: m.title.trim().slice(0, 80), ...(m.activityId ? { activityId: m.activityId } : { done: same?.done ?? false }) };
    }),
  }));
}

/** Marca ou desmarca uma missão escrita na hora (as da agenda são marcadas pelo compromisso). */
export function toggleMission(data: ForgeData, date: DateKey, id: string): ForgeData {
  return withRitual(data, date, (r) => ({ ...r, missions: r.missions.map((m) => (m.id === id && !m.activityId ? { ...m, done: !m.done } : m)) }));
}

/** Fecha o dia: nota, frase para amanhã e o aviso para o lembrete não tocar mais hoje. */
export function closeDay(
  data: ForgeData,
  date: DateKey,
  input: { mood: DayMood; tomorrow?: string; promiseTime?: string },
  now = new Date(),
): ForgeData {
  const text = input.tomorrow?.trim().slice(0, 140);
  const next = withRitual(data, date, (r) => ({
    ...r,
    closedAt: now.toISOString(),
    mood: input.mood,
    ...(text ? { tomorrow: text } : { tomorrow: undefined }),
  }));
  // Resumo da semana do dia fechado, para o lembrete de domingo.
  const start = weekStartOf(date);
  const end = addDaysKey(start, 6);
  const inWeek = (d: DateKey) => d >= start && d <= end;
  const week = {
    start,
    km: Math.round(next.training.runs.filter((r) => inWeek(r.date)).reduce((t, r) => t + r.distanceKm, 0) * 10) / 10,
    workouts: next.training.workouts.filter((w) => inWeek(w.date)).length,
    closed: Object.entries(next.rituals ?? {}).filter(([d, r]) => inWeek(d) && r.closedAt).length,
  };
  const prev = next.dailyReminder;
  const promise =
    text && input.promiseTime && /^\d{2}:\d{2}$/.test(input.promiseTime) ? { on: addDaysKey(date, 1), time: input.promiseTime, text } : undefined;
  const base = prev ?? (promise ? { enabled: false, time: "21:00" } : undefined);
  if (!base) return next;
  const { promise: oldPromise, ...rest } = base as DailyReminder;
  // Refazer o fechamento sem horário apaga a promessa daquele dia seguinte.
  const keep = oldPromise && oldPromise.on !== addDaysKey(date, 1) ? oldPromise : undefined;
  const finalPromise = promise ?? keep;
  return { ...next, dailyReminder: { ...rest, closedOn: date, week, ...(finalPromise ? { promise: finalPromise } : {}) } };
}

/** Reabre o dia para editar o fechamento. */
export function reopenDay(data: ForgeData, date: DateKey): ForgeData {
  const next = withRitual(data, date, (r) => ({ ...r, closedAt: undefined }));
  if (next.dailyReminder?.closedOn !== date) return next;
  const { closedOn: _drop, ...rest } = next.dailyReminder;
  void _drop;
  return { ...next, dailyReminder: rest };
}

/**
 * Os hábitos saíram do app: cada hábito ativo vira uma atividade da rotina (mesmo nome,
 * área, dias e horário) e o hábito é arquivado. O histórico dos dias anteriores fica guardado.
 */
export function habitsToActivities(data: ForgeData, now = new Date()): { data: ForgeData; moved: number } {
  const active = data.habits.filter((h) => !h.archivedAt);
  if (!active.length) return { data, moved: 0 };
  const iso = now.toISOString();
  const taken = new Set(data.activities.filter((a) => !a.archivedAt).map((a) => a.title.trim().toLocaleLowerCase("pt-BR")));
  let next = data;
  for (const h of active) {
    if (taken.has(h.title.trim().toLocaleLowerCase("pt-BR"))) continue;
    next = addActivity(
      next,
      { title: h.title, category: h.category, priority: "media", ...(h.targetTime ? { time: h.targetTime } : {}), recurrence: h.recurrence },
      now,
    );
  }
  return { data: { ...next, habits: next.habits.map((h) => (h.archivedAt ? h : { ...h, archivedAt: iso, updatedAt: iso })) }, moved: active.length };
}

/** Arquiva todos os hábitos ativos (somem do dia a dia; o histórico fica). */
export function archiveAllHabits(data: ForgeData, now = new Date()): ForgeData {
  const iso = now.toISOString();
  return { ...data, habits: data.habits.map((h) => (h.archivedAt ? h : { ...h, archivedAt: iso, updatedAt: iso })) };
}

/* ---------- Metas do ano ---------- */

export type GoalDraft = Omit<Goal, "id" | "createdAt" | "updatedAt" | "archivedAt">;

export function saveGoal(data: ForgeData, draft: GoalDraft, id?: string, now = new Date()): ForgeData {
  const iso = now.toISOString();
  const goals = data.goals ?? [];
  if (id) return { ...data, goals: goals.map((g) => (g.id === id ? { ...g, ...draft, id, updatedAt: iso } : g)) };
  return { ...data, goals: [...goals, { ...draft, id: newId(), createdAt: iso, updatedAt: iso }] };
}

export function archiveGoal(data: ForgeData, id: string, now = new Date()): ForgeData {
  const iso = now.toISOString();
  return { ...data, goals: (data.goals ?? []).map((g) => (g.id === id ? { ...g, archivedAt: iso, updatedAt: iso } : g)) };
}

export function bumpGoal(data: ForgeData, id: string, delta: number, now = new Date()): ForgeData {
  const iso = now.toISOString();
  return { ...data, goals: (data.goals ?? []).map((g) => (g.id === id ? { ...g, count: Math.max(0, (g.count ?? 0) + delta), updatedAt: iso } : g)) };
}

/** Conquista sem etapas: marca ou desmarca como feita. */
export function toggleGoalDone(data: ForgeData, id: string, today: string, now = new Date()): ForgeData {
  const iso = now.toISOString();
  return { ...data, goals: (data.goals ?? []).map((g) => (g.id === id ? { ...g, doneOn: g.doneOn ? undefined : today, updatedAt: iso } : g)) };
}

export function toggleGoalStep(data: ForgeData, id: string, stepId: string, today: string, now = new Date()): ForgeData {
  const iso = now.toISOString();
  return {
    ...data,
    goals: (data.goals ?? []).map((g) =>
      g.id === id
        ? { ...g, updatedAt: iso, steps: (g.steps ?? []).map((s) => (s.id === stepId ? (s.doneOn ? { id: s.id, title: s.title } : { ...s, doneOn: today }) : s)) }
        : g,
    ),
  };
}

/** Palavra de Ferro: grava a resposta do dia ("cumpri", "hoje não" ou apaga). */
export function setPalavraAnswer(data: ForgeData, c: JoinedChallenge, date: DateKey, answer: "yes" | "no" | null): ForgeData {
  const ch = challengesOf(data);
  return { ...data, challenges: { ...ch, checks: { ...ch.checks, [c.id]: { ...ch.checks[c.id], [date]: marksFor(c, answer) } } } };
}

/** Grava a palavra de um dia direto (quando a pessoa não deu na noite anterior). */
export function setPromiseFor(data: ForgeData, date: DateKey, text: string): ForgeData {
  const prev = addDaysKey(date, -1);
  const r = data.rituals?.[prev] ?? { missions: [] };
  return { ...data, rituals: { ...data.rituals, [prev]: { ...r, tomorrow: text.trim().slice(0, 140) || undefined } } };
}

/** Adiciona as fichas de um treino pronto em "Meus treinos" (editáveis como qualquer outra). */
export function addProgramPlans(
  data: ForgeData,
  plans: { title: string; exercises: WorkoutPlan["exercises"]; programId: string; order: number; kind?: "run" }[],
  now = new Date(),
): ForgeData {
  const ts = now.toISOString();
  return withTraining(data, (t) => ({ ...t, plans: [...(t.plans ?? []), ...plans.map((p) => ({ ...p, id: newId(), createdAt: ts, updatedAt: ts }))] }));
}


/* ---------- Rotinas de refeição, prato e lista de compras ---------- */

/** Troca o plano pelas refeições de uma rotina pronta (com as ideias do que comer). */
export function applyMealRoutine(data: ForgeData, routineId: string, meals: { name: string; time: string; ideas: string[] }[]): ForgeData {
  const plan = meals.map((m) => ({ id: newId(), name: m.name, time: m.time, ideas: m.ideas }));
  const key = (s: string) => s.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const used = new Set<string>();
  return withNutrition(data, (n) => ({
    ...n,
    plan,
    routineId,
    shopping: { checked: [], extra: n.shopping?.extra ?? [] },
    // Refeições já marcadas: se o nome bate com um horário da rotina nova, passam para ele.
    meals: n.meals.map((m) => {
      if (!m.plannedMealId) return m;
      const p = plan.find((x) => key(x.name) === key(m.name) && !used.has(`${m.date}|${x.id}`));
      if (!p) return { ...m, plannedMealId: undefined };
      used.add(`${m.date}|${p.id}`);
      return { ...m, plannedMealId: p.id };
    }),
  }));
}

export function leaveMealRoutine(data: ForgeData): ForgeData {
  return withNutrition(data, (n) => ({ ...n, routineId: undefined }));
}

export function toggleMealGroup(data: ForgeData, mealId: string, g: FoodGroup): ForgeData {
  return withNutrition(data, (n) => ({
    ...n,
    meals: n.meals.map((m) => {
      if (m.id !== mealId) return m;
      const has = m.groups?.includes(g);
      const groups = has ? (m.groups ?? []).filter((x) => x !== g) : [...(m.groups ?? []), g];
      return { ...m, groups: groups.length ? groups : undefined };
    }),
  }));
}

export function toggleShoppingItem(data: ForgeData, item: string): ForgeData {
  return withNutrition(data, (n) => {
    const s = n.shopping ?? { checked: [], extra: [] };
    const checked = s.checked.includes(item) ? s.checked.filter((x) => x !== item) : [...s.checked, item];
    return { ...n, shopping: { ...s, checked } };
  });
}

export function resetShopping(data: ForgeData): ForgeData {
  return withNutrition(data, (n) => ({ ...n, shopping: { checked: [], extra: n.shopping?.extra ?? [] } }));
}

export function addShoppingExtra(data: ForgeData, item: string): ForgeData {
  return withNutrition(data, (n) => {
    const s = n.shopping ?? { checked: [], extra: [] };
    const t = item.trim().slice(0, 80);
    if (!t || s.extra.includes(t)) return n;
    return { ...n, shopping: { ...s, extra: [...s.extra, t] } };
  });
}

export function removeShoppingExtra(data: ForgeData, item: string): ForgeData {
  return withNutrition(data, (n) => {
    const s = n.shopping ?? { checked: [], extra: [] };
    return { ...n, shopping: { checked: s.checked.filter((x) => x !== item), extra: s.extra.filter((x) => x !== item) } };
  });
}
