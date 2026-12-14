"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { useForge } from "@/lib/store/forge-store";

interface Tab {
  href: string;
  label: string;
}

/** Abas entre seções irmãs (ex.: Agenda e Hábitos dentro de "Minha rotina"). Cada aba é uma página. */
function SectionTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const pathname = usePathname();
  if (tabs.length < 2) return null;
  return (
    <nav aria-label={label} className="mb-6 inline-flex rounded-full border border-line-soft bg-surface p-1">
      {tabs.map((t) => {
        const on = pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
              on ? "bg-surface-3 text-ink" : "text-muted hover:text-ink",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Abas de "Minha rotina": a agenda do dia e os hábitos. */
export function RoutineTabs() {
  return (
    <SectionTabs
      label="Minha rotina"
      tabs={[
        { href: "/rotina", label: "Agenda" },
        { href: "/habitos", label: "Hábitos" },
      ]}
    />
  );
}

/** Abas de "Estudos": estudos e, para quem ativou, fé e propósito. */
export function StudyTabs() {
  const { data } = useForge();
  const tabs = [{ href: "/estudos", label: "Estudos" }];
  if (data.profile?.faithEnabled) tabs.push({ href: "/fe", label: "Fé e propósito" });
  return <SectionTabs label="Estudos" tabs={tabs} />;
}
