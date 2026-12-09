"use client";

import { FolderKanban, LayoutTemplate, MessageCircle, Send, MessagesSquare, Star, Images, Settings, FileText } from "lucide-react";
import type { ReactNode } from "react";
import type { Platform } from "@/types";
import { useApp, useActiveProject } from "@/stores/app-store";
import { cn } from "@/components/ui";

export const PLATFORM_META: Record<Platform, { label: string; icon: ReactNode }> = {
  whatsapp: { label: "WhatsApp", icon: <MessageCircle className="h-4 w-4" /> },
  "instagram-dm": { label: "Instagram Direct", icon: <Send className="h-4 w-4" /> },
  "instagram-comments": { label: "Comentários", icon: <MessagesSquare className="h-4 w-4" /> },
  review: { label: "Avaliações", icon: <Star className="h-4 w-4" /> },
};

function Item({ active, icon, label, onClick, count }: { active?: boolean; icon: ReactNode; label: string; onClick: () => void; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors", active ? "bg-accent/15 text-accent-2" : "text-muted hover:bg-panel-2 hover:text-fg")}
    >
      {icon}
      <span className="flex-1 truncate text-left">{label}</span>
      {count !== undefined && count > 0 && <span className="text-[11px] text-dim">{count}</span>}
    </button>
  );
}

export function Sidebar() {
  const view = useApp((s) => s.view);
  const platformFilter = useApp((s) => s.platformFilter);
  const docs = useApp((s) => s.docs);
  const activeDocId = useApp((s) => s.activeDocId);
  const project = useActiveProject();
  const { setView, openDoc } = useApp.getState();
  const projectDocs = Object.values(docs)
    .filter((d) => d.projectId === project?.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const countFor = (p: Platform) => projectDocs.filter((d) => d.platform === p).length;

  return (
    <aside className="flex w-[216px] shrink-0 flex-col border-r border-line bg-panel">
      <div className="px-3 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-wider text-dim">Workspace</div>
      <nav className="space-y-0.5 px-2">
        <Item active={view === "projects" && !platformFilter} icon={<FolderKanban className="h-4 w-4" />} label="Projetos" onClick={() => setView("projects")} />
        <Item active={view === "templates"} icon={<LayoutTemplate className="h-4 w-4" />} label="Templates" onClick={() => setView("templates")} />
        {(Object.keys(PLATFORM_META) as Platform[]).map((p) => (
          <Item key={p} active={view === "projects" && platformFilter === p} icon={PLATFORM_META[p].icon} label={PLATFORM_META[p].label} count={countFor(p)} onClick={() => setView("projects", p)} />
        ))}
        <Item active={view === "media"} icon={<Images className="h-4 w-4" />} label="Biblioteca de imagens" onClick={() => setView("media")} />
        <Item active={view === "settings"} icon={<Settings className="h-4 w-4" />} label="Configurações" onClick={() => setView("settings")} />
      </nav>
      <div className="mt-4 flex items-center justify-between px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-dim">
        <span className="truncate">{project?.name ?? "Projeto"}</span>
      </div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {projectDocs.length === 0 && <div className="px-2.5 py-2 text-[11.5px] leading-snug text-dim">Nenhuma prova neste projeto ainda.</div>}
        {projectDocs.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => openDoc(d.id)}
            className={cn("flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12px] transition-colors", activeDocId === d.id && view === "editor" ? "bg-panel-2 text-fg" : "text-muted hover:bg-panel-2 hover:text-fg")}
          >
            <span className="text-dim">{PLATFORM_META[d.platform]?.icon ?? <FileText className="h-4 w-4" />}</span>
            <span className="flex-1 truncate">{d.name}</span>
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", d.mode === "demo" ? "bg-warn" : "bg-ok")} title={d.mode === "demo" ? "Simulação" : "Autêntico"} />
          </button>
        ))}
      </div>
    </aside>
  );
}
