"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPin, Pause, Play, Square, Volume2, VolumeX, X } from "lucide-react";
import { distanceM } from "@/lib/logic/geo";
import { formatClock, formatPace } from "@/lib/logic/training";
import { acceptPoint, encodePath, projectPath, splitsFrom, trackDistanceM, type TrackPoint } from "@/lib/logic/geo";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";

export interface LiveRunResult {
  date: string;
  distanceKm: number;
  durationSec: number;
  path: string;
  splits: number[];
}

const KEY = "forge:live-run";
const VOICE_KEY = "forge:run-voice";

/** "6 minutos e 10 segundos" — do jeito que se fala. */
function spokenTime(sec: number): string {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const parts = [h ? `${h} ${h === 1 ? "hora" : "horas"}` : "", m ? `${m} ${m === 1 ? "minuto" : "minutos"}` : "", r ? `${r} ${r === 1 ? "segundo" : "segundos"}` : ""].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}` : parts[0] || "0 segundos";
}

/** Ritmo falado: "6 e 10 por quilômetro". */
function spokenPace(secPerKm: number): string {
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return s ? `${m} e ${s} por quilômetro` : `${m} minutos por quilômetro`;
}

function speak(text: string) {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "pt-BR";
    u.rate = 1.02;
    const v = synth.getVoices().find((x) => x.lang?.toLowerCase().startsWith("pt-br")) ?? synth.getVoices().find((x) => x.lang?.toLowerCase().startsWith("pt"));
    if (v) u.voice = v;
    synth.cancel();
    synth.speak(u);
  } catch {}
}
type Saved = { pts: TrackPoint[]; elapsed: number; date: string; savedAt: number };

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function loadSaved(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    // corrida esquecida há mais de 6 horas não volta
    return s && Date.now() - s.savedAt < 6 * 3600_000 ? s : null;
  } catch {
    return null;
  }
}

/**
 * Corrida ao vivo: grava o percurso pelo GPS com a tela ligada, mostra tempo,
 * distância e ritmo, e entrega o resultado para salvar.
 */
export function RunLive({ open, onClose, onFinish }: { open: boolean; onClose: () => void; onFinish: (r: LiveRunResult) => void }) {
  const [phase, setPhase] = useState<"pronto" | "correndo" | "pausado">("pronto");
  const [gps, setGps] = useState<{ acc: number | null; error: string | null }>({ acc: null, error: null });
  const [, setTick] = useState(0);
  const [resume, setResume] = useState<Saved | null>(null);
  const [gap, setGap] = useState(false);
  const pts = useRef<TrackPoint[]>([]);
  const elapsedBase = useRef(0);
  const startedAt = useRef<number | null>(null);
  const watch = useRef<number | null>(null);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);
  const date = useRef(todayKey());
  const dist = useRef(0);
  const nextKm = useRef(1);
  const lastKmAt = useRef(0);
  const [voice, setVoiceState] = useState(() => {
    try {
      return localStorage.getItem(VOICE_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const setVoice = (v: boolean) => {
    setVoiceState(v);
    try {
      localStorage.setItem(VOICE_KEY, v ? "1" : "0");
    } catch {}
    if (v) speak("Aviso por voz ligado.");
  };

  const elapsed = () => elapsedBase.current + (startedAt.current ? performance.now() - startedAt.current : 0);

  const persist = useCallback(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ pts: pts.current, elapsed: elapsed(), date: date.current, savedAt: Date.now() } satisfies Saved));
    } catch {}
  }, []);

  const requestLock = useCallback(async () => {
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
      if (wl) lock.current = await wl.request("screen");
    } catch {}
  }, []);

  const stopWatch = () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
  };

  const startWatch = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGps({ acc: null, error: "Este aparelho não oferece GPS para o navegador." });
      return;
    }
    stopWatch();
    watch.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGps({ acc: Math.round(pos.coords.accuracy), error: null });
        if (!startedAt.current) return; // pausado ou ainda não começou: só mede o sinal
        const p: TrackPoint = { lat: pos.coords.latitude, lng: pos.coords.longitude, t: elapsed(), acc: pos.coords.accuracy };
        const prev = pts.current[pts.current.length - 1];
        if (acceptPoint(prev, p)) {
          if (prev) dist.current += distanceM(prev, p);
          pts.current.push(p);
          // a cada km fechado, uma voz conta a distância, o tempo e o ritmo daquele km
          if (dist.current >= nextKm.current * 1000) {
            const km = nextKm.current;
            const lap = (p.t - lastKmAt.current) / 1000;
            lastKmAt.current = p.t;
            nextKm.current += 1;
            navigator.vibrate?.([80, 60, 80]);
            if (voiceRef.current)
              speak(`${km} ${km === 1 ? "quilômetro" : "quilômetros"}. Tempo total, ${spokenTime(p.t / 1000)}. Ritmo do último quilômetro: ${spokenPace(lap)}.`);
          }
        }
      },
      (err) =>
        setGps({
          acc: null,
          error: err.code === 1 ? "O FORGE não tem permissão de localização. Libere em Ajustes > Privacidade > Localização > Safari." : "Procurando sinal de GPS…",
        }),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
  }, []);

  // abre: liga o GPS para medir o sinal e oferece continuar uma corrida interrompida
  useEffect(() => {
    if (!open) return;
    setResume(loadSaved());
    startWatch();
    return () => stopWatch();
  }, [open, startWatch]);

  // relógio da tela e salvamento de segurança
  useEffect(() => {
    if (phase !== "correndo") return;
    const a = window.setInterval(() => setTick((t) => t + 1), 1000);
    const b = window.setInterval(persist, 10000);
    return () => {
      window.clearInterval(a);
      window.clearInterval(b);
    };
  }, [phase, persist]);

  // voltou do segundo plano: religa a tela e avisa que pode ter faltado um trecho
  useEffect(() => {
    if (!open) return;
    const onVis = () => {
      if (document.visibilityState === "visible" && phase === "correndo") {
        requestLock();
        startWatch();
        setGap(true);
      } else if (document.visibilityState === "hidden" && phase === "correndo") persist();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [open, phase, requestLock, startWatch, persist]);

  function start(from?: Saved) {
    if (from) {
      pts.current = from.pts;
      elapsedBase.current = from.elapsed;
      date.current = from.date;
    } else {
      pts.current = [];
      elapsedBase.current = 0;
      date.current = todayKey();
    }
    dist.current = trackDistanceM(pts.current);
    nextKm.current = Math.floor(dist.current / 1000) + 1;
    lastKmAt.current = pts.current[pts.current.length - 1]?.t ?? 0;
    // o iPhone só deixa falar depois de um toque: este é o toque
    if (voiceRef.current) speak(from ? "Corrida retomada." : "Corrida iniciada. Bora!");
    setResume(null);
    startedAt.current = performance.now();
    setPhase("correndo");
    requestLock();
    navigator.vibrate?.(60);
  }
  function pause() {
    elapsedBase.current = elapsed();
    startedAt.current = null;
    setPhase("pausado");
    persist();
    if (voiceRef.current) speak("Corrida pausada.");
  }
  function resumeRun() {
    startedAt.current = performance.now();
    setPhase("correndo");
    if (voiceRef.current) speak("Retomando.");
  }
  function reset() {
    stopWatch();
    lock.current?.release().catch(() => {});
    lock.current = null;
    startedAt.current = null;
    elapsedBase.current = 0;
    pts.current = [];
    setPhase("pronto");
    setGap(false);
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }
  function finish() {
    const secs = Math.round(elapsed() / 1000);
    const km = trackDistanceM(pts.current) / 1000;
    if (km < 0.05) {
      if (window.confirm("Quase nenhuma distância foi gravada. Descartar esta corrida?")) {
        reset();
        onClose();
      }
      return;
    }
    if (voiceRef.current) speak(`Corrida finalizada. ${km.toFixed(2).replace(".", ",")} quilômetros em ${spokenTime(secs)}.`);
    const result: LiveRunResult = {
      date: date.current,
      distanceKm: Math.round(km * 100) / 100,
      durationSec: Math.max(60, secs),
      path: encodePath(pts.current),
      splits: splitsFrom(pts.current),
    };
    reset();
    onFinish(result);
  }
  function close() {
    if (phase !== "pronto" && !window.confirm("Sair sem salvar a corrida?")) return;
    reset();
    onClose();
  }

  if (!open || typeof document === "undefined") return null;

  const secs = elapsed() / 1000;
  const km = trackDistanceM(pts.current) / 1000;
  const avgPace = km > 0.05 ? formatPace(secs / km) : "—";
  // ritmo atual: últimos ~300 m
  let cur = "—";
  const p = pts.current;
  if (p.length > 2) {
    let d = 0;
    let i = p.length - 1;
    while (i > 0 && d < 300) {
      d += trackDistanceM([p[i - 1], p[i]]);
      i--;
    }
    const dt = (p[p.length - 1].t - p[i].t) / 1000;
    if (d > 50 && dt > 0) cur = formatPace(dt / (d / 1000));
  }
  const proj = projectPath(p, 300, 170, 12);
  const signal = gps.error ? "sem sinal" : gps.acc === null ? "procurando…" : gps.acc <= 12 ? "ótimo" : gps.acc <= 25 ? "bom" : "fraco";

  return createPortal(
    <div className="ambient fixed inset-0 z-[60] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label="Corrida ao vivo">
      <div className="flex items-center justify-between px-5 pt-[max(env(safe-area-inset-top),16px)] pb-2">
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <MapPin size={15} className={cn(gps.error ? "text-warn" : gps.acc !== null && gps.acc <= 25 ? "text-accent" : "text-faint")} aria-hidden />
          GPS: <span className="text-ink">{signal}</span>
          {gps.acc !== null && <span className="num text-faint">±{gps.acc} m</span>}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setVoice(!voice)}
            aria-pressed={voice}
            aria-label={voice ? "Desligar aviso por voz" : "Ligar aviso por voz"}
            className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px]", voice ? "bg-accent/12 text-accent" : "text-muted hover:bg-surface-2")}
          >
            {voice ? <Volume2 size={17} /> : <VolumeX size={17} />}
            <span>{voice ? "Voz a cada km" : "Sem voz"}</span>
          </button>
          <button type="button" onClick={close} aria-label="Fechar" className="inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-surface-2">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <p className="type-display num text-[4.6rem] leading-none text-ink sm:text-[5.5rem]" aria-live="off">
          {formatClock(secs)}
        </p>
        <div className="grid w-full max-w-sm grid-cols-3 gap-3 text-center">
          <div>
            <p className="num text-[1.9rem] font-semibold text-ink">{km.toFixed(2).replace(".", ",")}</p>
            <p className="text-[12px] text-muted">km</p>
          </div>
          <div>
            <p className="num text-[1.9rem] font-semibold text-ink">{avgPace.replace(" /km", "")}</p>
            <p className="text-[12px] text-muted">ritmo médio</p>
          </div>
          <div>
            <p className="num text-[1.9rem] font-semibold text-accent">{cur.replace(" /km", "")}</p>
            <p className="text-[12px] text-muted">ritmo agora</p>
          </div>
        </div>

        <svg viewBox="0 0 300 170" className="h-auto w-full max-w-sm rounded-xl border border-line-soft bg-surface/60" aria-hidden>
          {proj.length > 1 ? (
            <>
              <polyline points={proj.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="var(--color-accent)" strokeOpacity="0.25" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points={proj.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="var(--color-accent)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={proj[0].x} cy={proj[0].y} r="5" fill="var(--color-ink)" />
              <circle cx={proj[proj.length - 1].x} cy={proj[proj.length - 1].y} r="7" fill="var(--color-accent)" className={phase === "correndo" ? "animate-pulse" : ""} />
            </>
          ) : (
            <text x="150" y="90" textAnchor="middle" fontSize="13" fill="var(--color-faint)">
              {phase === "pronto" ? "Seu trajeto aparece aqui" : "Gravando o trajeto…"}
            </text>
          )}
        </svg>

        {gps.error && <p className="max-w-sm text-center text-[13px] text-warn">{gps.error}</p>}
        {gap && phase !== "pronto" && (
          <p className="max-w-sm text-center text-[12.5px] text-warn">
            O app saiu da tela por um tempo: esse trecho pode ter ficado fora do trajeto.{" "}
            <button type="button" className="underline" onClick={() => setGap(false)}>
              Ok
            </button>
          </p>
        )}
        {phase === "pronto" && (
          <p className="max-w-sm text-center text-[12.5px] leading-relaxed text-muted">
            Deixe o FORGE aberto e a tela ligada durante a corrida. No iPhone, se a tela bloquear, o GPS para de gravar.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 px-6 pb-[max(env(safe-area-inset-bottom),24px)]">
        {phase === "pronto" && resume && (
          <Button variant="secondary" className="h-12" onClick={() => start(resume)}>
            Continuar a corrida de antes ({(trackDistanceM(resume.pts) / 1000).toFixed(2).replace(".", ",")} km)
          </Button>
        )}
        {phase === "pronto" ? (
          <Button variant="primary" className="h-16 text-[18px]" icon={<Play size={20} />} onClick={() => start()} disabled={!!gps.error && gps.error.includes("permissão")}>
            Iniciar corrida
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {phase === "correndo" ? (
              <Button variant="secondary" className="h-16 text-[17px]" icon={<Pause size={20} />} onClick={pause}>
                Pausar
              </Button>
            ) : (
              <Button variant="primary" className="h-16 text-[17px]" icon={<Play size={20} />} onClick={resumeRun}>
                Retomar
              </Button>
            )}
            <Button variant="danger" className="h-16 text-[17px]" icon={<Square size={18} />} onClick={finish}>
              Finalizar
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
