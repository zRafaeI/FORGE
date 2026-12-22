"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Run, StrengthWorkout } from "@/lib/domain/types";
import { loadPRs } from "@/lib/logic/training";
import { useForge } from "@/lib/store/forge-store";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { useToast } from "@/components/ui/feedback";
import { canvasToFile, drawRunCard, drawWorkoutCard, runCardInfo, workoutCardInfo, type CardStyle } from "./run-card";

export type ShareableRun = Pick<Run, "date" | "distanceKm" | "durationSec" | "path">;

/** Gera a imagem da corrida para postar no Stories. */
export function RunShareDialog({ run, onClose }: { run: ShareableRun | null; onClose: () => void }) {
  const { data } = useForge();
  return (
    <ImageShareDialog
      open={run !== null}
      onClose={onClose}
      title="Compartilhar corrida"
      fileBase={run ? `forge-corrida-${run.date}` : "forge-corrida"}
      depsKey={run ? `${run.date}-${run.distanceKm}-${run.durationSec}-${data.training.runs.length}` : ""}
      draw={(c, style) => {
        if (!run) return Promise.resolve();
        const seed = Math.round(run.distanceKm * 1000) + run.durationSec + Number(run.date.replaceAll("-", ""));
        return drawRunCard(c, runCardInfo(run, data.training), style, seed);
      }}
    />
  );
}

/** Gera a imagem do treino de musculação para postar no Stories. */
export function WorkoutShareDialog({ workout, onClose }: { workout: StrengthWorkout | null; onClose: () => void }) {
  const { data } = useForge();
  return (
    <ImageShareDialog
      open={workout !== null}
      onClose={onClose}
      title="Compartilhar treino"
      fileBase={workout ? `forge-treino-${workout.date}` : "forge-treino"}
      depsKey={workout ? `${workout.id}-${data.training.workouts.length}` : ""}
      draw={(c, style) => {
        if (!workout) return Promise.resolve();
        const prs = loadPRs(data.training.workouts).get(workout.id) ?? [];
        return drawWorkoutCard(c, workoutCardInfo(workout, prs), style);
      }}
    />
  );
}

export function ImageShareDialog({
  open,
  onClose,
  title,
  fileBase,
  depsKey,
  draw,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  fileBase: string;
  depsKey: string;
  draw: (c: HTMLCanvasElement, style: CardStyle) => Promise<void>;
}) {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState<CardStyle>("fundo");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    if (!open) {
      setPreview(null);
      return;
    }
    let alive = true;
    const c = canvasRef.current ?? document.createElement("canvas");
    drawRef.current(c, style).then(() => {
      if (alive) setPreview(c.toDataURL("image/png"));
    });
    return () => {
      alive = false;
    };
  }, [open, style, depsKey]);

  const fileName = `${fileBase}${style === "transparente" ? "-transparente" : ""}.png`;
  async function getFile() {
    const c = canvasRef.current;
    return c ? canvasToFile(c, fileName) : null;
  }

  async function share() {
    setBusy(true);
    try {
      const file = await getFile();
      if (!file) return;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        download(file);
        toast({ message: "Imagem baixada. Agora é só postar no Stories." });
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") toast({ message: "Não deu para compartilhar. Tente baixar a imagem." });
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const file = await getFile();
    if (file) {
      download(file);
      toast({ message: "Imagem baixada." });
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description="Uma imagem no tamanho do Stories, pronta para postar."
      footer={
        <>
          <Button variant="ghost" icon={<Download size={16} />} onClick={save}>
            Baixar
          </Button>
          <Button variant="primary" icon={<Share2 size={16} />} onClick={share} disabled={busy || !preview}>
            Compartilhar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Segmented<CardStyle>
          label="Estilo"
          value={style}
          onChange={setStyle}
          options={[
            { value: "fundo", label: "Com fundo" },
            { value: "transparente", label: "Sobre sua foto" },
          ]}
        />
        <div
          className={
            "mx-auto aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-lg border border-line-soft " +
            (style === "transparente" ? "share-checker" : "bg-surface-2")
          }
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Prévia da imagem" className="size-full object-cover" />
          ) : (
            <div className="size-full animate-pulse" aria-hidden />
          )}
        </div>
        {style === "transparente" && (
          <p className="text-xs text-faint">Fundo transparente: no Stories, cole a imagem por cima de uma foto sua correndo.</p>
        )}
        <canvas ref={canvasRef} className="hidden" aria-hidden />
      </div>
    </Dialog>
  );
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
