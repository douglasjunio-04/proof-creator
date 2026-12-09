"use client";

import { useMemo, useRef, useState } from "react";
import { Star, Copy, Trash2, Download, Upload, Play, LayoutTemplate } from "lucide-react";
import type { SocialProofDoc, Template } from "@/types";
import { useApp, useActiveProject } from "@/stores/app-store";
import { Badge, Button, EmptyState, Segmented, cn } from "@/components/ui";
import { Composition } from "@/components/preview/Composition";
import { PLATFORM_META } from "@/components/editor/Sidebar";
import { getDevice } from "@/lib/devices";
import { authenticitySchema } from "@/schemas";
import { parseTemplate } from "@/schemas";
import { downloadBlob } from "@/components/export/export-engine";
import { safeFileName } from "@/lib/export-math";

function templateDoc(t: Template): SocialProofDoc {
  return { ...t.doc, id: t.id, projectId: "", authenticity: authenticitySchema.parse({}), createdAt: t.createdAt, updatedAt: t.updatedAt };
}

function TemplateThumb({ t }: { t: Template }) {
  const media = useApp((s) => s.media);
  const doc = useMemo(() => templateDoc(t), [t]);
  const spec = getDevice(doc.device.model);
  const k = 140 / (spec.width + 36);
  return (
    <div className="checker flex h-[305px] items-center justify-center overflow-hidden">
      <div style={{ width: (spec.width + 36) * k, height: (spec.height + 36) * k }}>
        <div style={{ transform: `scale(${k})`, transformOrigin: "top left", width: "fit-content", pointerEvents: "none" }}>
          <Composition doc={doc} media={media} scope="screen" withFrame />
        </div>
      </div>
    </div>
  );
}

export function TemplateManager() {
  const templates = useApp((s) => s.templates);
  const project = useActiveProject();
  const { createDoc, updateTemplate, duplicateTemplate, deleteTemplate, importTemplate, updateProject, toast } = useApp.getState();
  const [filter, setFilter] = useState<"all" | "fav" | "mine">("all");
  const fileRef = useRef<HTMLInputElement>(null);
  const isFav = (t: Template) => t.favorite || !!project?.favoriteTemplateIds.includes(t.id);
  const list = Object.values(templates)
    .filter((t) => (filter === "fav" ? isFav(t) : filter === "mine" ? !t.builtIn : true))
    .sort((a, b) => Number(isFav(b)) - Number(isFav(a)) || Number(a.builtIn) - Number(b.builtIn) || a.name.localeCompare(b.name));

  const exportJson = (t: Template) => {
    const blob = new Blob([JSON.stringify({ ...t, builtIn: false }, null, 2)], { type: "application/json" });
    downloadBlob(blob, `template-${safeFileName(t.name)}.json`);
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3">
        <h1 className="text-[15px] font-semibold">Templates</h1>
        <div className="w-72">
          <Segmented
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Todos" },
              { value: "fav", label: "Favoritos" },
              { value: "mine", label: "Meus" },
            ]}
          />
        </div>
        <div className="ml-auto">
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" /> Importar JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                importTemplate(parseTemplate(JSON.parse(await f.text())));
                toast("Template importado (como conteúdo demonstrativo).", "success");
              } catch {
                toast("Arquivo de template inválido.", "error");
              }
            }}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {list.length === 0 ? (
          <EmptyState icon={<LayoutTemplate className="h-5 w-5" />} title="Nenhum template" text="Salve um template a partir do editor (aba Visual) ou importe um arquivo JSON." />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
            {list.map((t) => (
              <div key={t.id} className="group overflow-hidden rounded-xl border border-line bg-panel hover:border-line-2">
                <TemplateThumb t={t} />
                <div className="space-y-2 border-t border-line p-3">
                  <div className="flex items-center gap-1.5">
                    <input
                      value={t.name}
                      disabled={t.builtIn}
                      onChange={(e) => updateTemplate(t.id, { name: e.target.value })}
                      className="min-w-0 flex-1 truncate rounded bg-transparent text-[12.5px] font-medium outline-none focus:bg-panel-2 disabled:opacity-100"
                      title={t.builtIn ? "Templates iniciais não podem ser renomeados; duplique para editar" : "Renomear"}
                    />
                    <button title="Favorito (global)" onClick={() => updateTemplate(t.id, { favorite: !t.favorite })}>
                      <Star className={cn("h-4 w-4", t.favorite ? "fill-warn text-warn" : "text-dim hover:text-muted")} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-dim">{PLATFORM_META[t.platform].icon}</span>
                    <span className="text-[11px] text-dim">{PLATFORM_META[t.platform].label}</span>
                    {t.builtIn ? <Badge>Inicial</Badge> : <Badge tone="accent">Meu</Badge>}
                  </div>
                  {project && (
                    <label className="flex items-center gap-1.5 text-[11px] text-muted">
                      <input
                        type="checkbox"
                        className="accent-[var(--color-accent)]"
                        checked={project.favoriteTemplateIds.includes(t.id)}
                        onChange={(e) =>
                          updateProject(project.id, {
                            favoriteTemplateIds: e.target.checked ? [...project.favoriteTemplateIds, t.id] : project.favoriteTemplateIds.filter((x) => x !== t.id),
                          })
                        }
                      />
                      Favorito em “{project.name}”
                    </label>
                  )}
                  <div className="flex gap-1">
                    <Button size="sm" variant="primary" className="flex-1" onClick={() => createDoc(t.platform, "demo", t.id)} title="Cria uma nova simulação neste projeto a partir do template">
                      <Play className="h-3.5 w-3.5" /> Usar
                    </Button>
                    <Button size="icon" variant="ghost" title="Duplicar" onClick={() => duplicateTemplate(t.id)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" title="Exportar JSON" onClick={() => exportJson(t)}>
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    {!t.builtIn && (
                      <Button size="icon" variant="ghost" title="Excluir" onClick={() => window.confirm(`Excluir o template “${t.name}”?`) && deleteTemplate(t.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
