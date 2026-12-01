/**
 * Temas do FORGE.
 *
 * Cada tema é um conjunto de cores (tokens) definido em globals.css por
 * `html[data-theme="…"]`. O FORGE escuro é o padrão e não precisa de atributo.
 * Todos os temas têm versão clara e escura; a pessoa escolhe Claro, Escuro ou
 * Automático (segue o celular).
 */

export const THEME_IDS = ["forge", "shine"] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/** O que vai no atributo data-theme do <html>. */
export type ResolvedTheme = "forge" | "forge-light" | "shine-light" | "shine-dark";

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
}

export const THEMES: Record<ThemeId, ThemeInfo> = {
  forge: { id: "forge", label: "FORGE", hasLight: true, bar: { light: "#F2F7F4", dark: "#011510" } },
  shine: { id: "shine", label: "Shine", hasLight: true, bar: { light: "#FFF6FC", dark: "#1C0F1A" } },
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
  const info = THEMES[a.theme];
  const dark = !info.hasLight || a.mode === "dark" || (a.mode === "system" && prefersDark);
  if (a.theme === "forge") return dark ? "forge" : "forge-light";
  return dark ? "shine-dark" : "shine-light";
}

export function isLight(r: ResolvedTheme): boolean {
  return r.endsWith("-light");
}

export function barColor(r: ResolvedTheme): string {
  const info = r.startsWith("shine") ? THEMES.shine : THEMES.forge;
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
export const THEME_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(APPEARANCE_KEY)},p=${JSON.stringify(PENDING_KEY)};var raw=localStorage.getItem(p)||localStorage.getItem(k);if(!raw)return;var a=JSON.parse(raw);if(!a||(a.theme!=="shine"&&a.theme!=="forge"))return;var m=a.mode;var dark=m==="dark"||(m!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r,c;if(a.theme==="forge"){if(dark)return;r="forge-light";c=${JSON.stringify(THEMES.forge.bar.light)}}else{r=dark?"shine-dark":"shine-light";c=dark?${JSON.stringify(THEMES.shine.bar.dark)}:${JSON.stringify(THEMES.shine.bar.light)}}var d=document.documentElement;d.setAttribute("data-theme",r);d.style.colorScheme=dark?"dark":"light";var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute("content",c)}catch(e){}})();`;
