import { cn } from "./cn";

/** Foto de perfil ou a inicial do nome. */
export function Avatar({ name, src, size = 48, className }: { name: string; src?: string; size?: number; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span
      className={cn("type-title flex shrink-0 items-center justify-center rounded-full bg-accent text-on-accent", className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {name.trim().charAt(0).toUpperCase() || "F"}
    </span>
  );
}

/** Lê uma imagem, corta no centro em quadrado e reduz para 256 px (JPEG). */
export async function avatarFromFile(file: File, px = 256): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => fail(new Error("imagem"));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = px;
    c.height = px;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, px, px);
    let q = 0.85;
    let out = c.toDataURL("image/jpeg", q);
    while (out.length > 140_000 && q > 0.4) {
      q -= 0.1;
      out = c.toDataURL("image/jpeg", q);
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
