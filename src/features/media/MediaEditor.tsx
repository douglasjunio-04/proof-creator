"use client";

import { useRef, useState } from "react";
import { Square, Grid3x3, Droplets, Trash2 } from "lucide-react";
import { useApp } from "@/stores/app-store";
import { Button, Dialog, Field, Input, Segmented, Slider } from "@/components/ui";
import { processImage, type Region } from "./image-processing";

/** Editor local de imagem: recorte, redimensionamento, desfoque e anonimização por regiões. Gera uma cópia (o original é mantido). */
export function MediaEditorDialog({ mediaId, onClose, onSaved }: { mediaId: string; onClose: () => void; onSaved?: (newId: string) => void }) {
  const item = useApp((s) => s.media[mediaId]);
  const addMedia = useApp((s) => s.addMedia);
  const toast = useApp((s) => s.toast);
  const [crop, setCrop] = useState({ top: 0, right: 0, bottom: 0, left: 0 });
  const [width, setWidth] = useState<number | null>(null);
  const [blur, setBlur] = useState(0);
  const [regions, setRegions] = useState<Region[]>([]);
  const [mode, setMode] = useState<Region["mode"]>("pixelate");
  const [draft, setDraft] = useState<Region | null>(null);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  if (!item) return null;

  const pos = (e: React.PointerEvent) => {
    const r = boxRef.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  };
  const save = async () => {
    setBusy(true);
    try {
      const out = await processImage(item, { crop, width, blur, regions });
      addMedia(out);
      toast("Cópia editada salva na biblioteca. O original foi mantido.", "success");
      onSaved?.(out.id);
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha ao processar a imagem.", "error");
    } finally {
      setBusy(false);
    }
  };

  const all = draft ? [...regions, draft] : regions;
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Editar imagem · ${item.name}`}
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={busy} onClick={save}>
            {busy ? "Processando…" : "Salvar como cópia"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[1fr_240px] gap-4">
        <div className="checker flex items-center justify-center rounded-lg p-3">
          <div
            ref={boxRef}
            className="relative max-h-[60vh] cursor-crosshair select-none"
            style={{ aspectRatio: `${item.width} / ${item.height}`, height: "60vh", maxWidth: "100%" }}
            onPointerDown={(e) => {
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
              start.current = pos(e);
              setDraft({ ...start.current, w: 0, h: 0, mode });
            }}
            onPointerMove={(e) => {
              if (!start.current) return;
              const p = pos(e);
              const s = start.current;
              setDraft({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y), mode });
            }}
            onPointerUp={() => {
              if (draft && draft.w > 0.01 && draft.h > 0.005) setRegions((r) => [...r, draft]);
              setDraft(null);
              start.current = null;
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.dataUrl} alt="" draggable={false} className="h-full w-full" style={{ filter: blur ? `blur(${blur / 4}px)` : undefined }} />
            {/* área recortada */}
            <div className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 0 9999px rgba(0,0,0,0.55)", clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 ${crop.top}%,${crop.left}% ${crop.top}%,${crop.left}% ${100 - crop.bottom}%,${100 - crop.right}% ${100 - crop.bottom}%,${100 - crop.right}% ${crop.top}%,0 ${crop.top}%)` }} />
            {all.map((r, i) => (
              <div
                key={i}
                className="pointer-events-none absolute border border-white/70"
                style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`, background: r.mode === "box" ? "#111" : "rgba(124,92,255,0.35)", backdropFilter: r.mode === "box" ? undefined : "blur(6px)" }}
              />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Field label="Anonimizar regiões" hint="Arraste sobre a imagem para cobrir nomes, telefones ou rostos.">
            <Segmented
              size="sm"
              value={mode}
              onChange={setMode}
              options={[
                { value: "pixelate", label: <Grid3x3 className="h-3.5 w-3.5" />, title: "Pixelizar" },
                { value: "blur", label: <Droplets className="h-3.5 w-3.5" />, title: "Desfocar" },
                { value: "box", label: <Square className="h-3.5 w-3.5" />, title: "Tarja" },
              ]}
            />
            {regions.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setRegions([])}>
                <Trash2 className="h-3.5 w-3.5" /> Limpar {regions.length} região(ões)
              </Button>
            )}
          </Field>
          <Field label="Recortar (% de cada lado)">
            <div className="grid grid-cols-2 gap-2">
              {(["top", "bottom", "left", "right"] as const).map((k) => (
                <label key={k} className="space-y-0.5 text-[11px] text-dim">
                  {{ top: "Topo", bottom: "Base", left: "Esquerda", right: "Direita" }[k]}
                  <Input type="number" min={0} max={45} value={crop[k]} onChange={(e) => setCrop({ ...crop, [k]: Math.max(0, Math.min(45, Number(e.target.value))) })} className="h-7" />
                </label>
              ))}
            </div>
          </Field>
          <Field label="Desfoque da imagem inteira">
            <Slider value={blur} min={0} max={40} onChange={setBlur} suffix="px" />
          </Field>
          <Field label={`Largura final (original ${item.width}px)`}>
            <Input type="number" min={50} max={4000} placeholder={String(item.width)} value={width ?? ""} onChange={(e) => setWidth(e.target.value ? Number(e.target.value) : null)} />
          </Field>
        </div>
      </div>
    </Dialog>
  );
}
