"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Search, Upload, X } from "lucide-react";
import type { MediaItem } from "@/types";
import { useApp } from "@/stores/app-store";
import { Button, Dialog, Input, cn } from "@/components/ui";
import { fileToMedia } from "./image-processing";

export function useUpload() {
  const addMedia = useApp((s) => s.addMedia);
  const toast = useApp((s) => s.toast);
  return async (files: FileList | File[], kind: MediaItem["kind"] = "photo", folder = "Geral") => {
    const added: MediaItem[] = [];
    for (const f of Array.from(files)) {
      try {
        const m = await fileToMedia(f, { kind, folder });
        addMedia(m);
        added.push(m);
      } catch (e) {
        toast(e instanceof Error ? e.message : "Falha ao importar imagem.", "error");
      }
    }
    return added;
  };
}

export function MediaPickerDialog({ open, onClose, onPick, kind = "photo" }: { open: boolean; onClose: () => void; onPick: (id: string) => void; kind?: MediaItem["kind"] }) {
  const media = useApp((s) => s.media);
  const upload = useUpload();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const items = useMemo(
    () =>
      Object.values(media)
        .filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase()) || m.folder.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [media, q]
  );
  return (
    <Dialog open={open} onClose={onClose} title="Escolher imagem" wide>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar por nome ou pasta" className="pl-7" />
        </div>
        <Button variant="primary" onClick={() => inputRef.current?.click()}>
          <Upload className="h-3.5 w-3.5" /> Enviar do computador
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          hidden
          onChange={async (e) => {
            if (!e.target.files?.length) return;
            const added = await upload(e.target.files, kind);
            e.target.value = "";
            if (added.length === 1) {
              onPick(added[0].id);
              onClose();
            }
          }}
        />
      </div>
      {items.length === 0 ? (
        <div className="py-12 text-center text-[12.5px] text-muted">A biblioteca está vazia. Envie uma imagem PNG, JPG ou WebP.</div>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {items.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onPick(m.id);
                onClose();
              }}
              className="group overflow-hidden rounded-lg border border-line bg-panel-2 text-left hover:border-accent"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.dataUrl} alt="" className="aspect-square w-full object-cover" />
              <div className="truncate px-1.5 py-1 text-[11px] text-muted group-hover:text-fg">{m.name}</div>
            </button>
          ))}
        </div>
      )}
    </Dialog>
  );
}

/** Campo compacto: miniatura + escolher/remover. */
export function MediaField({ value, onChange, kind = "photo", round, label = "Escolher imagem" }: { value: string | null; onChange: (id: string | null) => void; kind?: MediaItem["kind"]; round?: boolean; label?: string }) {
  const item = useApp((s) => (value ? s.media[value] : undefined));
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => setOpen(true)} className={cn("flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border border-line bg-panel-2 text-dim hover:border-accent", round ? "rounded-full" : "rounded-md")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item ? <img src={item.dataUrl} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-4 w-4" />}
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => setOpen(true)} className="block max-w-full truncate text-[12px] text-fg hover:text-accent-2">
          {item ? item.name : label}
        </button>
        {item && <div className="text-[11px] text-dim">{item.width} × {item.height}</div>}
      </div>
      {value && (
        <Button variant="ghost" size="icon" title="Remover" onClick={() => onChange(null)}>
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
      <MediaPickerDialog open={open} onClose={() => setOpen(false)} onPick={(id) => onChange(id)} kind={kind} />
    </div>
  );
}
