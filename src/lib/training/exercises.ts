/**
 * Biblioteca de exercícios de academia, em português.
 *
 * Fotos (posição inicial e final): free-exercise-db, de yuhonas, em domínio
 * público (Unlicense) — https://github.com/yuhonas/free-exercise-db. Ficam em
 * /public/exercicios/<img>-0.webp e -1.webp.
 * Animações 3D: feitas para o FORGE (personagem Mixamo), em /public/exercicios/anim-<id>.mp4.
 * Miniaturas: /public/exercicios/thumb-<id>.webp e thumb-grupo-<grupo>.webp.
 */

export type MuscleGroup =
  | "pernas"
  | "gluteos"
  | "peito"
  | "costas"
  | "ombros"
  | "biceps"
  | "triceps"
  | "abdomen"
  | "cardio";

export const GROUP_LABEL: Record<MuscleGroup, string> = {
  pernas: "Pernas",
  gluteos: "Glúteos",
  peito: "Peito",
  costas: "Costas",
  ombros: "Ombros",
  biceps: "Bíceps",
  triceps: "Tríceps",
  abdomen: "Abdômen",
  cardio: "Cardio",
};

export const GROUPS = Object.keys(GROUP_LABEL) as MuscleGroup[];

export interface CatalogExercise {
  id: string;
  name: string;
  group: MuscleGroup;
  equipment: string;
  /** Músculos trabalhados, em texto curto. */
  muscles: string;
  /** Dicas de execução, curtas. */
  cues: string[];
  /** Nome-base das fotos em /public/exercicios. */
  img: string;
  /** Tem animação 3D própria em /public/exercicios/anim-<id>.mp4. */
  anim?: boolean;
}

const E = (
  id: string,
  name: string,
  group: MuscleGroup,
  equipment: string,
  muscles: string,
  img: string,
  cues: string[],
  anim = false,
): CatalogExercise => ({ id, name, group, equipment, muscles, img, cues, anim });

export const EXERCISES: CatalogExercise[] = [
  // Pernas
  E("leg-press", "Leg press 45°", "pernas", "Máquina", "Quadríceps, glúteos e posteriores", "leg-press", [
    "Costas e quadril bem apoiados no banco o tempo todo.",
    "Pés na largura dos ombros, no meio da plataforma.",
    "Desça até os joelhos formarem cerca de 90° e empurre sem travar os joelhos.",
  ], true),
  E("agachamento-livre", "Agachamento livre", "pernas", "Barra", "Quadríceps, glúteos e core", "barbell-squat", [
    "Barra apoiada no trapézio, pés na largura dos ombros.",
    "Desça levando o quadril para trás, com o peito aberto.",
    "Joelhos acompanham a direção dos pés; suba empurrando o chão.",
  ], true),
  E("agachamento-smith", "Agachamento no Smith", "pernas", "Máquina Smith", "Quadríceps e glúteos", "smith-machine-squat", [
    "Pés um pouco à frente da barra.",
    "Desça controlando até a coxa ficar paralela ao chão.",
    "Mantenha a coluna neutra durante todo o movimento.",
  ]),
  E("hack", "Agachamento hack", "pernas", "Máquina", "Quadríceps e glúteos", "hack-squat", [
    "Costas e ombros encaixados no apoio.",
    "Desça devagar, sem tirar os calcanhares da plataforma.",
    "Suba sem travar os joelhos no topo.",
  ]),
  E("cadeira-extensora", "Cadeira extensora", "pernas", "Máquina", "Quadríceps", "leg-extensions", [
    "Ajuste o apoio logo acima do tornozelo.",
    "Estenda as pernas e segure um instante no topo.",
    "Volte devagar, sem deixar o peso bater.",
  ], true),
  E("mesa-flexora", "Mesa flexora", "pernas", "Máquina", "Posteriores da coxa", "lying-leg-curls", [
    "Quadril colado no banco durante todo o movimento.",
    "Puxe o apoio em direção ao glúteo.",
    "Desça controlando, sem estender totalmente de forma brusca.",
  ], true),
  E("cadeira-flexora", "Cadeira flexora", "pernas", "Máquina", "Posteriores da coxa", "seated-leg-curl", [
    "Joelho alinhado com o eixo da máquina.",
    "Flexione puxando o apoio para baixo e para trás.",
    "Retorne devagar até quase estender.",
  ]),
  E("panturrilha-em-pe", "Panturrilha em pé", "pernas", "Máquina", "Panturrilhas", "standing-calf-raises", [
    "Ponta dos pés no degrau, calcanhares livres.",
    "Suba o máximo possível e segure um instante.",
    "Desça alongando bem a panturrilha.",
  ], true),
  E("panturrilha-sentado", "Panturrilha sentado", "pernas", "Máquina", "Panturrilhas (sóleo)", "seated-calf-raise", [
    "Apoio sobre a parte de baixo das coxas.",
    "Eleve os calcanhares o máximo que conseguir.",
    "Desça devagar até alongar.",
  ]),
  E("panturrilha-leg", "Panturrilha no leg press", "pernas", "Máquina", "Panturrilhas", "calf-press-on-the-leg-press-machine", [
    "Só a ponta dos pés na parte de baixo da plataforma.",
    "Empurre com os tornozelos, joelhos quase estendidos.",
    "Nunca solte as travas de segurança com os pés nessa posição.",
  ]),
  E("stiff", "Stiff", "pernas", "Barra", "Posteriores da coxa e glúteos", "stiff-legged-barbell-deadlift", [
    "Joelhos levemente dobrados e fixos.",
    "Desça a barra rente às pernas levando o quadril para trás.",
    "Costas retas; suba contraindo glúteos.",
  ], true),
  E("terra-romeno", "Levantamento terra romeno", "pernas", "Barra", "Posteriores e glúteos", "romanian-deadlift", [
    "Comece em pé com a barra na altura do quadril.",
    "Empurre o quadril para trás até sentir alongar atrás da coxa.",
    "Volte estendendo o quadril, sem curvar as costas.",
  ]),
  E("terra", "Levantamento terra", "costas", "Barra", "Costas, glúteos e posteriores", "barbell-deadlift", [
    "Barra perto da canela, pés na largura do quadril.",
    "Costas retas e peito aberto antes de puxar.",
    "Suba empurrando o chão e estendendo quadril e joelhos juntos.",
  ]),
  E("terra-sumo", "Terra sumô", "gluteos", "Barra", "Glúteos, adutores e posteriores", "sumo-deadlift", [
    "Pés bem afastados, pontas para fora.",
    "Mãos por dentro das pernas, costas retas.",
    "Suba levando o quadril à frente no final.",
  ]),
  E("afundo", "Afundo com halteres", "pernas", "Halteres", "Quadríceps e glúteos", "dumbbell-lunges", [
    "Dê um passo à frente e desça o joelho de trás em direção ao chão.",
    "Tronco ereto, joelho da frente sobre o pé.",
    "Volte empurrando com a perna da frente.",
  ], true),
  E("bulgaro", "Agachamento búlgaro / avanço", "pernas", "Halteres", "Quadríceps e glúteos", "split-squat-with-dumbbells", [
    "Pés afastados em base dividida.",
    "Desça em linha reta, sem projetar o tronco.",
    "Faça todas as repetições de um lado e troque.",
  ]),
  E("agachamento-goblet", "Agachamento goblet", "pernas", "Kettlebell ou halter", "Quadríceps, glúteos e core", "goblet-squat", [
    "Segure o peso junto ao peito.",
    "Desça entre as pernas com o tronco ereto.",
    "Cotovelos por dentro dos joelhos no ponto mais baixo.",
  ]),
  // Glúteos
  E("elevacao-pelvica", "Elevação pélvica", "gluteos", "Barra e banco", "Glúteos", "barbell-hip-thrust", [
    "Parte de cima das costas apoiada no banco, barra sobre o quadril.",
    "Suba o quadril até alinhar tronco e coxas.",
    "Contraia os glúteos no topo e desça controlando.",
  ], true),
  E("abdutora", "Cadeira abdutora", "gluteos", "Máquina", "Glúteo médio", "thigh-abductor", [
    "Costas apoiadas, pernas por dentro dos apoios.",
    "Abra as pernas e segure um instante.",
    "Feche devagar, sem bater o peso.",
  ]),
  E("adutora", "Cadeira adutora", "pernas", "Máquina", "Adutores da coxa", "thigh-adductor", [
    "Pernas por fora dos apoios.",
    "Feche as pernas contraindo a parte interna da coxa.",
    "Abra devagar até sentir alongar.",
  ]),
  E("gluteo-4-apoios", "Glúteo 4 apoios", "gluteos", "Peso do corpo", "Glúteos", "glute-kickback", [
    "Apoie mãos e joelhos no chão, costas neutras.",
    "Leve uma perna para trás e para cima.",
    "Não arqueie a lombar; volte devagar.",
  ]),
  // Peito
  E("supino-reto", "Supino reto", "peito", "Barra", "Peitoral, ombros e tríceps", "barbell-bench-press---medium-grip", [
    "Pés no chão, escápulas encaixadas no banco.",
    "Desça a barra até tocar o meio do peito.",
    "Empurre para cima sem tirar o quadril do banco.",
  ], true),
  E("supino-inclinado", "Supino inclinado", "peito", "Barra", "Peitoral superior e ombros", "barbell-incline-bench-press---medium-grip", [
    "Banco a cerca de 30–45°.",
    "Desça a barra até a parte de cima do peito.",
    "Empurre em linha reta, cotovelos levemente fechados.",
  ]),
  E("supino-declinado", "Supino declinado", "peito", "Barra", "Peitoral inferior", "decline-barbell-bench-press", [
    "Pernas presas no apoio do banco.",
    "Desça a barra até a parte de baixo do peito.",
    "Empurre controlando, sem quicar a barra.",
  ]),
  E("supino-halteres", "Supino com halteres", "peito", "Halteres", "Peitoral, ombros e tríceps", "dumbbell-bench-press", [
    "Halteres ao lado do peito, punhos firmes.",
    "Empurre para cima aproximando os halteres.",
    "Desça devagar até sentir alongar o peito.",
  ]),
  E("supino-inclinado-halteres", "Supino inclinado com halteres", "peito", "Halteres", "Peitoral superior", "incline-dumbbell-press", [
    "Banco inclinado, halteres na altura do peito.",
    "Empurre para cima e um pouco para dentro.",
    "Desça controlando a amplitude.",
  ]),
  E("supino-maquina", "Supino na máquina", "peito", "Máquina", "Peitoral e tríceps", "machine-bench-press", [
    "Ajuste o banco para os punhos ficarem na altura do peito.",
    "Empurre sem travar os cotovelos.",
    "Volte devagar até alongar o peito.",
  ]),
  E("voador", "Voador (peck deck)", "peito", "Máquina", "Peitoral", "butterfly", [
    "Costas apoiadas, cotovelos levemente dobrados.",
    "Feche os braços à frente do peito.",
    "Abra devagar até a linha dos ombros.",
  ], true),
  E("crucifixo", "Crucifixo com halteres", "peito", "Halteres", "Peitoral", "dumbbell-flyes", [
    "Deitado, halteres acima do peito, cotovelos levemente dobrados.",
    "Abra os braços em arco até sentir alongar.",
    "Feche como se abraçasse uma árvore.",
  ]),
  E("crossover", "Crossover", "peito", "Polia", "Peitoral", "cable-crossover", [
    "Um passo à frente, tronco levemente inclinado.",
    "Traga as alças à frente do corpo em arco.",
    "Volte devagar, sem deixar os ombros irem para frente.",
  ]),
  E("flexao", "Flexão de braço", "peito", "Peso do corpo", "Peitoral, ombros e tríceps", "pushups", [
    "Mãos um pouco mais abertas que os ombros.",
    "Corpo reto da cabeça aos pés.",
    "Desça até o peito quase tocar o chão e suba.",
  ]),
  E("paralelas", "Paralelas", "peito", "Barras paralelas", "Peitoral inferior e tríceps", "dips---chest-version", [
    "Tronco levemente inclinado à frente.",
    "Desça até os cotovelos formarem 90°.",
    "Suba empurrando sem balançar o corpo.",
  ]),
  // Costas
  E("puxada-frente", "Puxada frente", "costas", "Polia", "Dorsais e bíceps", "wide-grip-lat-pulldown", [
    "Pegada aberta, coxas presas no apoio.",
    "Puxe a barra até a parte de cima do peito.",
    "Suba devagar até estender os braços.",
  ], true),
  E("puxada-triangulo", "Puxada com triângulo", "costas", "Polia", "Dorsais e bíceps", "close-grip-front-lat-pulldown", [
    "Pegada fechada, peito aberto.",
    "Puxe levando os cotovelos para baixo e para trás.",
    "Volte controlando.",
  ]),
  E("remada-baixa", "Remada baixa", "costas", "Polia", "Dorsais, romboides e bíceps", "seated-cable-rows", [
    "Joelhos levemente dobrados, coluna reta.",
    "Puxe a alça até o abdômen, juntando as escápulas.",
    "Estenda os braços sem curvar as costas.",
  ], true),
  E("remada-curvada", "Remada curvada", "costas", "Barra", "Dorsais e romboides", "bent-over-barbell-row", [
    "Tronco inclinado à frente, costas retas.",
    "Puxe a barra em direção ao umbigo.",
    "Desça devagar até estender os braços.",
  ]),
  E("remada-unilateral", "Remada unilateral (serrote)", "costas", "Halter", "Dorsais", "one-arm-dumbbell-row", [
    "Mão e joelho apoiados no banco.",
    "Puxe o halter ao lado do corpo, cotovelo rente.",
    "Desça alongando sem girar o tronco.",
  ]),
  E("barra-fixa", "Barra fixa", "costas", "Barra fixa", "Dorsais e bíceps", "pullups", [
    "Pegada um pouco mais aberta que os ombros.",
    "Puxe até o queixo passar da barra.",
    "Desça controlando até estender os braços.",
  ]),
  E("barra-supinada", "Barra fixa supinada", "costas", "Barra fixa", "Dorsais e bíceps", "chin-up", [
    "Palmas voltadas para você.",
    "Puxe o peito em direção à barra.",
    "Desça devagar, sem balançar.",
  ]),
  E("lombar", "Hiperextensão lombar", "costas", "Banco romano", "Lombar e glúteos", "hyperextensions-back-extensions", [
    "Quadril apoiado na borda do banco.",
    "Desça o tronco com as costas retas.",
    "Suba até alinhar o corpo, sem hiperestender.",
  ]),
  // Ombros
  E("desenvolvimento-maquina", "Desenvolvimento na máquina", "ombros", "Máquina", "Deltoides e tríceps", "machine-shoulder-military-press", [
    "Ajuste o banco para as alças ficarem na altura dos ombros.",
    "Empurre para cima sem travar os cotovelos.",
    "Desça devagar até a linha das orelhas.",
  ]),
  E("desenvolvimento-halteres", "Desenvolvimento com halteres", "ombros", "Halteres", "Deltoides e tríceps", "dumbbell-shoulder-press", [
    "Halteres na altura das orelhas, palmas à frente.",
    "Empurre para cima aproximando os halteres.",
    "Desça controlando, sem arquear a lombar.",
  ], true),
  E("arnold", "Desenvolvimento Arnold", "ombros", "Halteres", "Deltoides", "arnold-dumbbell-press", [
    "Comece com as palmas voltadas para você.",
    "Gire os punhos enquanto empurra para cima.",
    "Volte girando no caminho inverso.",
  ]),
  E("elevacao-lateral", "Elevação lateral", "ombros", "Halteres", "Deltoide lateral", "side-lateral-raise", [
    "Cotovelos levemente dobrados.",
    "Eleve os braços pelas laterais até a altura dos ombros.",
    "Desça devagar, sem balançar o corpo.",
  ], true),
  E("elevacao-frontal", "Elevação frontal", "ombros", "Halteres", "Deltoide anterior", "front-dumbbell-raise", [
    "Halteres à frente das coxas.",
    "Eleve um braço de cada vez até a altura dos ombros.",
    "Desça controlando.",
  ]),
  E("crucifixo-inverso", "Crucifixo inverso", "ombros", "Halteres", "Deltoide posterior e romboides", "reverse-flyes", [
    "Tronco inclinado à frente, costas retas.",
    "Abra os braços para os lados juntando as escápulas.",
    "Volte devagar.",
  ]),
  E("face-pull", "Face pull", "ombros", "Polia com corda", "Deltoide posterior e manguito", "face-pull", [
    "Corda na altura do rosto.",
    "Puxe em direção ao rosto abrindo as mãos.",
    "Cotovelos altos; volte controlando.",
  ]),
  E("remada-alta", "Remada alta", "ombros", "Barra", "Deltoides e trapézio", "upright-barbell-row", [
    "Pegada na largura dos ombros.",
    "Puxe a barra rente ao corpo até o peito.",
    "Cotovelos sempre acima dos punhos.",
  ]),
  E("encolhimento", "Encolhimento", "ombros", "Barra", "Trapézio", "barbell-shrug", [
    "Braços estendidos, barra à frente das coxas.",
    "Eleve os ombros em direção às orelhas.",
    "Segure um instante e desça.",
  ]),
  // Bíceps
  E("rosca-direta", "Rosca direta", "biceps", "Barra", "Bíceps", "barbell-curl", [
    "Cotovelos colados ao corpo.",
    "Suba a barra sem balançar o tronco.",
    "Desça devagar até estender os braços.",
  ], true),
  E("rosca-alternada", "Rosca alternada", "biceps", "Halteres", "Bíceps", "dumbbell-bicep-curl", [
    "Um braço de cada vez, palmas para cima.",
    "Cotovelo parado ao lado do corpo.",
    "Desça controlando.",
  ]),
  E("rosca-martelo", "Rosca martelo", "biceps", "Halteres", "Bíceps e antebraço", "hammer-curls", [
    "Palmas voltadas uma para a outra.",
    "Suba sem mexer os cotovelos.",
    "Desça devagar.",
  ]),
  E("rosca-scott", "Rosca Scott", "biceps", "Barra W e banco Scott", "Bíceps", "preacher-curl", [
    "Braços apoiados no banco Scott.",
    "Suba a barra contraindo o bíceps.",
    "Desça sem estender totalmente de forma brusca.",
  ]),
  // Tríceps
  E("triceps-pulley", "Tríceps pulley", "triceps", "Polia", "Tríceps", "triceps-pushdown", [
    "Cotovelos colados ao corpo.",
    "Empurre a barra para baixo até estender os braços.",
    "Suba devagar até os cotovelos formarem 90°.",
  ], true),
  E("triceps-corda", "Tríceps corda", "triceps", "Polia com corda", "Tríceps", "triceps-pushdown---rope-attachment", [
    "Cotovelos parados ao lado do corpo.",
    "Empurre para baixo abrindo a corda no final.",
    "Volte controlando.",
  ]),
  E("triceps-testa", "Tríceps testa", "triceps", "Barra W", "Tríceps", "lying-triceps-press", [
    "Deitado, braços estendidos acima do peito.",
    "Dobre os cotovelos levando a barra em direção à testa.",
    "Estenda sem abrir os cotovelos.",
  ]),
  E("triceps-frances", "Tríceps francês", "triceps", "Halter", "Tríceps", "standing-dumbbell-triceps-extension", [
    "Halter acima da cabeça com as duas mãos.",
    "Desça atrás da cabeça dobrando os cotovelos.",
    "Estenda os braços sem mexer os cotovelos.",
  ]),
  E("triceps-banco", "Tríceps no banco", "triceps", "Banco", "Tríceps", "bench-dips", [
    "Mãos na borda do banco, pernas à frente.",
    "Desça o corpo dobrando os cotovelos.",
    "Suba empurrando com os tríceps.",
  ]),
  E("supino-fechado", "Supino fechado", "triceps", "Barra", "Tríceps e peitoral", "close-grip-barbell-bench-press", [
    "Pegada na largura dos ombros.",
    "Desça a barra com os cotovelos rentes ao corpo.",
    "Empurre estendendo os braços.",
  ]),
  // Abdômen
  E("abdominal", "Abdominal crunch", "abdomen", "Peso do corpo", "Abdômen", "crunches", [
    "Deitado, joelhos dobrados.",
    "Tire os ombros do chão contraindo o abdômen.",
    "Não puxe o pescoço com as mãos.",
  ], true),
  E("abdominal-polia", "Abdominal na polia", "abdomen", "Polia com corda", "Abdômen", "cable-crunch", [
    "Ajoelhado, corda ao lado da cabeça.",
    "Flexione o tronco levando os cotovelos aos joelhos.",
    "Volte devagar.",
  ]),
  E("prancha", "Prancha", "abdomen", "Peso do corpo", "Abdômen e core", "plank", [
    "Antebraços no chão, cotovelos sob os ombros.",
    "Corpo reto, sem deixar o quadril cair.",
    "Respire normalmente e segure o tempo combinado.",
  ]),
  E("elevacao-pernas", "Elevação de pernas na barra", "abdomen", "Barra fixa", "Abdômen", "hanging-leg-raise", [
    "Pendurado na barra, sem balançar.",
    "Eleve as pernas até a altura do quadril.",
    "Desça devagar.",
  ]),
  E("russian-twist", "Russian twist", "abdomen", "Peso do corpo", "Oblíquos", "russian-twist", [
    "Sentado, tronco inclinado para trás.",
    "Gire o tronco de um lado para o outro.",
    "Mantenha o abdômen contraído.",
  ]),
  E("escalador", "Escalador", "abdomen", "Peso do corpo", "Core e cardio", "mountain-climbers", [
    "Posição de prancha alta.",
    "Leve um joelho de cada vez em direção ao peito.",
    "Ritmo constante, quadril baixo.",
  ]),
  // Cardio
  E("esteira", "Esteira", "cardio", "Esteira", "Cardio", "jogging-treadmill", [
    "Comece caminhando para aquecer.",
    "Mantenha a postura ereta, sem segurar no apoio.",
    "Aumente a velocidade aos poucos.",
  ]),
  E("bike", "Bicicleta ergométrica", "cardio", "Bicicleta", "Cardio", "recumbent-bike", [
    "Ajuste o banco para o joelho ficar quase estendido embaixo.",
    "Pedale em ritmo constante.",
    "Varie a carga para intervalos.",
  ]),
  E("eliptico", "Elíptico", "cardio", "Elíptico", "Cardio", "elliptical-trainer", [
    "Pés apoiados por inteiro nos pedais.",
    "Movimento contínuo, braços acompanhando.",
    "Mantenha o tronco ereto.",
  ]),
  E("remo", "Remo ergômetro", "cardio", "Remo", "Cardio, costas e pernas", "rowing-stationary", [
    "Empurre primeiro com as pernas, depois puxe com os braços.",
    "Volte na ordem inversa: braços, tronco, pernas.",
    "Costas retas o tempo todo.",
  ]),
  E("escada", "Escada (simulador)", "cardio", "Escada", "Cardio e pernas", "stairmaster", [
    "Pise com o pé inteiro em cada degrau.",
    "Evite apoiar o peso do corpo nas mãos.",
    "Ritmo que permita conversar com esforço.",
  ]),
];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));

export function findExercise(id: string | undefined): CatalogExercise | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** Procura no catálogo pelo nome (ignora acentos e maiúsculas). */
export function findExerciseByName(name: string): CatalogExercise | undefined {
  const k = normalize(name);
  return EXERCISES.find((e) => normalize(e.name) === k);
}

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function searchExercises(query: string, group?: MuscleGroup): CatalogExercise[] {
  const q = normalize(query);
  return EXERCISES.filter(
    (e) =>
      (!group || e.group === group) &&
      (!q || normalize(e.name).includes(q) || normalize(e.muscles).includes(q) || normalize(e.equipment).includes(q)),
  );
}

export function photoUrls(e: CatalogExercise): [string, string] {
  return [`/exercicios/${e.img}-0.webp`, `/exercicios/${e.img}-1.webp`];
}

/** Miniatura com o personagem 3D: o quadro da animação ou, sem animação, o grupo muscular destacado. */
export function thumbUrl(e: CatalogExercise): string {
  return e.anim ? `/exercicios/thumb-${e.id}.webp` : `/exercicios/thumb-grupo-${e.group}.webp`;
}

export function animUrl(e: CatalogExercise): string | undefined {
  return e.anim ? `/exercicios/anim-${e.id}.mp4` : undefined;
}
