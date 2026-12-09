"use client";

import type { MediaItem } from "@/types";
import { SCHEMA_VERSION } from "@/types";
import { nowIso, uid } from "@/lib/factory";

// Todo o processamento de imagens acontece localmente no navegador (canvas).
// Nenhuma imagem é enviada para servidores.

export const ACCEPTED = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
const MAX_SIDE = 2600;

export function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("Não foi possível abrir a imagem."));
    img.src = src;
  });
}

function canvasToDataUrl(c: HTMLCanvasElement, mime: string, quality = 0.92) {
  const type = mime === "image/jpg" ? "image/jpeg" : mime;
  return c.toDataURL(type, type === "image/png" ? undefined : quality);
}

export async function fileToMedia(file: File, opts: { kind: MediaItem["kind"]; folder: string }): Promise<MediaItem> {
  if (!ACCEPTED.includes(file.type)) throw new Error(`Formato não suportado: ${file.name}. Use PNG, JPG ou WebP.`);
  const src = await readAsDataUrl(file);
  const img = await loadImage(src);
  let { naturalWidth: w, naturalHeight: h } = img;
  let dataUrl = src;
  if (Math.max(w, h) > MAX_SIDE) {
    const k = MAX_SIDE / Math.max(w, h);
    w = Math.round(w * k);
    h = Math.round(h * k);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")!.drawImage(img, 0, 0, w, h);
    dataUrl = canvasToDataUrl(c, file.type);
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid("img_"),
    name: file.name.replace(/\.[^.]+$/, ""),
    folder: opts.folder,
    kind: opts.kind,
    mime: file.type === "image/jpg" ? "image/jpeg" : file.type,
    dataUrl,
    width: w,
    height: h,
    size: Math.round((dataUrl.length * 3) / 4),
    tags: [],
    createdAt: nowIso(),
  };
}

export interface Region {
  x: number; // 0-1
  y: number;
  w: number;
  h: number;
  mode: "pixelate" | "blur" | "box";
}

export interface ProcessOptions {
  crop: { top: number; right: number; bottom: number; left: number }; // %
  width: number | null; // redimensionar (px)
  blur: number; // px na imagem inteira
  regions: Region[];
}

/** Aplica recorte, redimensionamento, desfoque e anonimização por regiões. */
export async function processImage(item: MediaItem, o: ProcessOptions): Promise<MediaItem> {
  const img = await loadImage(item.dataUrl);
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const sx = Math.round((W * o.crop.left) / 100);
  const sy = Math.round((H * o.crop.top) / 100);
  const sw = Math.max(1, Math.round(W - sx - (W * o.crop.right) / 100));
  const sh = Math.max(1, Math.round(H - sy - (H * o.crop.bottom) / 100));
  const outW = o.width && o.width > 0 ? Math.round(o.width) : sw;
  const outH = Math.round((sh * outW) / sw);

  const c = document.createElement("canvas");
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  if (o.blur > 0) ctx.filter = `blur(${o.blur}px)`;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  ctx.filter = "none";

  // Regiões são relativas à imagem ORIGINAL; converte para o recorte.
  for (const r of o.regions) {
    const rx = ((r.x * W - sx) / sw) * outW;
    const ry = ((r.y * H - sy) / sh) * outH;
    const rw = ((r.w * W) / sw) * outW;
    const rh = ((r.h * H) / sh) * outH;
    if (rw < 1 || rh < 1) continue;
    if (r.mode === "box") {
      ctx.fillStyle = "#111";
      ctx.fillRect(rx, ry, rw, rh);
    } else if (r.mode === "blur") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.clip();
      ctx.filter = `blur(${Math.max(8, Math.min(rw, rh) / 4)}px)`;
      ctx.drawImage(c, 0, 0);
      ctx.restore();
      ctx.filter = "none";
    } else {
      const block = Math.max(6, Math.round(Math.min(rw, rh) / 6));
      const tmp = document.createElement("canvas");
      tmp.width = Math.max(1, Math.round(rw / block));
      tmp.height = Math.max(1, Math.round(rh / block));
      const t = tmp.getContext("2d")!;
      t.drawImage(c, rx, ry, rw, rh, 0, 0, tmp.width, tmp.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, rx, ry, rw, rh);
      ctx.imageSmoothingEnabled = true;
    }
  }
  const dataUrl = canvasToDataUrl(c, item.mime);
  return { ...item, id: uid("img_"), name: `${item.name} (editada)`, dataUrl, width: outW, height: outH, size: Math.round((dataUrl.length * 3) / 4), createdAt: nowIso() };
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
