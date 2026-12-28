import type { FoodGroup, MealLog } from "@/lib/domain/types";

export interface RoutineMeal {
  name: string;
  time: string;
  ideas: string[];
}

export interface MealRoutine {
  id: string;
  name: string;
  pitch: string;
  /** Para quem é. */
  fit: string;
  meals: RoutineMeal[];
  /** As regras que fazem a diferença. */
  rules: string[];
  shopping: { cat: string; items: string[] }[];
}

const RULES_BARRIGA = [
  "Metade do prato de verduras e legumes no almoço e no jantar.",
  "Proteína em todas as refeições: ovo, frango, carne magra, peixe, iogurte.",
  "Carboidrato na medida: 2 a 3 colheres de arroz, com feijão. Mais perto do treino, menos à noite.",
  "Água o dia todo. Refrigerante e suco de caixinha só de vez em quando.",
  "Doce e fritura no máximo numa refeição livre na semana.",
  "Álcool atrapalha muito: quanto menos, melhor.",
  "Depois do jantar, cozinha fechada. Dormir bem também emagrece.",
];

const SHOP_BASE = [
  { cat: "Proteínas", items: ["Ovos (2 dúzias)", "Peito de frango", "Carne magra (patinho ou alcatra)", "Peixe ou atum em lata", "Iogurte natural"] },
  { cat: "Frutas", items: ["Banana", "Maçã", "Mamão", "Laranja ou mexerica"] },
  { cat: "Verduras e legumes", items: ["Alface ou folhas", "Tomate", "Cenoura", "Brócolis", "Abobrinha", "Cebola e alho"] },
  { cat: "Carboidratos", items: ["Arroz", "Feijão", "Batata-doce", "Aveia", "Pão integral", "Tapioca"] },
  { cat: "Outros", items: ["Castanhas", "Pasta de amendoim", "Azeite", "Café"] },
];

export const MEAL_ROUTINES: MealRoutine[] = [
  {
    id: "barriga-noite",
    name: "Quem treina à noite",
    fit: "Corrida cedo, trabalho durante o dia e academia à noite",
    pitch: "Comida de verdade em horários fixos, com proteína o dia todo e menos carboidrato à noite.",
    meals: [
      { name: "Antes da corrida", time: "05:10", ideas: ["Café preto + 1 banana", "Café preto (se correr em jejum leve)"] },
      { name: "Café da manhã", time: "06:30", ideas: ["3 ovos mexidos + 1 fatia de pão integral + 1 fruta", "Iogurte natural + 2 colheres de aveia + banana", "Tapioca pequena com 2 ovos + café"] },
      { name: "Lanche da manhã", time: "10:00", ideas: ["1 fruta + um punhado de castanhas", "Iogurte natural", "2 ovos cozidos + 1 fruta"] },
      { name: "Almoço", time: "13:00", ideas: ["Metade do prato salada e legumes + 1 palma de frango ou carne + 2 a 3 colheres de arroz e feijão", "Peixe + legumes + batata-doce"] },
      { name: "Lanche da tarde", time: "16:30", ideas: ["Sanduíche de pão integral com frango ou atum", "Iogurte + fruta", "2 ovos + 1 fruta"] },
      { name: "Antes do treino", time: "19:30", ideas: ["Banana + 1 colher de pasta de amendoim", "1 fatia de pão integral + ovo"] },
      { name: "Jantar pós-treino", time: "21:30", ideas: ["Frango ou carne + muitos legumes + batata ou arroz (pouco)", "Omelete de 3 ovos com legumes + salada", "Peixe + salada + batata-doce pequena"] },
    ],
    rules: RULES_BARRIGA,
    shopping: SHOP_BASE,
  },
  {
    id: "barriga-manha",
    name: "Quem treina de manhã",
    fit: "Treino logo cedo e o resto do dia mais tranquilo",
    pitch: "Carboidrato concentrado depois do treino e refeições mais leves no fim do dia.",
    meals: [
      { name: "Antes do treino", time: "06:00", ideas: ["Café preto + 1 banana", "1 fatia de pão integral + café"] },
      { name: "Café pós-treino", time: "07:30", ideas: ["3 ovos + pão integral + fruta", "Iogurte + aveia + fruta"] },
      { name: "Almoço", time: "12:30", ideas: ["Metade do prato salada e legumes + proteína + arroz e feijão", "Carne magra + legumes + batata-doce"] },
      { name: "Lanche da tarde", time: "16:00", ideas: ["Fruta + castanhas", "Iogurte natural", "Ovos cozidos"] },
      { name: "Jantar", time: "19:30", ideas: ["Proteína + muitos legumes, pouco carboidrato", "Omelete com legumes + salada", "Sopa de legumes com frango"] },
    ],
    rules: RULES_BARRIGA,
    shopping: SHOP_BASE,
  },
  {
    id: "equilibrada",
    name: "Comer bem, sem dieta",
    fit: "Quem quer só organizar a alimentação",
    pitch: "Quatro refeições simples e equilibradas, sem cortar nada.",
    meals: [
      { name: "Café da manhã", time: "07:00", ideas: ["Ovos + pão + fruta", "Iogurte + aveia + fruta"] },
      { name: "Almoço", time: "12:30", ideas: ["Arroz, feijão, proteína e salada", "Macarrão com carne e salada"] },
      { name: "Lanche", time: "16:00", ideas: ["Fruta + iogurte", "Sanduíche natural"] },
      { name: "Jantar", time: "20:00", ideas: ["Proteína + legumes + arroz", "Omelete + salada"] },
    ],
    rules: ["Prato colorido: verdura, proteína e carboidrato.", "Fruta todo dia.", "Água ao longo do dia.", "Coma devagar e pare quando estiver satisfeito."],
    shopping: SHOP_BASE,
  },
];

export const findRoutine = (id: string | undefined) => MEAL_ROUTINES.find((r) => r.id === id);

export const GROUPS: { id: FoodGroup; label: string; short: string }[] = [
  { id: "proteina", label: "Proteína", short: "Proteína" },
  { id: "vegetais", label: "Verduras e legumes", short: "Verdura" },
  { id: "carbo", label: "Carboidrato", short: "Carbo" },
  { id: "fruta", label: "Fruta", short: "Fruta" },
];

/** O prato do dia: em quantas refeições apareceu cada grupo, e uma dica curta. */
export function plateOf(meals: MealLog[]) {
  const tagged = meals.filter((m) => m.groups?.length);
  const count = Object.fromEntries(GROUPS.map((g) => [g.id, tagged.filter((m) => m.groups!.includes(g.id)).length])) as Record<FoodGroup, number>;
  const n = tagged.length;
  let tip = "";
  if (!n) tip = "Marque o que teve em cada refeição para ver o seu prato.";
  else if (count.proteina < n) tip = `Proteína em ${count.proteina} de ${n} ${n === 1 ? "refeição" : "refeições"}. Ela segura a fome e protege o músculo.`;
  else if (!count.vegetais) tip = "Faltou verdura hoje. Capricha na salada no próximo prato.";
  else if (!count.fruta) tip = "Ainda sem fruta hoje. Uma no lanche já resolve.";
  else tip = "Prato equilibrado hoje. É assim que o resultado vem.";
  return { count, n, tip };
}

/* ---------- Fotos dos pratos (geradas para as ideias das rotinas) ---------- */

const PHOTO_BY_IDEA: [string, string][] = [
  ["Café preto + 1 banana", "cafe-banana"],
  ["3 ovos mexidos + 1 fatia de pão integral + 1 fruta", "ovos-pao-fruta"],
  ["3 ovos + pão integral + fruta", "ovos-pao-fruta"],
  ["Ovos + pão + fruta", "ovos-pao-fruta"],
  ["Iogurte natural + 2 colheres de aveia + banana", "iogurte-aveia"],
  ["Iogurte + aveia + fruta", "iogurte-aveia"],
  ["Iogurte + fruta", "iogurte-aveia"],
  ["Fruta + iogurte", "iogurte-aveia"],
  ["Tapioca pequena com 2 ovos + café", "tapioca-ovos-cafe"],
  ["1 fruta + um punhado de castanhas", "fruta-castanhas"],
  ["Fruta + castanhas", "fruta-castanhas"],
  ["2 ovos cozidos + 1 fruta", "ovos-cozidos-laranja"],
  ["2 ovos + 1 fruta", "ovos-cozidos-laranja"],
  ["Ovos cozidos", "ovos-cozidos-laranja"],
  ["Metade do prato salada e legumes + 1 palma de frango ou carne + 2 a 3 colheres de arroz e feijão", "almoco-frango-salada"],
  ["Metade do prato salada e legumes + proteína + arroz e feijão", "almoco-frango-salada"],
  ["Arroz, feijão, proteína e salada", "almoco-frango-salada"],
  ["Peixe + legumes + batata-doce", "peixe-batata-doce"],
  ["Peixe + salada + batata-doce pequena", "peixe-batata-doce"],
  ["Sanduíche de pão integral com frango ou atum", "sanduiche-frango"],
  ["Banana + 1 colher de pasta de amendoim", "banana-amendoim"],
  ["Frango ou carne + muitos legumes + batata ou arroz (pouco)", "jantar-frango-legumes"],
  ["Proteína + muitos legumes, pouco carboidrato", "jantar-frango-legumes"],
  ["Proteína + legumes + arroz", "jantar-frango-legumes"],
  ["Omelete de 3 ovos com legumes + salada", "omelete-salada"],
  ["Omelete com legumes + salada", "omelete-salada"],
  ["Omelete + salada", "omelete-salada"],
];
const keyOf = (s: string) => s.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const PHOTOS = new Map(PHOTO_BY_IDEA.map(([idea, file]) => [keyOf(idea), `/meals/${file}.webp`]));

/** A foto do prato de uma ideia, se houver. */
export const photoFor = (idea: string): string | undefined => PHOTOS.get(keyOf(idea));
