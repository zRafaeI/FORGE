import {
  HandHeart,
  CalendarClock,
  Dumbbell,
  Flag,
  LayoutGrid,
  Settings,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  /** Seções ainda não construídas aparecem no menu sem link, sinalizadas como "em breve". */
  available: boolean;
  /** Outras páginas que ficam "dentro" deste item (abas). */
  also?: string[];
}

/**
 * Menu enxuto: Hábitos fica dentro de Minha rotina e a Evolução no fim do Dashboard.
 * Estudos e Finanças saíram do menu por enquanto. As páginas antigas continuam no ar (links e favoritos não quebram).
 */
export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", short: "Hoje", icon: LayoutGrid, available: true },
  { href: "/rotina", label: "Minha rotina", short: "Rotina", icon: CalendarClock, available: true, also: ["/habitos"] },
  { href: "/treinamento", label: "Treinamento", short: "Treino", icon: Dumbbell, available: true },
  { href: "/alimentacao", label: "Alimentação", short: "Alimentação", icon: UtensilsCrossed, available: true },
  { href: "/fe", label: "Fé e propósito", short: "Fé", icon: HandHeart, available: true },
  { href: "/desafios", label: "Desafios", short: "Desafios", icon: Flag, available: true },
  { href: "/configuracoes", label: "Configurações", short: "Ajustes", icon: Settings, available: true },
];
