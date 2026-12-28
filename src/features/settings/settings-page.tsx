"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar, avatarFromFile } from "@/components/ui/avatar";
import Link from "next/link";
import { BarChart3, Bell, Camera, ChevronRight, Download, Eraser, LogOut, Palette, ShieldCheck, Smartphone, Trash2, Upload } from "lucide-react";
import { DeleteAccount } from "./delete-account";
import { isAdmin } from "@/lib/challenges/client";
import { useInstall } from "@/features/install/use-install";
import { DEFAULT_APPEARANCE } from "@/lib/theme/theme";
import { cn } from "@/components/ui/cn";
import { CATEGORIES } from "@/lib/domain/categories";
import { CATEGORY_IDS, type CategoryId } from "@/lib/domain/types";
import { fieldErrors, profileInputSchema } from "@/lib/domain/schemas";
import { updateProfile } from "@/lib/store/actions";
import { useForge } from "@/lib/store/forge-store";
import { useAuth } from "@/lib/store/auth";
import { InstallSection } from "@/features/install/install-ui";
import { toDateKey } from "@/lib/logic/dates";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Toggle } from "@/components/ui/form";
import { useToast } from "@/components/ui/feedback";
import { supabaseConfigured } from "@/lib/data/supabase-client";
import { DailyReminderSettings } from "@/features/reminders/daily-reminder";
import { AppearanceSettings } from "@/features/appearance/appearance-settings";

export function SettingsPage() {
  const { data, update, exportJson, importJson, reset, syncStatus } = useForge();
  const auth = useAuth();
  const cloud = auth.mode === "cloud" && auth.user;
  const SYNC_LABEL: Record<string, string> = {
    synced: "Tudo sincronizado.",
    saving: "Salvando alterações…",
    offline: "Sem conexão. As alterações estão neste dispositivo e serão enviadas quando a internet voltar.",
    error: "Houve um problema ao sincronizar. Tente recarregar a página.",
    local: "",
  };
  const toast = useToast();
  const p = data.profile!;
  const [name, setName] = useState(p.name);
  const [wakeTime, setWake] = useState(p.wakeTime);
  const [sleepTime, setSleep] = useState(p.sleepTime);
  const [areas, setAreas] = useState<CategoryId[]>(p.focusAreas);
  const [avatar, setAvatar] = useState(p.avatar);
  const [photoErr, setPhotoErr] = useState("");
  const photoRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [panel, setPanel] = useState<"profile" | "appearance" | "reminder" | "install" | null>(null);
  const install = useInstall();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    void isAdmin().then(setAdmin);
  }, []);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty =
    name !== p.name ||
    wakeTime !== p.wakeTime ||
    sleepTime !== p.sleepTime ||
    avatar !== p.avatar ||
    areas.join() !== p.focusAreas.join();

  function save(e: React.FormEvent) {
    e.preventDefault();
    // Fé e propósito segue a área de foco escolhida (sem caixa separada).
    const r = profileInputSchema.safeParse({ name, wakeTime, sleepTime, focusAreas: areas, faithEnabled: areas.includes("fe"), avatar });
    if (!r.success) {
      setErrors(fieldErrors(r.error));
      return;
    }
    setErrors({});
    update((d) => updateProfile(d, r.data));
    toast({ message: "Perfil salvo." });
    setPanel(null);
  }

  function download() {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `forge-backup-${toDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ message: "Backup exportado." });
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await importJson(await file.text());
      toast({ message: "Backup importado." });
    } catch (err) {
      toast({ message: err instanceof Error ? err.message : "Não foi possível importar o arquivo." });
    }
  }

  const theme = data.appearance ?? DEFAULT_APPEARANCE;
  const modeLabel = theme.mode === "light" ? "Claro" : theme.mode === "dark" ? "Escuro" : "Automático";
  const reminder = data.dailyReminder?.enabled ? data.dailyReminder.time : "Desligado";
  const showInstall = install !== null && install.kind !== "installed";

  return (
    <>
      <PageHeader title="Configurações" />

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
        <button
          type="button"
          onClick={() => setPanel("profile")}
          className="surface flex items-center gap-4 rounded-xl p-4 text-left transition-colors hover:border-line-strong"
        >
          <Avatar name={p.name} src={p.avatar} size={48} />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">{p.name}</span>
            <span className="block truncate text-[13px] text-muted">{cloud ? auth.user!.email : "Salvo neste navegador"}</span>
            {cloud && SYNC_LABEL[syncStatus] && <span className="block text-xs text-faint" role="status">{SYNC_LABEL[syncStatus]}</span>}
          </span>
          <ChevronRight size={17} className="shrink-0 text-faint" aria-hidden />
        </button>

        <Group title="Preferências">
          <Row icon={<Palette size={18} />} label="Aparência" value={modeLabel} onClick={() => setPanel("appearance")} />
          {supabaseConfigured && <Row icon={<Bell size={18} />} label="Lembrete diário" value={reminder} onClick={() => setPanel("reminder")} />}
        </Group>

        <Group title="FORGE">
          {showInstall && (
            <Row
              icon={<Smartphone size={18} />}
              label="Instalar o app"
              onClick={async () => {
                if (install!.kind === "prompt") {
                  if (await install!.install()) toast({ message: "FORGE instalado." });
                } else setPanel("install");
              }}
            />
          )}
          {admin && <Row icon={<BarChart3 size={18} />} label="Painel do FORGE" value="só você vê" href="/admin" />}
        </Group>

        <Group title="Dados e privacidade">
          <Row icon={<ShieldCheck size={18} />} label="Privacidade" href="/privacidade" />
          <Row icon={<Download size={18} />} label="Exportar backup" onClick={download} chevron={false} />
          <Row icon={<Upload size={18} />} label="Importar backup" onClick={() => fileRef.current?.click()} chevron={false} />
        </Group>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />

        <Group>
          {cloud && <Row icon={<LogOut size={18} />} label="Sair da conta" onClick={() => void auth.signOut()} chevron={false} />}
          <Row icon={<Eraser size={18} />} label="Apagar todos os dados" onClick={() => setConfirmReset(true)} danger chevron={false} />
          {cloud && (
            <DeleteAccount
              renderTrigger={(open) => <Row icon={<Trash2 size={18} />} label="Excluir conta" onClick={open} danger chevron={false} />}
            />
          )}
        </Group>
        <p className="-mt-4 text-center text-xs text-faint">
          {data.activities.length} atividades, {data.habits.length} hábitos e {data.checkIns.length} registros guardados.
        </p>
      </div>

      <Dialog open={panel === "profile"} onClose={() => setPanel(null)} title="Perfil e ritmo" size="sm">
        <form onSubmit={save} className="flex flex-col gap-6" noValidate aria-label="Perfil e ritmo">
          <div className="flex items-center gap-4">
            <Avatar name={name || p.name} src={avatar} size={72} />
            <div className="flex flex-col items-start gap-1.5">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={<Camera size={15} />} onClick={() => photoRef.current?.click()}>
                  {avatar ? "Trocar foto" : "Colocar foto"}
                </Button>
                {avatar && (
                  <Button size="sm" variant="ghost" onClick={() => setAvatar(undefined)}>
                    Remover
                  </Button>
                )}
              </div>
              <p className="min-h-4 text-xs text-warn" aria-live="polite">
                {photoErr}
              </p>
            </div>
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setPhotoErr("");
                try {
                  setAvatar(await avatarFromFile(f));
                } catch {
                  setPhotoErr("Não deu para abrir essa imagem. Tente outra.");
                }
              }}
            />
          </div>
          <Field label="Nome" error={errors.name}>
            {(f) => <Input {...f} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Acordar" error={errors.wakeTime}>
              {(f) => <Input {...f} type="time" value={wakeTime} onChange={(e) => setWake(e.target.value)} />}
            </Field>
            <Field label="Dormir" error={errors.sleepTime}>
              {(f) => <Input {...f} type="time" value={sleepTime} onChange={(e) => setSleep(e.target.value)} />}
            </Field>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-muted">Áreas de foco</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Áreas de foco">
              {CATEGORY_IDS.map((c) => (
                <Toggle key={c} pressed={areas.includes(c)} onChange={(on) => setAreas((a) => (on ? [...a, c] : a.filter((x) => x !== c)))}>
                  {CATEGORIES[c].label}
                </Toggle>
              ))}
            </div>
            {errors.focusAreas && <p className="mt-2 text-xs text-warn">{errors.focusAreas}</p>}
          </div>
          <Button type="submit" variant="primary" disabled={!dirty}>
            Salvar perfil
          </Button>
        </form>
      </Dialog>
      <Dialog open={panel === "appearance"} onClose={() => setPanel(null)} title="Aparência" size="sm">
        <AppearanceSettings bare />
      </Dialog>
      <Dialog open={panel === "reminder"} onClose={() => setPanel(null)} title="Lembrete diário" size="sm">
        <DailyReminderSettings />
      </Dialog>
      <Dialog open={panel === "install"} onClose={() => setPanel(null)} title="Instalar o FORGE" size="sm">
        <InstallSection />
      </Dialog>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => void reset()}
        title="Apagar todos os dados?"
        description={
          cloud
            ? "Os dados serão apagados da sua conta em todos os dispositivos. Isto não pode ser desfeito. Se quiser guardar seu histórico, exporte um backup antes."
            : "Isto não pode ser desfeito. Se quiser guardar seu histórico, exporte um backup antes."
        }
        confirmLabel="Apagar tudo"
      />
    </>
  );
}

/* ---------- Lista agrupada, no estilo das configurações do celular ---------- */

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      {title && <h2 className="mb-2 px-1 text-[13px] font-medium text-muted">{title}</h2>}
      <ul className="surface divide-y divide-line-soft overflow-hidden rounded-xl">{children}</ul>
    </section>
  );
}

function Row({
  icon,
  label,
  value,
  href,
  onClick,
  danger = false,
  chevron = true,
}: {
  icon: ReactNode;
  label: string;
  value?: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  chevron?: boolean;
}) {
  const inner = (
    <>
      <span className={cn("shrink-0", danger ? "danger-text" : "text-accent")} aria-hidden>
        {icon}
      </span>
      <span className={cn("min-w-0 flex-1 text-[15px]", danger && "danger-text")}>{label}</span>
      {value && <span className="max-w-[45%] truncate text-[13px] text-muted">{value}</span>}
      {chevron && <ChevronRight size={16} className="shrink-0 text-faint" aria-hidden />}
    </>
  );
  const cls = "flex min-h-14 w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-surface-2";
  return (
    <li>
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      )}
    </li>
  );
}
