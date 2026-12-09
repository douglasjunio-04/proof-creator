"use client";

import { useMemo, useRef, useState } from "react";
import { Images, Search, Upload, Trash2, Pencil, FolderInput, Folder } from "lucide-react";
import type { MediaItem } from "@/types";
import { useApp } from "@/stores/app-store";
import { Button, EmptyState, Input, Select, cn } from "@/components/ui";
import { useUpload } from "./MediaPicker";
import { MediaEditorDialog } from "./MediaEditor";
import { formatBytes } from "./image-processing";

const KIND_LABEL: Record<MediaItem["kind"], string> = { photo: "Fotografia", screenshot: "Screenshot", product: "Produto", document: "Documento", avatar: "Foto de perfil" };

/** Ids de mídia em uso por algum documento (para avisar antes de excluir). */
function usedIds(docs: ReturnType<typeof useApp.getState>["docs"]) {
  const set = new Set<string>();
  for (const d of Object.values(docs)) {
    const add = (id: string | null | undefined) => id && set.add(id);
    add(d.contact.avatarMediaId);
    add(d.conversation.wallpaperMediaId);
    add(d.review.avatarMediaId);
    add(d.review.photoMediaId);
    d.messages.forEach((m) => add(m.mediaId));
    d.comments.forEach((c) => (add(c.avatarMediaId), c.replies.forEach((r) => add(r.avatarMediaId))));
    d.authenticity.originalCaptureIds.forEach(add);
  }
  return set;
}

export function MediaLibrary() {
  const media = useApp((s) => s.media);
  const docs = useApp((s) => s.docs);
  const { updateMedia, deleteMedia, toast } = useApp.getState();
  const upload = useUpload();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState<string>("");
  const [kind, setKind] = useState<MediaItem["kind"]>("photo");
  const [editing, setEditing] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const folders = useMemo(() => Array.from(new Set(Object.values(media).map((m) => m.folder))).sort(), [media]);
  const inUse = useMemo(() => usedIds(docs), [docs]);
  const items = Object.values(media)
    .filter((m) => (!folder || m.folder === folder) && (!q || `${m.name} ${m.folder} ${m.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div
      className={cn("flex min-w-0 flex-1 flex-col", dragOver && "ring-2 ring-inset ring-accent")}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files.length) {
          const added = await upload(e.dataTransfer.files, kind, folder || "Geral");
          if (added.length) toast(`${added.length} imagem(ns) adicionada(s).`, "success");
        }
      }}
    >
      <div className="flex items-center gap-2 border-b border-line px-5 py-3">
        <h1 className="mr-3 text-[15px] font-semibold">Biblioteca de imagens</h1>
        <div className="relative w-64">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar" className="pl-7" />
        </div>
        <div className="w-40">
          <Select value={folder} onChange={(e) => setFolder(e.target.value)}>
            <option value="">Todas as pastas</option>
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </Select>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="w-36">
            <Select value={kind} onChange={(e) => setKind(e.target.value as MediaItem["kind"])} title="Tipo das próximas imagens enviadas">
              {(Object.keys(KIND_LABEL) as MediaItem["kind"][]).filter((k) => k !== "document").map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </Select>
          </div>
          <Button variant="primary" onClick={() => inputRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" /> Enviar imagens
          </Button>
          <input
            ref={inputRef}
            type="file"
            hidden
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              if (!e.target.files?.length) return;
              const added = await upload(e.target.files, kind, folder || "Geral");
              e.target.value = "";
              if (added.length) toast(`${added.length} imagem(ns) adicionada(s).`, "success");
            }}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {items.length === 0 ? (
          <EmptyState
            icon={<Images className="h-5 w-5" />}
            title={Object.keys(media).length ? "Nada encontrado" : "Biblioteca vazia"}
            text="Envie fotos de perfil, screenshots e imagens de produtos (PNG, JPG ou WebP). Tudo é processado e guardado localmente no seu navegador. Também pode arrastar arquivos para esta área."
            action={
              <Button variant="primary" onClick={() => inputRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> Enviar imagens
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
            {items.map((m) => (
              <div key={m.id} className="group overflow-hidden rounded-lg border border-line bg-panel">
                <div className="checker relative aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.dataUrl} alt="" className="h-full w-full object-contain" />
                  <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button size="icon" variant="secondary" title="Recortar, redimensionar ou anonimizar (gera cópia)" onClick={() => setEditing(m.id)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      title="Excluir"
                      onClick={() => {
                        if (inUse.has(m.id) && !window.confirm("Esta imagem está em uso numa ou mais provas. Excluir mesmo assim?")) return;
                        deleteMedia(m.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                  {inUse.has(m.id) && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">em uso</span>}
                </div>
                <div className="space-y-1 p-2">
                  <input value={m.name} onChange={(e) => updateMedia(m.id, { name: e.target.value })} className="w-full truncate rounded bg-transparent text-[12px] font-medium outline-none focus:bg-panel-2" />
                  <div className="flex items-center gap-1 text-[10.5px] text-dim">
                    <Folder className="h-3 w-3" />
                    <input
                      defaultValue={m.folder}
                      onBlur={(e) => e.target.value.trim() && updateMedia(m.id, { folder: e.target.value.trim() })}
                      className="w-20 rounded bg-transparent outline-none focus:bg-panel-2"
                      title="Pasta (edite para mover)"
                    />
                    <FolderInput className="h-3 w-3 opacity-0" />
                    <span className="ml-auto">
                      {m.width}×{m.height} · {formatBytes(m.size)}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-dim">{KIND_LABEL[m.kind]}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {editing && <MediaEditorDialog mediaId={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
