"use client";

import { useEffect } from "react";
import { useApp, flushNow } from "@/stores/app-store";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { PreviewCanvas } from "@/components/preview/PreviewCanvas";
import { Inspector } from "./Inspector";
import { ProjectManager } from "@/features/projects/ProjectManager";
import { TemplateManager } from "@/features/templates/TemplateManager";
import { MediaLibrary } from "@/features/media/MediaLibrary";
import { SettingsView } from "@/features/projects/SettingsView";
import { ExportStage } from "@/components/export/ExportStage";
import { ExportDialog } from "@/components/export/ExportDialog";
import { cn } from "@/components/ui";
import { useShortcuts } from "@/hooks/useShortcuts";

export function Studio() {
  const loaded = useApp((s) => s.loaded);
  const init = useApp((s) => s.init);
  const view = useApp((s) => s.view);
  const activeDocId = useApp((s) => s.activeDocId);
  const media = useApp((s) => s.media);
  const toasts = useApp((s) => s.toasts);
  const dismiss = useApp((s) => s.dismissToast);
  useShortcuts();

  useEffect(() => {
    void init();
    void import("@/lib/db").then(({ db }) =>
      db.getMeta<boolean>("adminLight").then((v) => document.documentElement.classList.toggle("admin-light", !!v))
    );
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (useApp.getState().saveState === "unsaved" || useApp.getState().saveState === "saving") {
        void flushNow();
        e.preventDefault();
      }
    };
    const onHide = () => document.visibilityState === "hidden" && void flushNow();
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [init]);

  if (!loaded) return <div className="flex h-screen items-center justify-center text-muted">Abrindo armazenamento local…</div>;

  const editing = view === "editor" && activeDocId;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="flex min-w-0 flex-1 overflow-hidden">
          {editing ? (
            <>
              <PreviewCanvas />
              <Inspector />
            </>
          ) : view === "templates" ? (
            <TemplateManager />
          ) : view === "media" ? (
            <MediaLibrary />
          ) : view === "settings" ? (
            <SettingsView />
          ) : (
            <ProjectManager />
          )}
        </main>
      </div>
      <ExportStage media={media} />
      <ExportDialog />
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismiss(t.id)}
            className={cn(
              "anim-in pointer-events-auto cursor-pointer rounded-lg border px-3 py-2.5 text-[12.5px] leading-snug shadow-xl",
              t.kind === "error" && "border-danger/40 bg-[#2a1418] text-[#ffd5da]",
              t.kind === "success" && "border-ok/30 bg-[#11251c] text-[#c9f5e0]",
              t.kind === "info" && "border-line bg-panel text-fg"
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
