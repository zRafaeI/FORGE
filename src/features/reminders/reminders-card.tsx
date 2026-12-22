"use client";

import { useState } from "react";
import { BellRing, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IOSInstallSteps } from "@/features/install/install-ui";
import { useReminders } from "./use-reminders";

const KEY = "forge:reminders-card-hidden";

/** Convite no Dashboard para ligar as notificações (lembrete da noite, promessa da manhã, resumo de domingo). */
export function RemindersCard() {
  const { on, availability, busy, turnOn } = useReminders();
  const [hidden, setHidden] = useState(() => {
    try {
      return Number(localStorage.getItem(KEY) ?? 0) > Date.now();
    } catch {
      return false;
    }
  });
  const [install, setInstall] = useState(false);
  if (on || hidden || (availability !== "ready" && availability !== "needs-install")) return null;

  const hide = () => {
    try {
      localStorage.setItem(KEY, String(Date.now() + 5 * 864e5));
    } catch {}
    setHidden(true);
  };

  return (
    <section aria-label="Ligar notificações" className="surface flex flex-wrap items-center gap-4 rounded-lg border-accent/40 px-5 py-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent" aria-hidden>
        <BellRing size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium text-ink">Ligue as notificações</p>
        <p className="text-[12.5px] leading-relaxed text-muted">Para receber a sua Promessa da manhã, o lembrete da noite e o resumo de domingo.</p>
      </div>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => (availability === "needs-install" ? setInstall(true) : void turnOn())}>
          {busy ? "Ligando…" : "Ligar"}
        </Button>
        <button type="button" onClick={hide} aria-label="Agora não" className="inline-flex size-9 items-center justify-center rounded-md text-faint hover:bg-surface-2">
          <X size={16} />
        </button>
      </div>
      <Dialog open={install} onClose={() => setInstall(false)} title="Notificações no iPhone" size="sm" footer={<Button onClick={() => setInstall(false)}>Entendi</Button>}>
        <p className="mb-5 text-sm leading-relaxed text-muted">No iPhone, as notificações só chegam com o FORGE na tela de início. Leva menos de um minuto:</p>
        <IOSInstallSteps />
        <p className="mt-5 text-xs leading-relaxed text-faint">Depois, abra pelo ícone e toque em “Ligar” aqui no Dashboard.</p>
      </Dialog>
    </section>
  );
}
