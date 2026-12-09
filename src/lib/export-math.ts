import type { ExportSettings } from "@/types";

/** Calcula o pixelRatio para atingir a resolução desejada a partir da largura lógica do elemento. */
export function computePixelRatio(settings: ExportSettings, logicalWidth: number, nativeScale: number): number {
  if (logicalWidth <= 0) return 1;
  switch (settings.sizing) {
    case "device":
      return nativeScale;
    case "w1080":
      return 1080 / logicalWidth;
    case "w1440":
      return 1440 / logicalWidth;
    case "custom":
      return Math.max(100, Math.min(8000, settings.customWidth || 1080)) / logicalWidth;
    case "scale":
    default:
      return settings.scale;
  }
}

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/** Recorte por percentual de cada lado (0-45%). */
export function computeCrop(width: number, height: number, crop: ExportSettings["crop"]): CropRect {
  const clamp = (v: number) => Math.max(0, Math.min(45, v || 0)) / 100;
  const sx = Math.round(width * clamp(crop.left));
  const sy = Math.round(height * clamp(crop.top));
  const sw = Math.max(1, Math.round(width - sx - width * clamp(crop.right)));
  const sh = Math.max(1, Math.round(height - sy - height * clamp(crop.bottom)));
  return { sx, sy, sw, sh };
}

export const MIME: Record<ExportSettings["format"], string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

export const EXT: Record<ExportSettings["format"], string> = { png: "png", jpeg: "jpg", webp: "webp" };

export function safeFileName(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9-_ ]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase()
      .slice(0, 60) || "prova-social"
  );
}
