"use client";

import { toCanvas } from "html-to-image";
import type { ExportSettings } from "@/types";
import { computeCrop, computePixelRatio, MIME } from "@/lib/export-math";

export interface RenderedImage {
  blob: Blob;
  width: number;
  height: number;
}

async function waitForImages(node: HTMLElement) {
  const imgs = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) =>
      img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : new Promise<void>((res) => {
            img.onload = () => res();
            img.onerror = () => res();
          })
    )
  );
  if (document.fonts?.ready) await document.fonts.ready;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/**
 * Renderiza APENAS o nó da composição (nunca a interface do editor) em alta resolução.
 * Elementos marcados com data-editor-only são excluídos.
 */
export async function renderNode(node: HTMLElement, settings: ExportSettings, nativeScale: number): Promise<RenderedImage> {
  await waitForImages(node);
  const rect = node.getBoundingClientRect();
  const logicalWidth = node.offsetWidth || rect.width;
  const ratio = computePixelRatio(settings, logicalWidth, nativeScale);
  const source = await toCanvas(node, {
    pixelRatio: ratio,
    skipFonts: true,
    cacheBust: false,
    filter: (el) => !(el instanceof HTMLElement && el.dataset && el.dataset.editorOnly),
  });

  const crop = computeCrop(source.width, source.height, settings.crop);
  const pad = Math.round(Math.max(0, settings.padding) * ratio);
  const out = document.createElement("canvas");
  out.width = crop.sw + pad * 2;
  out.height = crop.sh + pad * 2;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível neste navegador.");
  ctx.imageSmoothingQuality = "high";

  // cornerRadius é em pontos lógicos; convertido para pixels da imagem final.
  const radius = Math.max(0, settings.cornerRadius) * ratio;
  const transparent = settings.background === "transparent" && settings.format !== "jpeg";
  if (radius > 0) {
    roundedRect(ctx, 0, 0, out.width, out.height, radius);
    ctx.clip();
  }
  if (!transparent) {
    ctx.fillStyle = settings.backgroundColor || "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, pad, pad, crop.sw, crop.sh);

  const blob = await new Promise<Blob | null>((res) => out.toBlob(res, MIME[settings.format], settings.format === "png" ? undefined : settings.quality));
  if (!blob) throw new Error("Falha ao gerar a imagem. Tente uma resolução menor.");
  if (settings.format === "webp" && blob.type !== "image/webp") {
    throw new Error("Este navegador não suporta exportação em WebP. Use PNG ou JPG.");
  }
  return { blob, width: out.width, height: out.height };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
