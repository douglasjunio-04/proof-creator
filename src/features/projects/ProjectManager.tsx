"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Copy, Trash2, FolderKanban, ShieldCheck, FlaskConical, Star, History } from "lucide-react";
import type { ContentMode, Locale, Platform, SocialProofDoc } from "@/types";
import { useApp, useActiveProject } from "@/stores/app-store";
import { Badge, Button, ColorInput, Dialog, EmptyState, Field, Input, Select, cn } from "@/components/ui";
import { Composition } from "@/components/preview/Composition";
import { PLATFORM_META } from "@/components/editor/Sidebar";
import { LOCALE_LABELS } from "@/lib/i18n";
import { getDevice } from "@/lib/devices";
import { MediaField } from "@/features/media/MediaPicker";

function Thumb({ doc }: { doc: SocialProofDoc }) {
  const media = useApp((s) => s.media);
  const spec = getDevice(doc.device.model);
  const k = 150 / (spec.width + 36);
  return (
    <div className="checker flex h-[320px] items-center justify-center overflow-hidden">
      <div style={{ width: (spec.width + 36) * k, height: (spec.height + 36) * k }}>
        <div style={{ transform: `scale(${k})`, transformOrigin: "top left", width: "fit-content", pointerEvents: "none" }}>
          <Composition doc={doc} media={media} scope="screen" withFrame />
        </div>
      </div>
    </div>
  );
}

export function NewDocDialog({ open, onClose, initialPlatform }: { open: boolean; onClose: () => void; initialPlatform?: Platform | null }) {
  const templates = useApp((s) => s.templates);
  const project = useActiveProject();
  const createDoc = useApp((s) => s.createDoc);
  const [platform, setPlatform] = useState<Platform>(initialPlatform ?? "whatsapp");
  const [mode, setMode] = useState<ContentMode>("authentic");
  const [templateId, setTemplateId] = useState<string>("");
  const list = Object.values(templates)
    .filter((t) => t.platform === platform)
    .sort((a, b) => Number(project?.favoriteTemplateIds.includes(b.id) || b.favorite) - Number(project?.favoriteTemplateIds.includes(a.id) || a.favorite));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Nova prova social"
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              createDoc(platform, mode, templateId || undefined);
              onClose();
            }}
          >
            Criar e abrir editor
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <div className="mb-2 text-[12px] font-semibold">1. Plataforma</div>
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(PLATFORM_META) as Platform[]).map((p) => (
              <button key={p} type="button" onClick={() => (setPlatform(p), setTemplateId(""))} className={cn("flex flex-col items-center gap-2 rounded-lg border px-3 py-4 text-[12.5px] transition-colors", platform === p ? "border-accent bg-accent/10 text-fg" : "border-line text-muted hover:border-line-2")}>
                {PLATFORM_META[p].icon}
                {PLATFORM_META[p].label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[12px] font-semibold">2. Tipo de conteúdo</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMode("authentic")} className={cn("rounded-lg border p-3 text-left", mode === "authentic" ? "border-ok/60 bg-ok/5" : "border-line hover:border-line-2")}>
              <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                <ShieldCheck className="h-4 w-4 text-ok" /> Depoimento autêntico
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-muted">Importe uma captura ou conversa real. O original fica preservado, as alterações são registradas e a exportação exige origem e autorização.</div>
            </button>
            <button type="button" onClick={() => setMode("demo")} className={cn("rounded-lg border p-3 text-left", mode === "demo" ? "border-warn/60 bg-warn/5" : "border-line hover:border-line-2")}>
              <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                <FlaskConical className="h-4 w-4 text-warn" /> Simulação
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-muted">Conversa fictícia para testar layouts e demonstrações internas. Toda exportação leva o selo de conteúdo demonstrativo.</div>
            </button>
          </div>
        </div>
        <div>
          <div className="mb-2 text-[12px] font-semibold">3. Template {mode === "authentic" && <span className="font-normal text-dim">(só a apresentação visual é aplicada)</span>}</div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => setTemplateId("")} className={cn("rounded-lg border px-3 py-2.5 text-left text-[12px]", !templateId ? "border-accent bg-accent/10" : "border-line hover:border-line-2")}>
              <div className="font-medium">Em branco</div>
              <div className="text-[11px] text-dim">Padrões do projeto</div>
            </button>
            {list.map((t) => (
              <button key={t.id} type="button" onClick={() => setTemplateId(t.id)} className={cn("rounded-lg border px-3 py-2.5 text-left text-[12px]", templateId === t.id ? "border-accent bg-accent/10" : "border-line hover:border-line-2")}>
                <div className="flex items-center gap-1 font-medium">
                  {(t.favorite || project?.favoriteTemplateIds.includes(t.id)) && <Star className="h-3 w-3 fill-warn text-warn" />}
                  {t.name}
                </div>
                <div className="truncate text-[11px] text-dim">{t.description || (t.builtIn ? "Template inicial" : "Seu template")}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

export function ProjectManager() {
  const projects = useApp((s) => s.projects);
  const docs = useApp((s) => s.docs);
  const platformFilter = useApp((s) => s.platformFilter);
  const project = useActiveProject();
  const { createProject, updateProject, duplicateProject, deleteProject, setActiveProject, openDoc, duplicateDoc, deleteDoc, setView } = useApp.getState();
  const [q, setQ] = useState("");
  const [docQ, setDocQ] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const projectList = useMemo(
    () => Object.values(projects).filter((p) => !q || `${p.name} ${p.brand} ${p.product}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [projects, q]
  );
  const docList = Object.values(docs)
    .filter((d) => d.projectId === project?.id && (!platformFilter || d.platform === platformFilter) && (!docQ || `${d.name} ${d.tags.join(" ")}`.toLowerCase().includes(docQ.toLowerCase())))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="flex min-w-0 flex-1">
      <div className="flex w-64 shrink-0 flex-col border-r border-line">
        <div className="space-y-2 border-b border-line p-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold">Projetos</span>
            <Button size="sm" variant="secondary" onClick={() => createProject()}>
              <Plus className="h-3.5 w-3.5" /> Novo
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar projetos" className="pl-7" />
          </div>
        </div>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
          {projectList.map((p) => {
            const n = Object.values(docs).filter((d) => d.projectId === p.id).length;
            return (
              <button key={p.id} type="button" onClick={() => setActiveProject(p.id)} className={cn("flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left", p.id === project?.id ? "bg-panel-2" : "hover:bg-panel-2/60")}>
                <span className="h-7 w-7 shrink-0 rounded-md" style={{ background: p.brandColor }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium">{p.name}</span>
                  <span className="block truncate text-[11px] text-dim">
                    {[p.brand, p.product].filter(Boolean).join(" · ") || "Sem marca"} · {n} prova(s)
                  </span>
                </span>
              </button>
            );
          })}
          {projectList.length === 0 && <div className="p-3 text-[12px] text-dim">Nenhum projeto encontrado.</div>}
        </div>
      </div>

      {project ? (
        <div className="min-w-0 flex-1 overflow-y-auto">
          <div className="border-b border-line px-6 py-5">
            <div className="flex items-start gap-4">
              <div className="grid flex-1 grid-cols-3 gap-3">
                <Field label="Nome do projeto">
                  <Input value={project.name} onChange={(e) => updateProject(project.id, { name: e.target.value })} />
                </Field>
                <Field label="Marca">
                  <Input value={project.brand} onChange={(e) => updateProject(project.id, { brand: e.target.value })} />
                </Field>
                <Field label="Produto / oferta">
                  <Input value={project.product} onChange={(e) => updateProject(project.id, { product: e.target.value })} />
                </Field>
                <Field label="País">
                  <Input value={project.country} onChange={(e) => updateProject(project.id, { country: e.target.value })} placeholder="BR, PT, US…" />
                </Field>
                <Field label="Idioma padrão das provas">
                  <Select value={project.locale} onChange={(e) => updateProject(project.id, { locale: e.target.value as Locale })}>
                    {(Object.keys(LOCALE_LABELS) as Locale[]).map((l) => (
                      <option key={l} value={l}>
                        {LOCALE_LABELS[l]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Cor da identidade visual">
                  <ColorInput value={project.brandColor} onChange={(v) => updateProject(project.id, { brandColor: v })} />
                </Field>
                <Field label="Logo da marca" className="col-span-2">
                  <MediaField value={project.logoMediaId} onChange={(id) => updateProject(project.id, { logoMediaId: id })} kind="product" />
                </Field>
              </div>
              <div className="flex flex-col gap-1.5 pt-5">
                <Button size="sm" variant="secondary" onClick={() => setHistoryOpen(true)}>
                  <History className="h-3.5 w-3.5" /> Exportações ({project.exportHistory.length})
                </Button>
                <Button size="sm" variant="secondary" onClick={() => duplicateProject(project.id)}>
                  <Copy className="h-3.5 w-3.5" /> Duplicar projeto
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    if (window.confirm(`Excluir o projeto “${project.name}” e todas as suas provas? Esta ação não pode ser desfeita (faça um backup antes).`)) deleteProject(project.id);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Excluir
                </Button>
              </div>
            </div>
          </div>

          <div className="px-6 py-5">
            <div className="mb-4 flex items-center gap-3">
              <h2 className="text-[14px] font-semibold">{platformFilter ? PLATFORM_META[platformFilter].label : "Provas sociais"}</h2>
              {platformFilter && (
                <button className="text-[11.5px] text-dim hover:text-muted" onClick={() => setView("projects")}>
                  Ver todas
                </button>
              )}
              <div className="relative ml-auto w-56">
                <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
                <Input value={docQ} onChange={(e) => setDocQ(e.target.value)} placeholder="Pesquisar provas" className="pl-7" />
              </div>
              <Button variant="primary" onClick={() => setNewOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Nova prova
              </Button>
            </div>
            {docList.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="h-5 w-5" />}
                title="Nenhuma prova aqui ainda"
                text="Crie uma prova escolhendo a plataforma, importe um depoimento autêntico ou monte uma simulação identificada, escolha um template e personalize."
                action={
                  <Button variant="primary" onClick={() => setNewOpen(true)}>
                    <Plus className="h-3.5 w-3.5" /> Nova prova
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-4">
                {docList.map((d) => (
                  <div key={d.id} className="group overflow-hidden rounded-xl border border-line bg-panel transition-colors hover:border-line-2">
                    <button type="button" className="block w-full" onClick={() => openDoc(d.id)}>
                      <Thumb doc={d} />
                    </button>
                    <div className="flex items-center gap-2 border-t border-line px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-medium">{d.name}</div>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          {d.mode === "demo" ? <Badge tone="warn">Simulação</Badge> : <Badge tone="ok">Autêntico</Badge>}
                          <span className="text-[10.5px] text-dim">{PLATFORM_META[d.platform].label}</span>
                        </div>
                      </div>
                      <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
                        <Button size="icon" variant="ghost" title="Duplicar" onClick={() => duplicateDoc(d.id)}>
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" title="Excluir" onClick={() => window.confirm(`Excluir “${d.name}”?`) && deleteDoc(d.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-danger" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <EmptyState icon={<FolderKanban className="h-5 w-5" />} title="Selecione um projeto" text="Escolha um projeto à esquerda ou crie um novo." />
      )}
      {newOpen && <NewDocDialog open onClose={() => setNewOpen(false)} initialPlatform={platformFilter} />}
      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} title="Histórico de exportações" wide>
        {!project?.exportHistory.length ? (
          <div className="py-8 text-center text-[12.5px] text-muted">Nenhuma exportação ainda.</div>
        ) : (
          <table className="w-full text-[12px]">
            <thead className="text-left text-dim">
              <tr>
                <th className="pb-2 font-medium">Data</th>
                <th className="pb-2 font-medium">Prova</th>
                <th className="pb-2 font-medium">Formato</th>
                <th className="pb-2 font-medium">Tamanho</th>
                <th className="pb-2 font-medium">Tipo</th>
              </tr>
            </thead>
            <tbody>
              {project.exportHistory.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="py-1.5 text-muted">{new Date(r.at).toLocaleString("pt-BR")}</td>
                  <td className="py-1.5">{r.docName}</td>
                  <td className="py-1.5 uppercase">{r.format}</td>
                  <td className="py-1.5 tabular-nums text-muted">
                    {r.width} × {r.height}
                  </td>
                  <td className="py-1.5">{r.mode === "demo" ? <Badge tone="warn">Simulação</Badge> : <Badge tone="ok">Autêntico</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Dialog>
    </div>
  );
}
