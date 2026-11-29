"use client";

import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Verse } from "@/lib/content/verses";
import { VERSES_SOURCE } from "@/lib/content/verses";
import { renderVerseImage, type ShareFormat } from "@/lib/share/verse-image";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { useToast } from "@/components/ui/feedback";

const SITE = "forge-seven-psi.vercel.app";

function fileName(ref: string) {
  const slug = ref
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return `forge-${slug || "versiculo"}.png`;
}

/**
 * Compartilhar o versículo como imagem. A imagem é gerada no aparelho; no celular
 * abre a folha de compartilhamento do sistema (WhatsApp, Instagram, Status…),
 * no computador baixa o arquivo.
 */
export function ShareVerseDialog({ verse, label, open, onClose }: { verse: Verse; label: string; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [format, setFormat] = useState<ShareFormat>("story");
  const [image, setImage] = useState<{ blob: Blob; url: string; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const key = `${verse.ref}|${format}`;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    let url = "";
    renderVerseImage(
      { text: verse.text, reference: verse.ref, label, site: SITE, source: `Texto: ${VERSES_SOURCE.name} · ${VERSES_SOURCE.license}` },
      format,
    )
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setImage({ blob, url, key });
      })
      .catch(() => alive && toast({ message: "Não foi possível gerar a imagem neste navegador." }));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, verse.text, verse.ref, label, format, key, toast]);

  const ready = image && image.key === key ? image : null;
  const file = ready ? new File([ready.blob], fileName(verse.ref), { type: "image/png" }) : null;
  const canShareFile = typeof navigator !== "undefined" && !!file && !!navigator.canShare?.({ files: [file] });

  function download() {
    if (!ready || !file) return;
    const a = document.createElement("a");
    a.href = ready.url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function share() {
    if (!file) return;
    setBusy(true);
    try {
      await navigator.share({ files: [file], text: `${verse.ref} — pelo FORGE: https://${SITE}` });
    } catch (e) {
      // Cancelar a folha de compartilhamento não é erro.
      if ((e as Error)?.name !== "AbortError") download();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Compartilhar versículo"
      description="Uma imagem para mandar no WhatsApp ou postar no Instagram."
      footer={
        <>
          <Button variant="ghost" icon={<Download size={16} />} onClick={download} disabled={!ready}>
            Baixar imagem
          </Button>
          {canShareFile && (
            <Button variant="primary" icon={<Share2 size={16} />} onClick={() => void share()} disabled={!ready || busy}>
              Compartilhar
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Segmented<ShareFormat>
          label="Formato"
          value={format}
          onChange={setFormat}
          options={[
            { value: "story", label: "Story / Status" },
            { value: "square", label: "Post quadrado" },
          ]}
        />
        <div className="flex justify-center rounded-md bg-bg p-3">
          {ready ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={ready.url}
              alt={`Imagem com o versículo ${verse.ref}`}
              className={format === "story" ? "h-[46dvh] max-h-[460px] w-auto rounded-md" : "w-full max-w-[340px] rounded-md"}
            />
          ) : (
            <div className={format === "story" ? "aspect-[9/16] h-[46dvh] max-h-[460px] animate-pulse rounded-md bg-surface-2" : "aspect-square w-full max-w-[340px] animate-pulse rounded-md bg-surface-2"} />
          )}
        </div>
        <p className="text-xs leading-relaxed text-faint">
          {canShareFile
            ? "No WhatsApp, escolha Status ou uma conversa. No Instagram, escolha Stories ou Feed."
            : "Baixe a imagem e poste no WhatsApp ou no Instagram. No celular, o botão Compartilhar abre os apps direto."}
        </p>
      </div>
    </Dialog>
  );
}
