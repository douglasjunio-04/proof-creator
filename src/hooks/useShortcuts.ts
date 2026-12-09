"use client";

import { useEffect } from "react";
import { useApp, flushNow } from "@/stores/app-store";

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);

/**
 * Atalhos:
 *  Ctrl/⌘+Z desfazer · Ctrl/⌘+Shift+Z ou Ctrl+Y refazer · Ctrl/⌘+S salvar · Ctrl/⌘+E exportar
 *  Ctrl/⌘+D duplicar mensagens selecionadas · Delete/Backspace excluir selecionadas
 *  Ctrl/⌘+A selecionar todas as mensagens · Ctrl/⌘+Enter nova mensagem · Esc limpar seleção
 *  Alt+↑/↓ mover mensagem selecionada
 */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useApp.getState();
      const mod = e.metaKey || e.ctrlKey;
      const typing = isTyping(e.target);
      const key = e.key.toLowerCase();
      if (mod && key === "s") {
        e.preventDefault();
        void flushNow().then(() => useApp.getState().toast("Projeto salvo no armazenamento local.", "success"));
        return;
      }
      if (!s.activeDocId || s.view !== "editor") return;
      if (mod && key === "e") {
        e.preventDefault();
        s.setExportOpen(true);
        return;
      }
      if (mod && key === "enter") {
        e.preventDefault();
        s.addMessage({}, s.selectedMessageIds[s.selectedMessageIds.length - 1]);
        return;
      }
      if (typing) return; // dentro de campos, o desfazer nativo do navegador continua funcionando
      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        s.redo();
      } else if (mod && key === "d") {
        e.preventDefault();
        s.duplicateMessages(s.selectedMessageIds);
      } else if (mod && key === "a") {
        e.preventDefault();
        const doc = s.docs[s.activeDocId];
        s.setSelection(doc.messages.map((m) => m.id));
      } else if ((e.key === "Delete" || e.key === "Backspace") && s.selectedMessageIds.length) {
        e.preventDefault();
        s.deleteMessages(s.selectedMessageIds);
      } else if (e.key === "Escape") {
        s.setSelection([]);
      } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown") && s.selectedMessageIds.length === 1) {
        e.preventDefault();
        const doc = s.docs[s.activeDocId];
        const i = doc.messages.findIndex((m) => m.id === s.selectedMessageIds[0]);
        const j = e.key === "ArrowUp" ? i - 1 : i + 1;
        if (i >= 0 && j >= 0 && j < doc.messages.length) s.moveMessage(i, j);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
