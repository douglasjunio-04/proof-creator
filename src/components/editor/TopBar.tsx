"use client";

import { Check, Copy, Download, Layers, Loader2, Redo2, Save, Undo2, AlertTriangle, ShieldCheck, FlaskConical } from "lucide-react";
import { useApp, useActiveDoc, useActiveProject, flushNow } from "@/stores/app-store";
import { Badge, Button } from "@/components/ui";

export function TopBar() {
  const doc = useActiveDoc();
  const project = useActiveProject();
  const view = useApp((s) => s.view);
  const saveState = useApp((s) => s.saveState);
  const history = useApp((s) => (s.activeDocId ? s.history[s.activeDocId] : undefined));
  const { undo, redo, duplicateDoc, openDoc, setExportOpen, updateDoc, toast } = useApp.getState();
  const inEditor = view === "editor" && !!doc;

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-panel px-3">
      <div className="flex items-center gap-2 pr-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-[#4f8cff]">
          <Layers className="h-4 w-4 text-white" />
        </div>
        <span className="text-[13.5px] font-semibold tracking-tight">Social Proof Studio</span>
      </div>
      <div className="h-5 w-px bg-line" />
      <div className="flex min-w-0 items-center gap-2 text-[12.5px]">
        <span className="truncate text-muted">{project?.name ?? "—"}</span>
        {inEditor && (
          <>
            <span className="text-dim">/</span>
            <input
              value={doc.name}
              onChange={(e) => updateDoc((d) => void (d.name = e.target.value), "doc:name")}
              className="min-w-0 max-w-[260px] rounded bg-transparent px-1 py-0.5 font-medium text-fg outline-none hover:bg-panel-2 focus:bg-panel-2"
              aria-label="Nome da prova"
            />
            {doc.mode === "demo" ? (
              <Badge tone="warn">
                <FlaskConical className="h-3 w-3" /> Simulação
              </Badge>
            ) : (
              <Badge tone="ok">
                <ShieldCheck className="h-3 w-3" /> Autêntico
              </Badge>
            )}
          </>
        )}
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        <span className="mr-2 flex items-center gap-1.5 text-[11.5px] text-dim" aria-live="polite">
          {saveState === "saved" && (
            <>
              <Check className="h-3.5 w-3.5 text-ok" /> Salvo automaticamente
            </>
          )}
          {(saveState === "saving" || saveState === "unsaved") && (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando…
            </>
          )}
          {saveState === "error" && (
            <>
              <AlertTriangle className="h-3.5 w-3.5 text-danger" /> Erro ao salvar
            </>
          )}
        </span>
        <Button variant="ghost" size="icon" title="Desfazer (Ctrl/⌘+Z)" disabled={!inEditor || !history?.past.length} onClick={undo}>
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" title="Refazer (Ctrl/⌘+Shift+Z)" disabled={!inEditor || !history?.future.length} onClick={redo}>
          <Redo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Duplicar prova"
          disabled={!inEditor}
          onClick={() => {
            const id = duplicateDoc();
            if (id) openDoc(id);
          }}
        >
          <Copy className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          title="Salvar (Ctrl/⌘+S)"
          onClick={() => void flushNow().then(() => toast("Tudo salvo no armazenamento local.", "success"))}
        >
          <Save className="h-3.5 w-3.5" /> Salvar
        </Button>
        <Button variant="primary" title="Exportar (Ctrl/⌘+E)" disabled={!inEditor} onClick={() => setExportOpen(true)}>
          <Download className="h-3.5 w-3.5" /> Exportar
        </Button>
      </div>
    </header>
  );
}
