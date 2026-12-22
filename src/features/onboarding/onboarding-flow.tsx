"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CATEGORIES } from "@/lib/domain/categories";
import { CATEGORY_IDS, type CategoryId } from "@/lib/domain/types";
import { fieldErrors, profileInputSchema } from "@/lib/domain/schemas";
import { applyRoutine } from "@/lib/logic/routine-template";
import { useReminders } from "@/features/reminders/use-reminders";
import { initialBuilder, RoutineBuilderForm, toAnswers, type BuilderState } from "@/features/routine/routine-builder";
import { completeOnboarding } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { Button } from "@/components/ui/button";
import { Field, Input, Toggle } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";
import { LogoMark } from "@/components/layout/logo";

const STEPS = ["Apresentação", "Ritmo", "Áreas", "Rotina"] as const;

export function OnboardingFlow() {
  const { update } = useForge();
  const reminders = useReminders();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [wakeTime, setWake] = useState("05:30");
  const [sleepTime, setSleep] = useState("22:30");
  const [areas, setAreas] = useState<CategoryId[]>([]);
  const [builder, setBuilder] = useState<BuilderState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});


  const profile = { name, wakeTime, sleepTime, focusAreas: areas, faithEnabled: areas.includes("fe") };

  function next() {
    const r = profileInputSchema.safeParse(profile);
    const errs = r.success ? {} : fieldErrors(r.error);
    const relevant: Record<number, string[]> = { 0: ["name"], 1: ["wakeTime", "sleepTime"], 2: ["focusAreas"] };
    const stepErrors = Object.fromEntries(Object.entries(errs).filter(([k]) => relevant[step]?.includes(k)));
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length !== 0) return;
    if (step === 2) {
      const b = initialBuilder(wakeTime, sleepTime);
      b.work.on = areas.includes("trabalho") || areas.length === 0;
      b.gym.on = areas.includes("treino");
      b.run.on = false;
      b.study.on = areas.includes("estudos");
      b.meals = true;
      setBuilder(b);
    }
    setStep((s) => s + 1);
  }



  function finish(withRoutine: boolean) {
    const r = profileInputSchema.safeParse(profile);
    if (!r.success) return;
    // Já pede as notificações neste toque (o iPhone só pede a partir de um toque).
    if (reminders.availability === "ready") void reminders.turnOn({ quiet: true });
    update((d) => {
      const base = completeOnboarding(d, r.data, []);
      return withRoutine && builder ? applyRoutine(base, toAnswers(builder)).data : base;
    });
  }


  return (
    <div className="ambient flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-6 pt-10 pb-10 sm:pt-20">
        <div className="mb-10 flex items-center justify-between">
          <LogoMark size={30} />
          <ol className="flex items-center gap-1.5" aria-label={`Etapa ${step + 1} de ${STEPS.length}`}>
            {STEPS.map((s, i) => (
              <li
                key={s}
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "h-1 rounded-full transition-all duration-300",
                  i === step ? "w-8 bg-accent" : i < step ? "w-4 bg-accent-deep" : "w-4 bg-surface-3",
                )}
              >
                <span className="sr-only">{s}</span>
              </li>
            ))}
          </ol>
        </div>

        <div key={step} className="animate-in flex-1">
          {step === 0 && (
            <>
              <h1 className="type-display text-[2.4rem] sm:text-[3.2rem]">
                Não dependa da motivação.
                <span className="block text-muted">Construa compromisso.</span>
              </h1>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted">
                O FORGE organiza sua rotina, seus treinos e sua alimentação, e mostra sua constância ao longo do tempo. Leva um minuto para
                configurar.
              </p>
              <Field label="Como você quer ser chamado?" error={errors.name} className="mt-10 max-w-sm">
                {(p) => (
                  <Input
                    {...p}
                    autoFocus
                    autoComplete="given-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && next()}
                    placeholder="Seu nome"
                  />
                )}
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="type-display text-[2rem] sm:text-[2.6rem]">Qual é o ritmo do seu dia?</h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
                Esses horários desenham sua régua do dia no dashboard. Você pode mudar quando quiser.
              </p>
              <div className="mt-10 grid max-w-sm grid-cols-2 gap-4">
                <Field label="Acordar" error={errors.wakeTime}>
                  {(p) => <Input {...p} type="time" value={wakeTime} onChange={(e) => setWake(e.target.value)} />}
                </Field>
                <Field label="Dormir" error={errors.sleepTime}>
                  {(p) => <Input {...p} type="time" value={sleepTime} onChange={(e) => setSleep(e.target.value)} />}
                </Field>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="type-display text-[2rem] sm:text-[2.6rem]">Onde você quer evoluir?</h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
                Escolha as áreas que importam agora. Comece por poucas — dá para ampliar depois.
              </p>
              <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Áreas de foco">
                {CATEGORY_IDS.map((c) => (
                  <Toggle
                    key={c}
                    pressed={areas.includes(c)}
                    onChange={(on) => setAreas((a) => (on ? [...a, c] : a.filter((x) => x !== c)))}
                  >
                    <span className="size-1.5 rounded-full" style={{ background: CATEGORIES[c].tone }} />
                    {CATEGORIES[c].label}
                  </Toggle>
                ))}
              </div>
              {errors.focusAreas && (
                <p role="alert" className="mt-3 text-xs text-warn">
                  {errors.focusAreas}
                </p>
              )}
            </>
          )}

          {step === 3 && builder && (
            <>
              <h1 className="type-display text-[2rem] sm:text-[2.6rem]">Monte sua rotina</h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
                Liga o que faz parte do seu dia e acerta os horários. O FORGE monta a agenda, as refeições e a meta de água. Dá
                para mudar tudo depois.
              </p>
              <div className="mt-8">
                <RoutineBuilderForm state={builder} onChange={setBuilder} />
              </div>
            </>
          )}
        </div>

        <div className="mt-12 flex items-center justify-between">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)} icon={<ArrowLeft size={16} />}>
              Voltar
            </Button>
          ) : (
            <span />
          )}
          {step < STEPS.length - 1 ? (
            <Button variant="primary" onClick={next}>
              Continuar
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={() => finish(false)}>
                Pular
              </Button>
              <Button variant="primary" onClick={() => finish(true)}>
                Criar minha rotina
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
