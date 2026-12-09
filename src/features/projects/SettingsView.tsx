"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Upload, HardDrive, Keyboard, Monitor } from "lucide-react";
import { useApp, flushNow } from "@/stores/app-store";
import { db } from "@/lib/db";
import { Button, Section, Segmented } from "@/components/ui";
import { downloadBlob } from "@/components/export/export-engine";

const SHORTCUTS: [string, string][] = [
  ["Ctrl/⌘ + Z", "Desfazer"],
  ["Ctrl/⌘ + Shift + Z · Ctrl + Y", "Refazer"],
  ["Ctrl/⌘ + S", "Salvar"],
  ["Ctrl/⌘ + E", "Exportar"],
  ["Ctrl/⌘ + Enter", "Nova mensagem"],
  ["Ctrl/⌘ + D", "Duplicar mensagens selecionadas"],
  ["Ctrl/⌘ + A", "Selecionar todas as mensagens"],
  ["Delete / Backspace", "Excluir mensagens selecionadas"],
  ["Alt + ↑ / ↓", "Mover mensagem selecionada"],
  ["Shift/Ctrl + clique", "Seleção múltipla"],
  ["Esc", "Limpar seleção / sair da tela cheia"],
];

export function SettingsView() {
  const { toast, reloadFromDb } = useApp.getState();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [light, setLight] = useState(false);
  const [usage, setUsage] = useState<string | null>(null);

  useEffect(() => {
    setLight(document.documentElement.classList.contains("admin-light"));
    navigator.storage?.estimate?.().then((e) => e.usage !== undefined && setUsage(`${(e.usage / 1024 / 1024).toFixed(1)} MB usados${e.quota ? ` de ${(e.quota / 1024 / 1024 / 1024).toFixed(1)} GB disponíveis` : ""}`));
    navigator.storage?.persist?.();
  }, []);

  return (
    <div className="min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl py-6">
        <h1 className="mb-4 px-3.5 text-[15px] font-semibold">Configurações</h1>
        <div className="overflow-hidden rounded-xl border border-line bg-panel">
          <Section title="Backup completo" icon={<HardDrive className="h-3.5 w-3.5" />}>
            <div className="text-[12px] leading-relaxed text-muted">
              Os projetos ficam guardados no IndexedDB deste navegador e sobrevivem a recarregar a página, fechar o navegador e reiniciar o computador. Para levar para outro computador ou ter uma cópia de segurança, exporte um backup JSON (inclui projetos, provas, imagens e templates).
              {usage && <div className="mt-1 text-dim">{usage}</div>}
            </div>
            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={async () => {
                  await flushNow();
                  const b = await db.exportBackup();
                  downloadBlob(new Blob([JSON.stringify(b)], { type: "application/json" }), `social-proof-studio-backup-${new Date().toISOString().slice(0, 10)}.json`);
                  toast(`Backup exportado: ${b.projects.length} projeto(s), ${b.docs.length} prova(s), ${b.media.length} imagem(ns).`, "success");
                }}
              >
                <Download className="h-3.5 w-3.5" /> Exportar backup
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> Restaurar backup
              </Button>
              <div className="w-56">
                <Segmented
                  size="sm"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: "merge", label: "Mesclar", title: "Mantém os dados atuais e acrescenta/atualiza os do backup" },
                    { value: "replace", label: "Substituir", title: "Apaga os dados atuais antes de restaurar" },
                  ]}
                />
              </div>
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
                    const raw = JSON.parse(await f.text());
                    if (mode === "replace" && !window.confirm("Substituir TODOS os dados atuais pelo backup?")) return;
                    await flushNow();
                    const r = await db.restoreBackup(raw, mode);
                    await reloadFromDb();
                    toast(`Backup restaurado: ${r.projects} projeto(s), ${r.docs} prova(s), ${r.media} imagem(ns), ${r.templates} template(s).`, "success");
                  } catch (err) {
                    console.error(err);
                    toast("Arquivo de backup inválido ou corrompido.", "error");
                  }
                }}
              />
            </div>
          </Section>
          <Section title="Aparência do painel" icon={<Monitor className="h-3.5 w-3.5" />}>
            <div className="text-[12px] text-muted">Independente do tema das imagens exportadas.</div>
            <div className="w-56">
              <Segmented
                value={light ? "light" : "dark"}
                onChange={(v) => {
                  const l = v === "light";
                  setLight(l);
                  document.documentElement.classList.toggle("admin-light", l);
                  void db.setMeta("adminLight", l);
                }}
                options={[
                  { value: "dark", label: "Escuro" },
                  { value: "light", label: "Claro" },
                ]}
              />
            </div>
          </Section>
          <Section title="Atalhos de teclado" icon={<Keyboard className="h-3.5 w-3.5" />}>
            <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[12px]">
              {SHORTCUTS.map(([k, v]) => (
                <div key={k} className="contents">
                  <kbd className="rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{k}</kbd>
                  <span className="text-fg/90">{v}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
