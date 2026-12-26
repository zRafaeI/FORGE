import {
  CalendarClock,
  Dumbbell,
  Flag,
  LayoutGrid,
  Settings,
  Target,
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
 * Menu enxuto. A Evolução fica no fim do Dashboard; Hábitos, Estudos, Fé e Finanças
 * saíram do menu por enquanto. As páginas antigas continuam no ar (links e favoritos não quebram).
 */
export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", short: "Hoje", icon: LayoutGrid, available: true },
  { href: "/rotina", label: "Minha rotina", short: "Rotina", icon: CalendarClock, available: true },
  { href: "/metas", label: "Metas", short: "Metas", icon: Target, available: true },
  { href: "/treinamento", label: "Treinamento", short: "Treino", icon: Dumbbell, available: true },
  { href: "/alimentacao", label: "Alimentação", short: "Alimentação", icon: UtensilsCrossed, available: true },
  { href: "/desafios", label: "Desafios", short: "Desafios", icon: Flag, available: true },
  { href: "/configuracoes", label: "Configurações", short: "Ajustes", icon: Settings, available: true },
];
