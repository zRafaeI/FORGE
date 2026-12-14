import {
  BookOpen,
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
 * Menu enxuto: Hábitos fica dentro de Minha rotina, Fé dentro de Estudos e a Evolução
 * no fim do Dashboard. As páginas antigas continuam no ar (links e favoritos não quebram).
 */
export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", short: "Hoje", icon: LayoutGrid, available: true },
  { href: "/rotina", label: "Minha rotina", short: "Rotina", icon: CalendarClock, available: true, also: ["/habitos"] },
  { href: "/treinamento", label: "Treinamento", short: "Treino", icon: Dumbbell, available: true },
  { href: "/alimentacao", label: "Alimentação", short: "Alimentação", icon: UtensilsCrossed, available: true },
  { href: "/estudos", label: "Estudos", short: "Estudos", icon: BookOpen, available: true, also: ["/fe"] },
  { href: "/desafios", label: "Desafios", short: "Desafios", icon: Flag, available: true },
  { href: "/configuracoes", label: "Configurações", short: "Ajustes", icon: Settings, available: true },
];
