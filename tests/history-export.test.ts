import { describe, expect, it } from "vitest";
import { emptyHistory, record, redo, undo } from "@/stores/history";
import { computeCrop, computePixelRatio, safeFileName } from "@/lib/export-math";
import { exportSettingsSchema } from "@/schemas";
import { formatDateSeparator, formatStatusBarTime, formatTime } from "@/lib/i18n";

describe("desfazer/refazer", () => {
  it("desfaz e refaz", () => {
    let h = emptyHistory<number>();
    h = record(h, 1, null, 0);
    h = record(h, 2, null, 10);
    const u = undo(h, 3)!;
    expect(u.value).toBe(2);
    const r = redo(u.h, 2)!;
    expect(r.value).toBe(3);
  });
  it("agrupa digitação rápida no mesmo campo", () => {
    let h = emptyHistory<string>();
    h = record(h, "a", "k", 0);
    h = record(h, "ab", "k", 100);
    h = record(h, "abc", "k", 200);
    expect(h.past).toEqual(["a"]);
    h = record(h, "abcd", "k", 5000);
    expect(h.past).toEqual(["a", "abcd"]);
  });
});

describe("exportação", () => {
  const base = exportSettingsSchema.parse({});
  it("resolução original do iPhone 16 Pro Max = 1320 px", () => {
    expect(440 * computePixelRatio({ ...base, sizing: "device" }, 440, 3)).toBe(1320);
    expect(956 * computePixelRatio({ ...base, sizing: "device" }, 440, 3)).toBe(2868);
  });
  it("larguras fixas e escala", () => {
    expect(Math.round(440 * computePixelRatio({ ...base, sizing: "w1080" }, 440, 3))).toBe(1080);
    expect(Math.round(440 * computePixelRatio({ ...base, sizing: "w1440" }, 440, 3))).toBe(1440);
    expect(computePixelRatio({ ...base, sizing: "scale", scale: 2 }, 440, 3)).toBe(2);
    expect(Math.round(440 * computePixelRatio({ ...base, sizing: "custom", customWidth: 900 }, 440, 3))).toBe(900);
  });
  it("recorte por percentual", () => {
    expect(computeCrop(1000, 2000, { top: 10, bottom: 10, left: 0, right: 50 })).toEqual({ sx: 0, sy: 200, sw: 550, sh: 1600 });
  });
  it("nome de arquivo seguro", () => {
    expect(safeFileName("Depoimento — Joana ❤️ Ótimo!")).toBe("depoimento-joana-otimo");
  });
});

describe("idioma da interface representada", () => {
  it("horários 12/24h", () => {
    expect(formatTime("14:05", false, "pt-BR")).toBe("14:05");
    expect(formatTime("14:05", true, "en")).toBe("2:05 PM");
    expect(formatStatusBarTime("09:41", false)).toBe("9:41");
  });
  it("separadores de data", () => {
    const ref = new Date("2026-03-12T10:00:00");
    expect(formatDateSeparator("2026-03-12", "pt-BR", ref)).toBe("Hoje");
    expect(formatDateSeparator("2026-03-11", "en", ref)).toBe("Yesterday");
    expect(formatDateSeparator("2026-03-11", "es", ref)).toBe("Ayer");
    expect(formatDateSeparator("2026-01-02", "pt-PT", ref)).toBe("02/01/2026");
  });
});
