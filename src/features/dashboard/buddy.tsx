import type { CategoryId } from "@/lib/domain/types";
import { cn } from "@/components/ui/cn";

export type Scene = "trabalho" | "corrida" | "academia" | "refeicao" | "estudo" | "sono" | "fe" | "pessoal";

const norm = (s: string) => s.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Escolhe a cena do bonequinho pelo nome da atividade e, se não der, pela categoria. */
export function sceneFor(title: string, category: CategoryId): Scene {
  const t = norm(title);
  if (/corr|run|cooper|trote/.test(t)) return "corrida";
  if (/acad|musc|treino|gym|malha|crossfit|funcional/.test(t)) return "academia";
  if (/dorm|sono|deitar|cama|descans/.test(t)) return "sono";
  if (/almo|jant|cafe|lanche|refei|comer|ceia|marmita/.test(t)) return "refeicao";
  if (/estud|leitur|\bler\b|livro|faculdade|aula|curso/.test(t)) return "estudo";
  if (/ora[cç]|devoc|biblia|medit|igreja|culto|gratid/.test(t)) return "fe";
  if (/trabalh|reuni|expediente|codigo|programa|projeto|freela/.test(t)) return "trabalho";
  switch (category) {
    case "treino":
      return "academia";
    case "alimentacao":
      return "refeicao";
    case "estudos":
      return "estudo";
    case "fe":
      return "fe";
    case "trabalho":
    case "financas":
      return "trabalho";
    default:
      return "pessoal";
  }
}

const LABEL: Record<Scene, string> = {
  trabalho: "digitando no computador",
  corrida: "correndo",
  academia: "fazendo agachamento",
  refeicao: "comendo",
  estudo: "lendo um livro",
  sono: "dormindo",
  fe: "em oração",
  pessoal: "se alongando",
};

const o = (x: number, y: number) => ({ transformOrigin: `${x}px ${y}px` });

/** Bonequinho animado do card "Agora": uma cena para cada tipo de rotina. */
export function Buddy({ scene, className }: { scene: Scene; className?: string }) {
  return (
    <svg viewBox="0 0 120 100" role="img" aria-label={`Bonequinho ${LABEL[scene]}`} className={cn("buddy", className)}>
      <line x1="8" y1="93" x2="114" y2="93" className="bd-floor" />
      {scene === "trabalho" && (
        <g>
          <line className="bd-o" x1="58" y1="66" x2="116" y2="66" />
          <line className="bd-o" x1="108" y1="66" x2="108" y2="92" />
          <rect className="bd-of" x="80" y="42" width="28" height="20" rx="2" />
          <line className="bd-o" x1="76" y1="64" x2="104" y2="64" />
          <rect className="bd-scr bd-blink" x="84" y="47" width="12" height="2.5" rx="1" />
          <rect className="bd-scr bd-blink" x="84" y="52" width="18" height="2.5" rx="1" style={{ animationDelay: ".3s", animationDuration: "1.6s" }} />
          <rect className="bd-scr bd-blink" x="84" y="57" width="9" height="2.5" rx="1" style={{ animationDelay: ".6s", animationDuration: "1s" }} />
          <line className="bd-o" x1="36" y1="66" x2="36" y2="92" />
          <line className="bd-o" x1="36" y1="66" x2="54" y2="66" />
          <circle className="bd-kf bd-nod" cx="52" cy="33" r="9" style={o(50, 44)} />
          <path className="bd-k" d="M50 44 L47 64 L66 64 L66 90" />
          <path className="bd-k bd-type" d="M50 48 L62 57 L78 60" />
        </g>
      )}
      {scene === "corrida" && (
        <g>
          <line className="bd-o bd-speed" x1="88" y1="40" x2="104" y2="40" />
          <line className="bd-o bd-speed" x1="94" y1="54" x2="112" y2="54" style={{ animationDelay: ".25s" }} />
          <line className="bd-o bd-speed" x1="90" y1="68" x2="104" y2="68" style={{ animationDelay: ".5s" }} />
          <g className="bd-bob">
            <line className="bd-k bd-swa" x1="60" y1="64" x2="60" y2="90" style={o(60, 64)} />
            <line className="bd-k bd-swb" x1="60" y1="64" x2="60" y2="90" style={o(60, 64)} />
            <line className="bd-k" x1="62" y1="42" x2="60" y2="64" />
            <line className="bd-k bd-swb" x1="62" y1="46" x2="62" y2="62" style={o(62, 46)} />
            <line className="bd-k bd-swa" x1="62" y1="46" x2="62" y2="62" style={o(62, 46)} />
            <circle className="bd-kf" cx="64" cy="31" r="9" />
          </g>
        </g>
      )}
      {scene === "academia" && (
        <g>
          <line className="bd-k" x1="60" y1="68" x2="50" y2="91" />
          <line className="bd-k" x1="60" y1="68" x2="70" y2="91" />
          <g className="bd-squat">
            <line className="bd-k" x1="60" y1="42" x2="60" y2="70" />
            <line className="bd-o" x1="28" y1="46" x2="92" y2="46" />
            <rect className="bd-of" x="26" y="37" width="7" height="18" rx="2" />
            <rect className="bd-of" x="87" y="37" width="7" height="18" rx="2" />
            <path className="bd-k" d="M60 48 L48 52 L46 46" />
            <path className="bd-k" d="M60 48 L72 52 L74 46" />
            <circle className="bd-kf" cx="60" cy="30" r="9" />
          </g>
        </g>
      )}
      {scene === "refeicao" && (
        <g>
          <line className="bd-o" x1="62" y1="68" x2="112" y2="68" />
          <line className="bd-o" x1="104" y1="68" x2="104" y2="92" />
          <path className="bd-of" d="M78 58 h22 a11 9 0 0 1 -22 0 z" />
          <path className="bd-o bd-steam" d="M84 52 q-3 -4 0 -8" />
          <path className="bd-o bd-steam" d="M93 52 q-3 -4 0 -8" style={{ animationDelay: ".6s" }} />
          <line className="bd-o" x1="36" y1="66" x2="36" y2="92" />
          <line className="bd-o" x1="36" y1="66" x2="54" y2="66" />
          <circle className="bd-kf" cx="52" cy="33" r="9" />
          <path className="bd-k" d="M50 44 L47 64 L64 64 L64 90" />
          <line className="bd-k" x1="51" y1="48" x2="60" y2="58" />
          <g className="bd-spoon" style={o(60, 58)}>
            <line className="bd-k" x1="60" y1="58" x2="76" y2="56" />
            <line className="bd-o" x1="76" y1="56" x2="84" y2="55" />
          </g>
        </g>
      )}
      {scene === "estudo" && (
        <g>
          <line className="bd-o" x1="36" y1="66" x2="36" y2="92" />
          <line className="bd-o" x1="36" y1="66" x2="54" y2="66" />
          <circle className="bd-kf bd-nod" cx="53" cy="33" r="9" style={{ ...o(52, 42), animationDuration: "3s" }} />
          <path className="bd-k" d="M50 44 L47 64 L66 64 L66 90" />
          <path className="bd-k" d="M51 48 L64 56 L72 50" />
          <rect className="bd-of" x="70" y="36" width="12" height="18" rx="1.5" />
          <rect className="bd-tint" x="82" y="36" width="12" height="18" rx="1.5" />
          <rect className="bd-mid bd-page" x="82" y="36" width="12" height="18" rx="1.5" style={o(82, 45)} />
        </g>
      )}
      {scene === "sono" && (
        <g>
          <rect className="bd-o" x="14" y="70" width="96" height="10" rx="3" />
          <line className="bd-o" x1="16" y1="80" x2="16" y2="92" />
          <line className="bd-o" x1="108" y1="80" x2="108" y2="92" />
          <rect className="bd-tint" x="18" y="58" width="22" height="12" rx="5" />
          <circle className="bd-kf" cx="32" cy="58" r="9" />
          <rect className="bd-of bd-breathe" x="40" y="56" width="66" height="15" rx="6" style={o(72, 71)} />
          <text className="bd-z" x="46" y="44" fontSize="11">z</text>
          <text className="bd-z" x="54" y="38" fontSize="14" style={{ animationDelay: ".8s" }}>z</text>
          <text className="bd-z" x="62" y="32" fontSize="17" style={{ animationDelay: "1.6s" }}>Z</text>
        </g>
      )}
      {scene === "fe" && (
        <g>
          <circle className="bd-tint bd-glow" cx="60" cy="30" r="17" style={o(60, 30)} />
          <circle className="bd-kf" cx="60" cy="30" r="9" />
          <path className="bd-k" d="M60 41 L60 70" />
          <path className="bd-k" d="M60 70 L42 78 L60 86 M60 70 L78 78 L60 86" />
          <path className="bd-k" d="M60 46 L50 56 L60 54 M60 46 L70 56 L60 54" />
        </g>
      )}
      {scene === "pessoal" && (
        <g>
          <line className="bd-k" x1="60" y1="66" x2="52" y2="91" />
          <line className="bd-k" x1="60" y1="66" x2="68" y2="91" />
          <g className="bd-sway" style={o(60, 66)}>
            <line className="bd-k" x1="60" y1="42" x2="60" y2="66" />
            <path className="bd-k" d="M60 46 L52 30 L58 18 M60 46 L68 30 L62 18" />
            <circle className="bd-kf" cx="60" cy="33" r="8" />
          </g>
        </g>
      )}
    </svg>
  );
}
