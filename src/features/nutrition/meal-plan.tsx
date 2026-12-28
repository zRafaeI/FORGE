"use client";

import { useState } from "react";
import { Apple, Beef, Check, ChevronRight, ClipboardList, Leaf, ListChecks, Plus, Repeat, Share2, ShoppingCart, Wheat, X } from "lucide-react";
import type { FoodGroup, MealLog } from "@/lib/domain/types";
import { useForge } from "@/lib/store/forge-store";
import { addShoppingExtra, applyMealRoutine, removeShoppingExtra, resetShopping, toggleMealGroup, toggleShoppingItem } from "@/lib/store/actions";
import { findRoutine, GROUPS, MEAL_ROUTINES, photoFor, plateOf, type MealRoutine } from "@/lib/nutrition/routines";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/components/ui/cn";

export const GROUP_ICON: Record<FoodGroup, typeof Beef> = { proteina: Beef, vegetais: Leaf, carbo: Wheat, fruta: Apple };
const GROUP_COLOR: Record<FoodGroup, string> = {
  proteina: "var(--color-accent)",
  vegetais: "#5fbf6a",
  carbo: "#e3b45a",
  fruta: "#e9806a",
};

/* ---------- Escolher uma rotina pronta ---------- */

export function RoutinePicker() {
  const [open, setOpen] = useState<MealRoutine | null>(null);
  const [featured, ...rest] = MEAL_ROUTINES;
  return (
    <section aria-labelledby="routines-title">
      <h2 id="routines-title" className="type-title text-lg">
        Rotinas de refeição prontas
      </h2>
      <p className="mt-1 text-[14px] text-muted">Escolha uma e as refeições entram no seu dia com horário e ideias do que comer.</p>
      <button
        type="button"
        onClick={() => setOpen(featured)}
        className="mt-3 flex w-full items-center gap-4 rounded-lg border border-accent/40 bg-accent/[0.06] p-4 text-left transition-colors hover:border-accent/70"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-accent/15 text-accent">
          <ClipboardList size={21} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-medium text-accent">{featured.fit}</span>
          <span className="type-title block text-[16px] text-ink">{featured.name}</span>
          <span className="block text-[13px] text-muted">
            {featured.meals.length} refeições<span className="hidden sm:inline"> · {featured.pitch}</span>
          </span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-faint" aria-hidden />
      </button>
      <ul className="mt-2 divide-y divide-line-soft rounded-lg border border-line-soft">
        {rest.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => setOpen(r)} className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2">
              <ClipboardList size={17} className="shrink-0 text-accent" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] text-ink">{r.name}</span>
                <span className="block truncate text-[12.5px] text-muted">{r.fit}</span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-faint" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <RoutineDialog routine={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function RoutineDialog({ routine, onClose }: { routine: MealRoutine | null; onClose: () => void }) {
  const { data, update } = useForge();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const hasPlan = data.nutrition.plan.length > 0;
  const use = () => {
    if (!routine) return;
    update((d) => applyMealRoutine(d, routine.id, routine.meals));
    toast({ message: "Rotina ativada. As refeições já aparecem no seu dia." });
    setConfirm(false);
    onClose();
  };
  return (
    <>
      <Dialog open={routine !== null && !confirm} onClose={onClose} title={routine?.name ?? ""} description={routine?.pitch} size="lg">
        {routine && (
          <div className="flex flex-col gap-5">
            <ol className="divide-y divide-line-soft rounded-md border border-line-soft">
              {routine.meals.map((m) => (
                <li key={m.name} className="flex items-start gap-3 px-3.5 py-3">
                  {photoFor(m.ideas[0]) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoFor(m.ideas[0])} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-md object-cover" />
                  ) : (
                    <span className="size-14 shrink-0 rounded-md bg-surface-2" aria-hidden />
                  )}
                  <span className="num w-11 shrink-0 pt-0.5 text-[13px] text-muted">{m.time}</span>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold text-ink">{m.name}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-muted">{m.ideas.join(" · ou ")}</span>
                  </span>
                </li>
              ))}
            </ol>
            <RulesList rules={routine.rules} />
            <p className="text-[12.5px] text-faint">Orientação geral, sem contagem de calorias. Para quantidades certas para o seu corpo, um nutricionista é o caminho.</p>
            <div className="flex flex-col-reverse gap-2 border-t border-line-soft pt-4 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={onClose}>
                Fechar
              </Button>
              <Button variant="primary" icon={<Check size={16} strokeWidth={3} />} onClick={() => (hasPlan ? setConfirm(true) : use())}>
                Usar esta rotina
              </Button>
            </div>
          </div>
        )}
      </Dialog>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={use}
        title="Trocar seus horários?"
        description="Os horários de refeição que você montou saem e entram os da rotina. As refeições já registradas continuam no histórico."
        confirmLabel="Usar a rotina"
      />
    </>
  );
}

function RulesList({ rules }: { rules: string[] }) {
  return (
    <div>
      <p className="text-[14px] font-semibold text-ink">O que faz a diferença</p>
      <ul className="mt-2 space-y-1.5">
        {rules.map((r) => (
          <li key={r} className="flex gap-2 text-[13.5px] leading-snug text-muted">
            <Check size={15} className="mt-0.5 shrink-0 text-accent" strokeWidth={3} aria-hidden />
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Rotina em uso ---------- */

export function RoutineBanner() {
  const { data } = useForge();
  const r = findRoutine(data.nutrition.routineId);
  const [rules, setRules] = useState(false);
  const [shop, setShop] = useState(false);
  const [change, setChange] = useState(false);
  if (!r) return null;
  const s = data.nutrition.shopping ?? { checked: [], extra: [] };
  const total = r.shopping.reduce((t, c) => t + c.items.length, 0) + s.extra.length;
  const got = s.checked.length;
  return (
    <section className="surface flex flex-wrap items-center gap-3 rounded-lg p-4" aria-label="Rotina de refeições em uso">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent">
        <ClipboardList size={19} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-muted">Sua rotina</span>
        <span className="block truncate text-[15px] font-semibold text-ink">{r.name}</span>
      </span>
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="secondary" icon={<ListChecks size={15} />} onClick={() => setRules(true)}>
          Regras
        </Button>
        <Button size="sm" variant="secondary" icon={<ShoppingCart size={15} />} onClick={() => setShop(true)}>
          Compras {got ? `(${got}/${total})` : ""}
        </Button>
        <Button size="sm" variant="ghost" icon={<Repeat size={15} />} onClick={() => setChange(true)}>
          Trocar
        </Button>
      </div>
      <Dialog open={rules} onClose={() => setRules(false)} title="O que faz a diferença" description={r.name}>
        <RulesList rules={r.rules} />
        <p className="mt-4 text-[12.5px] text-faint">Não existe dieta que tira gordura de um lugar só: ela sai do corpo todo, com constância, sono e treino.</p>
      </Dialog>
      <ShoppingDialog open={shop} onClose={() => setShop(false)} routine={r} />
      <Dialog open={change} onClose={() => setChange(false)} title="Trocar de rotina" size="lg">
        <RoutinePicker />
      </Dialog>
    </section>
  );
}

/* ---------- Lista de compras ---------- */

function ShoppingDialog({ open, onClose, routine }: { open: boolean; onClose: () => void; routine: MealRoutine }) {
  const { data, update } = useForge();
  const toast = useToast();
  const s = data.nutrition.shopping ?? { checked: [], extra: [] };
  const [extra, setExtra] = useState("");
  const cats = [...routine.shopping, ...(s.extra.length ? [{ cat: "Seus itens", items: s.extra }] : [])];
  const share = async () => {
    const text = cats.map((c) => `${c.cat}:\n${c.items.filter((i) => !s.checked.includes(i)).map((i) => `• ${i}`).join("\n")}`).join("\n\n");
    try {
      if (navigator.share) await navigator.share({ title: "Lista de compras · FORGE", text });
      else {
        await navigator.clipboard.writeText(text);
        toast({ message: "Lista copiada." });
      }
    } catch {}
  };
  return (
    <Dialog open={open} onClose={onClose} title="Lista de compras da semana" description="Marque o que já pegou. Toque em Nova semana para recomeçar.">
      <div className="flex flex-col gap-5">
        {cats.map((c) => (
          <div key={c.cat}>
            <p className="text-[13px] font-semibold text-muted">{c.cat}</p>
            <ul className="mt-1.5 divide-y divide-line-soft rounded-md border border-line-soft">
              {c.items.map((i) => {
                const on = s.checked.includes(i);
                const mine = c.cat === "Seus itens";
                return (
                  <li key={i} className="flex items-center">
                    <button type="button" aria-pressed={on} onClick={() => update((d) => toggleShoppingItem(d, i))} className="flex flex-1 items-center gap-3 px-3 py-2.5 text-left text-[14px]">
                      <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-md border", on ? "border-accent bg-accent text-on-accent" : "border-line-strong")}>
                        {on && <Check size={13} strokeWidth={3.2} aria-hidden />}
                      </span>
                      <span className={cn(on ? "text-faint line-through" : "text-ink")}>{i}</span>
                    </button>
                    {mine && (
                      <IconButton label={`Tirar ${i}`} onClick={() => update((d) => removeShoppingExtra(d, i))}>
                        <X size={15} />
                      </IconButton>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!extra.trim()) return;
            update((d) => addShoppingExtra(d, extra));
            setExtra("");
          }}
        >
          <Input className="h-10 flex-1" value={extra} maxLength={80} aria-label="Adicionar item à lista" placeholder="Adicionar item (ex.: limão)" onChange={(e) => setExtra(e.target.value)} />
          <Button type="submit" variant="secondary" icon={<Plus size={15} />}>
            Adicionar
          </Button>
        </form>
        <div className="flex flex-wrap justify-between gap-2 border-t border-line-soft pt-4">
          <Button variant="ghost" onClick={() => update((d) => resetShopping(d))}>
            Nova semana
          </Button>
          <Button variant="primary" icon={<Share2 size={15} />} onClick={() => void share()}>
            Mandar a lista
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/* ---------- O prato ---------- */

/** Prato em quatro partes: cada uma acende conforme o grupo aparece (valor 0..1). */
export function PlateSvg({ fill, size = 140 }: { fill: Record<FoodGroup, number>; size?: number }) {
  const order: FoodGroup[] = ["vegetais", "proteina", "carbo", "fruta"];
  const r = 40;
  const wedge = (i: number) => {
    const a0 = (i * Math.PI) / 2 - Math.PI / 2 + 0.06;
    const a1 = ((i + 1) * Math.PI) / 2 - Math.PI / 2 - 0.06;
    return `M50 50 L${50 + r * Math.cos(a0)} ${50 + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${50 + r * Math.cos(a1)} ${50 + r * Math.sin(a1)} Z`;
  };
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <circle cx="50" cy="50" r="48" fill="var(--color-surface-2)" stroke="var(--color-line)" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="var(--color-line-soft)" strokeWidth="1" />
      {order.map((g, i) => (
        <path key={g} d={wedge(i)} fill={GROUP_COLOR[g]} style={{ opacity: 0.12 + 0.88 * Math.min(1, fill[g]), transition: "opacity .6s ease" }} />
      ))}
    </svg>
  );
}

export function PlateCard({ meals }: { meals: MealLog[] }) {
  const p = plateOf(meals);
  const fill = Object.fromEntries(GROUPS.map((g) => [g.id, p.n ? p.count[g.id] / p.n : 0])) as Record<FoodGroup, number>;
  return (
    <section className="surface rounded-lg p-5" aria-labelledby="plate-title">
      <h2 id="plate-title" className="type-title text-[15px]">
        Seu prato hoje
      </h2>
      <div className="mt-3 flex items-center gap-4">
        <PlateSvg fill={fill} size={112} />
        <ul className="flex-1 space-y-1.5">
          {GROUPS.map((g) => {
            const I = GROUP_ICON[g.id];
            return (
              <li key={g.id} className="flex items-center gap-2 text-[13px]">
                <I size={14} style={{ color: GROUP_COLOR[g.id] }} aria-hidden />
                <span className="flex-1 text-ink">{g.label}</span>
                <span className="num text-muted">
                  {p.count[g.id]}/{p.n}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-3 text-[13px] leading-snug text-muted" aria-live="polite">
        {p.tip}
      </p>
    </section>
  );
}

/** Os quatro botões "o que teve" de uma refeição registrada. */
export function MealGroups({ meal }: { meal: MealLog }) {
  const { update } = useForge();
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={`O que teve em ${meal.name}`}>
      {GROUPS.map((g) => {
        const on = !!meal.groups?.includes(g.id);
        const I = GROUP_ICON[g.id];
        return (
          <button
            key={g.id}
            type="button"
            aria-pressed={on}
            onClick={() => update((d) => toggleMealGroup(d, meal.id, g.id))}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] transition-colors",
              on ? "border-transparent text-ink" : "border-line text-faint hover:text-muted",
            )}
            style={on ? { background: `color-mix(in oklab, ${GROUP_COLOR[g.id]} 22%, transparent)` } : undefined}
          >
            <I size={12} style={{ color: on ? GROUP_COLOR[g.id] : undefined }} aria-hidden />
            {g.short}
          </button>
        );
      })}
    </div>
  );
}

/** Ideias do que comer numa refeição planejada: a primeira com a foto do prato, e todas ao tocar. */
export function MealIdeas({ ideas, meal }: { ideas?: string[]; meal: string }) {
  const [open, setOpen] = useState(false);
  if (!ideas?.length) return null;
  const photo = photoFor(ideas[0]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="group mt-1.5 flex w-full items-center gap-3 text-left">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={52} height={52} loading="lazy" className="size-[52px] shrink-0 rounded-md object-cover ring-1 ring-line-soft transition-transform group-hover:scale-105" />
        )}
        <span className="min-w-0 text-[13px] leading-snug text-muted">
          <span className="text-faint">Ideia: </span>
          {ideas[0]}
          {ideas.length > 1 && <span className="ml-1.5 text-[12px] text-accent">+{ideas.length - 1} {ideas.length - 1 === 1 ? "ideia" : "ideias"}</span>}
        </span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={meal} description="Escolha o que combina com o seu dia." size="lg">
        <ul className="grid gap-3 sm:grid-cols-2">
          {ideas.map((i) => {
            const p = photoFor(i);
            return (
              <li key={i} className="overflow-hidden rounded-lg border border-line-soft bg-surface">
                {p ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p} alt={`Prato: ${i}`} width={384} height={384} loading="lazy" className="aspect-square w-full object-cover" />
                ) : (
                  <div className="flex aspect-[2/1] w-full items-center justify-center bg-surface-2 text-faint">
                    <ClipboardList size={22} aria-hidden />
                  </div>
                )}
                <p className="px-3.5 py-3 text-[14px] leading-snug text-ink">{i}</p>
              </li>
            );
          })}
        </ul>
      </Dialog>
    </>
  );
}
