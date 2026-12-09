"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Minus, Plus, Moon, Sun, Smartphone, ScanLine } from "lucide-react";
import { useApp, useActiveDoc } from "@/stores/app-store";
import { Composition } from "./Composition";
import { DEVICES, getDevice } from "@/lib/devices";
import { Button, Select, cn } from "@/components/ui";
import type { DeviceModel } from "@/types";

export function PreviewCanvas() {
  const doc = useActiveDoc();
  const media = useApp((s) => s.media);
  const zoom = useApp((s) => s.zoom);
  const fullscreen = useApp((s) => s.previewFullscreen);
  const selected = useApp((s) => s.selectedMessageIds);
  const selectedComment = useApp((s) => s.selectedCommentId);
  const { setZoom, setFullscreen, updateDoc, selectMessage, setSelection, selectComment } = useApp.getState();
  const areaRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0.6);
  const [natural, setNatural] = useState({ w: 440, h: 956 });

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setNatural({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc?.id]);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const compute = () => {
      const pad = fullscreen ? 40 : 56;
      const k = Math.min((area.clientWidth - pad) / natural.w, (area.clientHeight - pad) / natural.h);
      setFit(Math.max(0.15, Math.min(1.5, k)));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(area);
    return () => ro.disconnect();
  }, [natural, fullscreen]);

  useEffect(() => {
    if (!fullscreen) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && setFullscreen(false);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [fullscreen, setFullscreen]);

  if (!doc) return null;
  const spec = getDevice(doc.device.model);
  const scale = zoom === 0 ? fit : zoom;
  const isComments = doc.platform === "instagram-comments";

  const setTheme = (dark: boolean) =>
    updateDoc((d) => {
      d.theme = dark ? "dark" : "light";
      d.device.appearance = dark ? "dark" : "light";
      if (d.platform === "whatsapp" && d.conversation.wallpaper === "solid") d.conversation.wallpaperColor = dark ? "#0b141a" : "#efeae2";
    });

  const toolbar = (
    <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-line bg-panel px-3">
      <span className="text-[11.5px] font-medium text-muted">Pré-visualização</span>
      <div className="ml-3 w-44">
        <Select value={doc.device.model} onChange={(e) => updateDoc((d) => void (d.device.model = e.target.value as DeviceModel))} aria-label="Dispositivo">
          {Object.values(DEVICES).map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="ml-1 flex rounded-md border border-line bg-panel-2 p-0.5">
        <button title="Modo claro" onClick={() => setTheme(false)} className={cn("rounded px-1.5 py-1", doc.theme === "light" ? "bg-line-2 text-fg" : "text-dim")}>
          <Sun className="h-3.5 w-3.5" />
        </button>
        <button title="Modo escuro" onClick={() => setTheme(true)} className={cn("rounded px-1.5 py-1", doc.theme === "dark" ? "bg-line-2 text-fg" : "text-dim")}>
          <Moon className="h-3.5 w-3.5" />
        </button>
      </div>
      <Button variant={doc.device.showFrame ? "secondary" : "ghost"} size="sm" title="Moldura do aparelho" onClick={() => updateDoc((d) => void (d.device.showFrame = !d.device.showFrame))}>
        <Smartphone className="h-3.5 w-3.5" /> Moldura
      </Button>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" title="Diminuir zoom" onClick={() => setZoom(Math.max(0.15, +(scale - 0.1).toFixed(2)))}>
          <Minus className="h-3.5 w-3.5" />
        </Button>
        <button className="w-12 text-center text-[11.5px] tabular-nums text-muted hover:text-fg" title="Ajustar à área" onClick={() => setZoom(0)}>
          {Math.round(scale * 100)}%
        </button>
        <Button variant="ghost" size="icon" title="Aumentar zoom" onClick={() => setZoom(Math.min(3, +(scale + 0.1).toFixed(2)))}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
        <Button variant={zoom === 0 ? "secondary" : "ghost"} size="sm" title="Ajustar" onClick={() => setZoom(0)}>
          <ScanLine className="h-3.5 w-3.5" /> Ajustar
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setZoom(1)} title="Tamanho real (pontos iOS)">
          1:1
        </Button>
        <Button variant="ghost" size="icon" title={fullscreen ? "Sair da tela cheia (Esc)" : "Tela cheia"} onClick={() => setFullscreen(!fullscreen)}>
          {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </div>
  );

  const stage = (
    <div ref={areaRef} className="checker relative min-h-0 flex-1 overflow-auto" onClick={() => (setSelection([]), selectComment(null))}>
      <div className="flex min-h-full min-w-full items-center justify-center p-7" style={{ width: natural.w * scale + 56, height: natural.h * scale + 56 }}>
        <div style={{ width: natural.w * scale, height: natural.h * scale }}>
          <div ref={contentRef} style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: "fit-content" }}>
            <Composition
              doc={doc}
              media={media}
              scope="screen"
              ctx={{
                interactive: true,
                selectedIds: isComments ? (selectedComment ? [selectedComment] : []) : selected,
                onSelect: (id, e) => {
                  if (isComments) return selectComment(id);
                  selectMessage(id, e.shiftKey ? "range" : e.metaKey || e.ctrlKey ? "toggle" : "single");
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const footer = (
    <div className="flex h-8 shrink-0 items-center justify-center border-t border-line bg-panel text-[11.5px] text-dim">
      {spec.label} · {spec.width * spec.nativeScale} × {spec.height * spec.nativeScale} px
      {doc.mode === "demo" && <span className="ml-3 text-warn">Simulação: o selo de conteúdo demonstrativo é obrigatório na exportação</span>}
    </div>
  );

  if (fullscreen)
    return (
      <div className="fixed inset-0 z-40 flex flex-col bg-bg">
        {toolbar}
        {stage}
        {footer}
      </div>
    );

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      {toolbar}
      {stage}
      {footer}
    </section>
  );
}
