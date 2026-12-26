"use client";

import { useState } from "react";
import { Check, Flame, X } from "lucide-react";
import type { PalavraAnswer } from "@/lib/logic/palavra";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";

/** A pergunta do dia: "Você cumpriu: '…'?" com Cumpri / Hoje não. */
export function PalavraAnswerBox({
  day,
  promise,
  answer,
  onAnswer,
  onSetPromise,
  compact = false,
}: {
  day: number;
  promise?: string;
  answer: PalavraAnswer;
  onAnswer: (a: PalavraAnswer) => void;
  onSetPromise?: (text: string) => void;
  compact?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  if (!promise && onSetPromise) {
    return (
      <div className={cn("rounded-lg border border-line p-4", compact && "p-3.5")}>
        <p className="text-[12.5px] text-muted">Dia {day} · você não deu uma palavra ontem à noite</p>
        <p className="mt-1 text-[15px] font-medium text-ink">Qual é a sua palavra para hoje?</p>
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return setErr("Escreva a sua promessa primeiro.");
            onSetPromise(draft);
            setDraft("");
          }}
        >
          <Input
            className="h-10 flex-1"
            value={draft}
            maxLength={140}
            aria-label="Sua palavra para hoje"
            aria-describedby="palavra-err"
            placeholder="Ex.: treinar mesmo cansado"
            onChange={(e) => {
              setDraft(e.target.value);
              setErr("");
            }}
          />
          <Button type="submit" variant="primary" icon={<Flame size={15} />}>
            Dar minha palavra
          </Button>
        </form>
        <p id="palavra-err" className="mt-1 min-h-4 text-xs text-warn" aria-live="polite">
          {err}
        </p>
      </div>
    );
  }
  return (
    <div className={cn("rounded-lg border p-4", answer === "yes" ? "border-accent/50 bg-accent/8" : "border-line", compact && "p-3.5")}>
      <p className="text-[12.5px] text-muted">Sua palavra de hoje · dia {day}</p>
      <p className="mt-1 font-serif text-[17px] italic leading-snug text-ink">“{promise ?? "Cumprir a minha palavra"}”</p>
      {answer === null ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="primary" icon={<Check size={16} strokeWidth={3} />} onClick={() => onAnswer("yes")}>
            Cumpri
          </Button>
          <Button variant="secondary" icon={<X size={16} />} onClick={() => onAnswer("no")}>
            Hoje não
          </Button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2" aria-live="polite">
          <p className={cn("text-[13.5px]", answer === "yes" ? "font-medium text-accent" : "text-muted")}>
            {answer === "yes" ? "Palavra cumprida. Mais uma martelada. 🔥" : "O ferro esfriou um pouco, mas não quebrou. Hoje à noite você dá uma nova palavra."}
          </p>
          <button type="button" className="text-[12.5px] text-faint underline-offset-2 hover:text-muted hover:underline" onClick={() => onAnswer(null)}>
            Mudar resposta
          </button>
        </div>
      )}
    </div>
  );
}
