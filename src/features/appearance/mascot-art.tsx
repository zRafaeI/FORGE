"use client";

import { cn } from "@/components/ui/cn";

export type MascotMood = "oi" | "feliz" | "sono";

const INK = "#2b1d27";

/**
 * Mascote do tema Shine: uma hamster com laço. Desenho próprio do FORGE.
 * Só aparece com o tema Shine ligado (classes .shine-only e .art-shine em globals.css).
 */
function ShineMascot({ mood = "oi", size = 96, className, title }: { mood?: MascotMood; size?: number; className?: string; title?: string }) {
  const eyes =
    mood === "feliz" ? (
      <>
        <path d="M78 112 q10 -12 20 0" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M122 112 q10 -12 20 0" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ) : mood === "sono" ? (
      <>
        <path d="M78 112 q10 8 20 0" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M122 112 q10 8 20 0" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <g className="mascot-blink">
        <ellipse cx="88" cy="110" rx="13" ry="15" fill={INK} />
        <ellipse cx="132" cy="110" rx="13" ry="15" fill={INK} />
        <circle cx="92" cy="104" r="5" fill="#fff" />
        <circle cx="136" cy="104" r="5" fill="#fff" />
        <circle cx="84" cy="116" r="2.5" fill="#fff" opacity=".8" />
        <circle cx="128" cy="116" r="2.5" fill="#fff" opacity=".8" />
      </g>
    );
  const sparkle = (x: number, y: number, s: number, c: string) => (
    <path
      key={`${x}-${y}`}
      className="mascot-sparkle"
      d={`M${x} ${y - s} l${s * 0.35} ${s * 0.65} ${s * 0.65} ${s * 0.35} -${s * 0.65} ${s * 0.35} -${s * 0.35} ${s * 0.65} -${s * 0.35} -${s * 0.65} -${s * 0.65} -${s * 0.35} ${s * 0.65} -${s * 0.35}z`}
      fill={c}
    />
  );
  return (
    <svg viewBox="0 0 220 220" width={size} height={size} className={cn("mascot art-shine shrink-0", className)} role="img" aria-label={title ?? "Mascote Shine"}>
      <ellipse cx="110" cy="205" rx="70" ry="9" fill="#B8338F" opacity=".14" />
      <g className="mascot-body">
        <circle cx="62" cy="62" r="24" fill="#cfc4c0" />
        <circle cx="62" cy="62" r="14" fill="#F9B8E4" />
        <circle cx="158" cy="62" r="24" fill="#cfc4c0" />
        <circle cx="158" cy="62" r="14" fill="#F9B8E4" />
        <path d="M30 140 C30 70 70 52 110 52 C150 52 190 70 190 140 C190 182 156 200 110 200 C64 200 30 182 30 140Z" fill="#d9cfcb" />
        <path d="M62 150 C62 120 84 112 110 112 C136 112 158 120 158 150 C158 180 138 194 110 194 C82 194 62 180 62 150Z" fill="#f7efeb" />
        <ellipse cx="72" cy="132" rx="14" ry="9" fill="#F78FD8" opacity=".55" />
        <ellipse cx="148" cy="132" rx="14" ry="9" fill="#F78FD8" opacity=".55" />
        {eyes}
        <ellipse cx="110" cy="126" rx="6" ry="4.5" fill="#E77AC2" />
        {mood === "sono" ? (
          <ellipse cx="110" cy="138" rx="5" ry="6" fill="#B8338F" />
        ) : (
          <path d="M102 132 q4 5 8 0 q4 5 8 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        )}
        {mood === "feliz" ? (
          <>
            <ellipse cx="62" cy="150" rx="14" ry="11" fill="#f3e3dc" transform="rotate(-35 62 150)" />
            <ellipse cx="158" cy="150" rx="14" ry="11" fill="#f3e3dc" transform="rotate(35 158 150)" />
          </>
        ) : (
          <>
            <ellipse cx="92" cy="170" rx="13" ry="10" fill="#f3e3dc" />
            <ellipse cx="128" cy="170" rx="13" ry="10" fill="#f3e3dc" />
          </>
        )}
        <g transform="translate(110 56)">
          <path d="M0 0 C-10 -16 -34 -18 -30 0 C-34 18 -10 16 0 0Z" fill="#F78FD8" />
          <path d="M0 0 C10 -16 34 -18 30 0 C34 18 10 16 0 0Z" fill="#F78FD8" />
          <circle r="8" fill="#E25BB8" />
        </g>
      </g>
      {mood === "sono" ? (
        <g fill="#51E7FF" fontWeight="800" fontFamily="system-ui, sans-serif" className="mascot-zz">
          <text x="160" y="58" fontSize="30">z</text>
          <text x="180" y="36" fontSize="22">z</text>
        </g>
      ) : mood === "feliz" ? (
        [sparkle(36, 72, 14, "#F78FD8"), sparkle(186, 46, 11, "#51E7FF"), sparkle(194, 124, 8, "#F78FD8")]
      ) : (
        sparkle(188, 80, 11, "#F78FD8")
      )}
    </svg>
  );
}


const DARK = "#1b0f12";
const RED = "#FF2E3F";

/**
 * Mascote do tema Teia: uma aranhinha pendurada no fio. Desenho próprio do FORGE.
 * Só aparece com o tema Teia ligado.
 */
function TeiaMascot({ mood = "oi", size = 96, className, title }: { mood?: MascotMood; size?: number; className?: string; title?: string }) {
  const up = mood === "feliz";
  // Patas: 4 de cada lado, dobradas no "joelho". Na comemoração, as da frente sobem.
  const legs = [
    { y: 108, kx: 46, ky: up ? 58 : 84, fx: 22, fy: up ? 40 : 104 },
    { y: 124, kx: 36, ky: 104, fx: 14, fy: 136 },
    { y: 140, kx: 40, ky: 160, fx: 20, fy: 182 },
    { y: 154, kx: 56, ky: 182, fx: 42, fy: 204 },
  ];
  const eyes =
    mood === "feliz" ? (
      <>
        <path d="M80 122 q11 -13 22 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M118 122 q11 -13 22 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ) : mood === "sono" ? (
      <>
        <path d="M80 120 q11 9 22 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M118 120 q11 9 22 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <g className="mascot-blink">
        <circle cx="91" cy="118" r="15" fill="#fff" />
        <circle cx="129" cy="118" r="15" fill="#fff" />
        <circle cx="94" cy="121" r="8.5" fill={DARK} />
        <circle cx="126" cy="121" r="8.5" fill={DARK} />
        <circle cx="97" cy="117" r="3" fill="#fff" />
        <circle cx="129" cy="117" r="3" fill="#fff" />
      </g>
    );
  return (
    <svg viewBox="0 0 220 220" width={size} height={size} className={cn("mascot art-teia shrink-0", className)} role="img" aria-label={title ?? "Mascote Teia"}>
      <line x1="110" y1="0" x2="110" y2="66" stroke="#d9c6c9" strokeWidth="2" strokeOpacity=".7" />
      <ellipse cx="110" cy="212" rx="62" ry="7" fill={RED} opacity=".16" />
      <g className="mascot-body">
        {legs.map((l, i) => (
          <g key={i} stroke={DARK} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={`M${88} ${l.y} Q${l.kx} ${l.ky - 18} ${l.kx} ${l.ky} T${l.fx} ${l.fy}`} />
            <path d={`M${132} ${l.y} Q${220 - l.kx} ${l.ky - 18} ${220 - l.kx} ${l.ky} T${220 - l.fx} ${l.fy}`} />
            <circle cx={l.fx} cy={l.fy} r="5" fill={RED} stroke="none" />
            <circle cx={220 - l.fx} cy={l.fy} r="5" fill={RED} stroke="none" />
          </g>
        ))}
        <circle cx="110" cy="130" r="62" fill={DARK} />
        <path d="M54 150 a62 62 0 0 0 112 0 q-56 22 -112 0z" fill={RED} opacity=".9" />
        <circle cx="96" cy="92" r="5" fill="#fff" opacity=".85" />
        <circle cx="124" cy="92" r="5" fill="#fff" opacity=".85" />
        <ellipse cx="84" cy="98" rx="20" ry="9" fill="#fff" opacity=".06" />
        {eyes}
        <ellipse cx="74" cy="142" rx="11" ry="7" fill={RED} opacity=".55" />
        <ellipse cx="146" cy="142" rx="11" ry="7" fill={RED} opacity=".55" />
        {mood === "sono" ? (
          <ellipse cx="110" cy="146" rx="5" ry="6" fill={RED} />
        ) : (
          <path d="M100 141 q10 10 20 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
        )}
      </g>
      {mood === "sono" ? (
        <g fill="#FFC46B" fontWeight="800" fontFamily="system-ui, sans-serif" className="mascot-zz">
          <text x="162" y="70" fontSize="30">z</text>
          <text x="182" y="48" fontSize="22">z</text>
        </g>
      ) : mood === "feliz" ? (
        <g fill={RED} className="mascot-sparkle">
          <circle cx="40" cy="30" r="5" />
          <circle cx="186" cy="34" r="4" />
          <circle cx="196" cy="96" r="3" />
        </g>
      ) : null}
    </svg>
  );
}

/** Mascote do tema em uso (Shine ou Teia). O CSS mostra só a do tema ligado. */
export function Mascot(props: { mood?: MascotMood; size?: number; className?: string; title?: string }) {
  return (
    <>
      <ShineMascot {...props} />
      <TeiaMascot {...props} />
    </>
  );
}
