"use client";

import { usePalavraDialog } from "@/features/palavra/use-palavra";
import { useState } from "react";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/feedback";
import { closeDay } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { useShortcut } from "@/lib/use-shortcut";
import { useReminders } from "@/features/reminders/use-reminders";
import { CloseDayDialog, MOOD_EMOJI } from "./ritual-card";

/** Rodapé com o "Fechar o dia" (ou o dia já fechado e a promessa de amanhã). Usado nos cards do Dashboard. */
export function CloseDayBar({ today, toastFirst }: { today: string; toastFirst?: string }) {
  const { data, update } = useForge();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const reminders = useReminders();
  const palavra = usePalavraDialog(today);
  useShortcut("fechar-dia", () => setOpen(true));
  const ritual = data.rituals?.[today];
  const closed = !!ritual?.closedAt;
  const promise = data.dailyReminder?.promise;
  const promiseTomorrow = promise && promise.on > today ? promise : undefined;
  return (
    <>
      <div className="relative mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-3.5">
        {closed ? (
          <>
            <p className="min-w-0 text-[14px] text-muted">
              <span aria-hidden>{MOOD_EMOJI[ritual?.mood ?? 4]}</span> Dia fechado
              {ritual?.tomorrow && (
                <span className="text-faint">
                  {" "}
                  · {promiseTomorrow ? `⏰ ${promiseTomorrow.time}: ` : "Amanhã: "}
                  {ritual.tomorrow}
                </span>
              )}
            </p>
            <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
              Editar
            </Button>
          </>
        ) : (
          <>
            <p className="text-[13px] text-muted">Leva 30 segundos: uma nota e a sua promessa para amanhã.</p>
            <Button size="sm" variant="primary" icon={<Flame size={15} />} onClick={() => setOpen(true)}>
              Fechar o dia
            </Button>
          </>
        )}
      </div>
      <CloseDayDialog
        open={open}
        onClose={() => setOpen(false)}
        missions={[]}
        onToggle={() => {}}
        initial={{ mood: ritual?.mood, tomorrow: ritual?.tomorrow, promiseTime: promiseTomorrow?.time }}
        defaultTime={data.profile?.wakeTime}
        remindersOn={reminders.on}
        onEnableReminders={() => reminders.turnOn()}
        palavra={palavra}
        onSave={(input) => {
          update((d) => closeDay(d, today, input));
          toast({
            message: closed ? "Fechamento atualizado." : input.promiseTime ? `${toastFirst ?? "Dia fechado 🔥"} Amanhã às ${input.promiseTime} eu te lembro.` : (toastFirst ?? "Dia fechado 🔥"),
          });
        }}
      />
    </>
  );
}
