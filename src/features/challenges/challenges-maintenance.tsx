import Link from "next/link";
import { ArrowLeft, Target } from "lucide-react";

/** Tela provisória dos Desafios: em construção, com o bonequinho do FORGE trabalhando. */
export function ChallengesMaintenance() {
  return (
    <section className="goals-card surface relative mx-auto mt-2 max-w-2xl overflow-hidden rounded-lg px-6 py-8 text-center sm:px-10 sm:py-10">
      <div className="relative">
        <svg viewBox="0 0 240 150" className="buddy build-scene mx-auto h-auto w-full max-w-[340px]" role="img" aria-label="Bonequinho do FORGE construindo os desafios com um martelo">
          <line x1="10" y1="132" x2="230" y2="132" className="bd-floor" />
          {/* engrenagens girando */}
          <g className="bs-gear" style={{ transformOrigin: "196px 38px" }}>
            <circle cx="196" cy="38" r="13" className="bs-gear-c" />
            {Array.from({ length: 8 }, (_, i) => (
              <rect key={i} x="193" y="20" width="6" height="7" rx="1.5" className="bd-of" transform={`rotate(${i * 45} 196 38)`} />
            ))}
            <circle cx="196" cy="38" r="5" className="bs-hole" />
          </g>
          <g className="bs-gear-rev" style={{ transformOrigin: "216px 62px" }}>
            <circle cx="216" cy="62" r="8" className="bs-gear-c" />
            {Array.from({ length: 6 }, (_, i) => (
              <rect key={i} x="214" y="50" width="4" height="5" rx="1" className="bd-of" transform={`rotate(${i * 60} 216 62)`} />
            ))}
            <circle cx="216" cy="62" r="3" className="bs-hole" />
          </g>
          {/* cavalete com faixas andando */}
          <g>
            <line className="bd-o" x1="22" y1="100" x2="16" y2="131" />
            <line className="bd-o" x1="70" y1="100" x2="76" y2="131" />
            <clipPath id="bs-clip">
              <rect x="14" y="92" width="64" height="14" rx="3" />
            </clipPath>
            <rect x="14" y="92" width="64" height="14" rx="3" className="bs-board" />
            <g clipPath="url(#bs-clip)">
              <g className="bs-stripes">
                {Array.from({ length: 10 }, (_, i) => (
                  <path key={i} d={`M${4 + i * 14} 106 l10 -14 h6 l-10 14z`} className="bd-of" />
                ))}
              </g>
            </g>
          </g>
          {/* bloco sendo montado: troféu */}
          <g>
            <rect x="140" y="104" width="44" height="28" rx="3" className="bs-block" />
            <g className="bs-rise">
              <path d="M150 74 h24 v8 a12 12 0 0 1 -24 0z" className="bd-of" />
              <path d="M150 77 h-5 a5 5 0 0 0 5 8" className="bd-o" />
              <path d="M174 77 h5 a5 5 0 0 1 -5 8" className="bd-o" />
              <rect x="159" y="93" width="6" height="7" className="bd-of" />
              <rect x="153" y="99" width="18" height="5" rx="1.5" className="bd-of" />
            </g>
            <g className="bs-sparks">
              <line className="bd-o" x1="140" y1="100" x2="133" y2="94" />
              <line className="bd-o" x1="142" y1="96" x2="140" y2="87" />
              <line className="bd-o" x1="137" y1="104" x2="128" y2="103" />
            </g>
          </g>
          {/* bonequinho com martelo */}
          <g>
            <line className="bd-k" x1="112" y1="104" x2="104" y2="131" />
            <line className="bd-k" x1="112" y1="104" x2="120" y2="131" />
            <line className="bd-k" x1="112" y1="80" x2="112" y2="105" />
            <path className="bd-k" d="M112 86 L100 96" />
            <circle className="bd-kf" cx="112" cy="69" r="9" />
            <path d="M101 66 a11 11 0 0 1 22 0 z" className="bs-helmet" />
            <rect x="99" y="64" width="26" height="3.5" rx="1.75" className="bs-helmet" />
            <g className="bs-hammer" style={{ transformOrigin: "114px 86px" }}>
              <path className="bd-k" d="M114 86 L128 92" />
              <line x1="128" y1="92" x2="138" y2="97" className="bs-handle" />
              <rect x="134" y="88" width="9" height="15" rx="2" className="bs-head" transform="rotate(26 138.5 95.5)" />
            </g>
          </g>
        </svg>

        <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1 text-[12.5px] font-medium text-accent">
          <span className="size-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
          Em construção
        </p>
        <h1 className="type-display mt-3 text-[1.9rem] leading-tight text-ink sm:text-[2.3rem]">Desafios em obra</h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          Estamos repensando os desafios para eles voltarem do jeito certo. Enquanto isso, suas metas e sua rotina seguem firmes.
        </p>

        <div className="mx-auto mt-6 h-1.5 max-w-xs overflow-hidden rounded-full bg-surface-3" aria-hidden>
          <div className="bs-load h-full w-1/3 rounded-full bg-accent" />
        </div>

        <div className="mt-7 flex flex-col items-center justify-center gap-2 sm:flex-row">
          <Link href="/metas" className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-[14px] font-semibold text-on-accent transition-opacity hover:opacity-90">
            <Target size={16} aria-hidden />
            Ver minhas metas
          </Link>
          <Link href="/" className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-[14px] font-medium text-muted transition-colors hover:text-ink">
            <ArrowLeft size={16} aria-hidden />
            Voltar ao início
          </Link>
        </div>
      </div>
    </section>
  );
}
