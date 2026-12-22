"use client";

import { useCallback, useState } from "react";
import { DEFAULT_DAILY_REMINDER_TIME } from "@/lib/domain/types";
import { setDailyReminder } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { useAuth } from "@/lib/store/auth";
import { enablePush, PushError, pushAvailability, pushMarkedActive } from "@/lib/push/client";
import { useToast } from "@/components/ui/feedback";

/**
 * Liga os lembretes de uma vez: pede a permissão, inscreve o aparelho e liga o lembrete diário.
 * Precisa ser chamado num toque (o iPhone só pede permissão a partir de um toque).
 */
export function useReminders() {
  const { data, update } = useForge();
  const { user } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const availability = pushAvailability(!!user);
  const on = !!data.dailyReminder?.enabled && pushMarkedActive();

  const turnOn = useCallback(
    async (opts?: { quiet?: boolean }) => {
      setBusy(true);
      const time = data.dailyReminder?.time ?? DEFAULT_DAILY_REMINDER_TIME;
      try {
        await enablePush();
        update((d) => setDailyReminder(d, { enabled: true, time }));
        if (!opts?.quiet) toast({ message: `Notificações ligadas. Lembrete da noite às ${time} 🔔` });
        return true;
      } catch (err) {
        toast({ message: err instanceof PushError || err instanceof Error ? err.message : "Não foi possível ligar as notificações." });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [data.dailyReminder?.time, toast, update],
  );

  return { on, availability, busy, turnOn };
}
