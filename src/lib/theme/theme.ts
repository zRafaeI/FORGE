/**
 * Temas do FORGE.
 *
 * Um tema só, o FORGE, em versão clara e escura (tokens em globals.css).
 * O escuro é o padrão e não precisa de atributo; a pessoa escolhe Claro,
 * Escuro ou Automático (segue o celular).
 */

export const THEME_IDS = ["forge"] as const;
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
}

export const THEMES: Record<ThemeId, ThemeInfo> = {
  forge: { id: "forge", label: "FORGE", hasLight: true, bar: { light: "#F2F7F4", dark: "#011510" }, swatch: { light: "#05763A", dark: "#0CD56F" } },
};

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === "string" && (THEME_IDS as readonly string[]).includes(v);
}
export function isThemeMode(v: unknown): v is ThemeMode {
  return typeof v === "string" && (THEME_MODES as readonly string[]).includes(v);
}

/** Lê uma aparência guardada no aparelho. Cores antigas (paletas que saíram) viram FORGE, mantendo o modo. */
export function parseAppearance(v: unknown): Appearance | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  return { theme: "forge", mode: isThemeMode(o.mode) ? o.mode : "system" };
}

/** Decide qual versão mostrar. Qualquer cor antiga (paletas que saíram) vira FORGE. */
export function resolveTheme(a: { mode: ThemeMode }, prefersDark: boolean): ResolvedTheme {
  const dark = a.mode === "dark" || (a.mode === "system" && prefersDark);
  return dark ? "forge" : "forge-light";
}

export function isLight(r: ResolvedTheme): boolean {
  return r.endsWith("-light");
}

export function barColor(r: ResolvedTheme): string {
  return isLight(r) ? THEMES.forge.bar.light : THEMES.forge.bar.dark;
}

/** Só a aparência padrão (FORGE escuro) dispensa ficar guardada no aparelho. */
export function isDefaultAppearance(a: { mode: ThemeMode }): boolean {
  return a.mode === "dark";
}

export const APPEARANCE_KEY = "forge:appearance";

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
export const THEME_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(APPEARANCE_KEY)};try{localStorage.removeItem("forge:appearance-pending");localStorage.removeItem("forge:partner")}catch(e){}var raw=localStorage.getItem(k);if(!raw)return;var a=JSON.parse(raw);if(!a)return;var m=a.mode;var dark=m==="dark"||(m!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(dark)return;var r="forge-light",c=${JSON.stringify(THEMES.forge.bar.light)};var d=document.documentElement;d.setAttribute("data-theme",r);d.style.colorScheme=dark?"dark":"light";var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute("content",c)}catch(e){}})();`;
