/**
 * Temas do FORGE.
 *
 * Cada tema é um conjunto de cores (tokens) definido em globals.css por
 * `html[data-theme="…"]`. O FORGE escuro é o padrão e não precisa de atributo.
 * Todos os temas têm versão clara e escura; a pessoa escolhe Claro, Escuro ou
 * Automático (segue o celular).
 */

export const THEME_IDS = ["forge", "oceano", "ametista", "rubi", "brasa", "ouro", "grafite", "shine", "teia"] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/** O que vai no atributo data-theme do <html>: "<tema>-light|dark" (o FORGE escuro não leva atributo). */
export type ResolvedTheme = "forge" | `${ThemeId}-light` | `${ThemeId}-dark`;

export interface Appearance {
  theme: ThemeId;
  mode: ThemeMode;
}

export const DEFAULT_APPEARANCE: Appearance = { theme: "forge", mode: "dark" };

interface ThemeInfo {
  id: ThemeId;
  label: string;
  /** Tem versão clara e escura? */
  hasLight: boolean;
  /** Cor da barra do navegador/celular em cada versão. */
  bar: { light: string; dark: string };
  /** Cor de destaque, para a amostra na escolha de paleta. */
  swatch: { light: string; dark: string };
  /** Tema escondido: só aparece para quem abriu o link dele (parceira ou /tema/<id>). */
  hidden?: boolean;
}

export const THEMES: Record<ThemeId, ThemeInfo> = {
  forge: { id: "forge", label: "FORGE", hasLight: true, bar: { light: "#F2F7F4", dark: "#011510" }, swatch: { light: "#05763A", dark: "#0CD56F" } },
  oceano: { id: "oceano", label: "Oceano", hasLight: true, bar: { light: "#F2F6FA", dark: "#05121D" }, swatch: { light: "#0367A3", dark: "#67BBFE" } },
  ametista: { id: "ametista", label: "Ametista", hasLight: true, bar: { light: "#F6F5F9", dark: "#130D1C" }, swatch: { light: "#6E4EA0", dark: "#C19DFF" } },
  rubi: { id: "rubi", label: "Rubi", hasLight: true, bar: { light: "#FAF4F4", dark: "#1C0B0C" }, swatch: { light: "#9E3D4A", dark: "#FE8B96" } },
  brasa: { id: "brasa", label: "Brasa", hasLight: true, bar: { light: "#FAF4F2", dark: "#1B0C05" }, swatch: { light: "#9A4703", dark: "#FF9251" } },
  ouro: { id: "ouro", label: "Ouro", hasLight: true, bar: { light: "#F7F5F1", dark: "#161003" }, swatch: { light: "#7A5E05", dark: "#DCAB07" } },
  grafite: { id: "grafite", label: "Grafite", hasLight: true, bar: { light: "#F5F6F6", dark: "#0F1113" }, swatch: { light: "#5C636B", dark: "#A9B4C2" } },
  shine: { id: "shine", label: "Shine", hasLight: true, bar: { light: "#FFF6FC", dark: "#1C0F1A" }, swatch: { light: "#B8338F", dark: "#FCA5EA" }, hidden: true },
  teia: { id: "teia", label: "Teia", hasLight: false, bar: { light: "#0B0607", dark: "#0B0607" }, swatch: { light: "#FF2E3F", dark: "#FF2E3F" }, hidden: true },
};

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === "string" && (THEME_IDS as readonly string[]).includes(v);
}
export function isThemeMode(v: unknown): v is ThemeMode {
  return typeof v === "string" && (THEME_MODES as readonly string[]).includes(v);
}

/** Lê uma aparência vinda de fora (localStorage, link), descartando o que não for válido. */
export function parseAppearance(v: unknown): Appearance | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!isThemeId(o.theme)) return null;
  return { theme: o.theme, mode: isThemeMode(o.mode) ? o.mode : "system" };
}

/** Decide qual versão mostrar. Temas sem versão clara são sempre escuros. */
export function resolveTheme(a: Appearance, prefersDark: boolean): ResolvedTheme {
  // Tema desconhecido (vindo de uma versão mais nova do app): cai no FORGE.
  if (!isThemeId(a.theme)) a = { ...a, theme: "forge" };
  const info = THEMES[a.theme];
  const dark = !info.hasLight || a.mode === "dark" || (a.mode === "system" && prefersDark);
  if (a.theme === "forge" && dark) return "forge";
  return `${a.theme}-${dark ? "dark" : "light"}`;
}

export function isLight(r: ResolvedTheme): boolean {
  return r.endsWith("-light");
}

export function themeOf(r: ResolvedTheme): ThemeId {
  return r === "forge" ? "forge" : (r.slice(0, r.lastIndexOf("-")) as ThemeId);
}

export function barColor(r: ResolvedTheme): string {
  const info = THEMES[themeOf(r)];
  return isLight(r) ? info.bar.light : info.bar.dark;
}

/** Só a aparência padrão (FORGE escuro) dispensa ficar guardada no aparelho. */
export function isDefaultAppearance(a: Appearance): boolean {
  return a.theme === "forge" && a.mode === "dark";
}

export const APPEARANCE_KEY = "forge:appearance";
/** Aparência escolhida por um link de parceira, ainda não salva na conta. */
export const PENDING_KEY = "forge:appearance-pending";
export const PARTNER_KEY = "forge:partner";

/** Aplica o tema na página (atributo no <html> e cor da barra). */
export function applyTheme(r: ResolvedTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (r === "forge") delete root.dataset.theme;
  else root.dataset.theme = r;
  root.style.colorScheme = isLight(r) ? "light" : "dark";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", barColor(r)));
}

export function readStored(key: string): Appearance | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? parseAppearance(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function store(key: string, a: Appearance | null) {
  try {
    if (a) localStorage.setItem(key, JSON.stringify(a));
    else localStorage.removeItem(key);
  } catch {
    /* modo privado: segue sem guardar */
  }
}

/**
 * Script que roda antes da página aparecer, para não piscar o tema errado.
 * Precisa ser autocontido (vira texto dentro do <head>).
 */
const BARS = Object.fromEntries(THEME_IDS.map((id) => [id, THEMES[id].bar]));
export const THEME_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(APPEARANCE_KEY)},p=${JSON.stringify(PENDING_KEY)},B=${JSON.stringify(BARS)};var raw=localStorage.getItem(p)||localStorage.getItem(k);if(!raw)return;var a=JSON.parse(raw);if(!a||!B[a.theme])return;var m=a.mode;var dark=m==="dark"||(m!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(a.theme==="forge"&&dark)return;var r=a.theme+(dark?"-dark":"-light"),c=dark?B[a.theme].dark:B[a.theme].light;var d=document.documentElement;d.setAttribute("data-theme",r);d.style.colorScheme=dark?"dark":"light";var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute("content",c)}catch(e){}})();`;
