"use client";

import { useMemo, useState } from "react";
import JSZip from "jszip";
import { Download, Package, Loader2, AlertTriangle } from "lucide-react";
import type { ExportSettings, SocialProofDoc } from "@/types";
import { useApp, useActiveDoc } from "@/stores/app-store";
import { Button, ColorInput, Dialog, Field, Input, Segmented, Slider, Toggle } from "@/components/ui";
import { captureDoc } from "./ExportStage";
import { downloadBlob } from "./export-engine";
import { EXT, safeFileName } from "@/lib/export-math";
import { getDevice } from "@/lib/devices";
import { exportBlockers } from "@/lib/authenticity";

export function ExportSettingsForm({ doc, compact }: { doc: SocialProofDoc; compact?: boolean }) {
  const updateDoc = useApp((s) => s.updateDoc);
  const e = doc.export;
  const set = (p: Partial<ExportSettings>) => updateDoc((d) => void Object.assign(d.export, p), `export:${Object.keys(p).join(",")}`);
  const spec = getDevice(doc.device.model);
  const chat = doc.platform === "whatsapp" || doc.platform === "instagram-dm";
  const scopes: { value: ExportSettings["scope"]; label: string }[] = [
    { value: "screen", label: "Tela completa" },
    ...(chat ? [{ value: "conversation" as const, label: "Apenas conversa" }, { value: "selected" as const, label: "Selecionadas" }] : []),
    ...(doc.platform === "instagram-comments" ? [{ value: "comments" as const, label: "Apenas comentários" }] : []),
    ...(doc.platform === "review" ? [{ value: "conversation" as const, label: "Apenas o card" }] : []),
  ];
  return (
    <div className="space-y-3">
      <Field label="Formato">
        <Segmented
          value={e.format}
          onChange={(v) => set({ format: v, background: v === "jpeg" ? "solid" : e.background })}
          options={[
            { value: "png", label: "PNG" },
            { value: "jpeg", label: "JPG" },
            { value: "webp", label: "WebP" },
          ]}
        />
      </Field>
      {e.format !== "png" && (
        <Field label="Qualidade">
          <Slider value={e.quality} min={0.5} max={1} step={0.01} onChange={(v) => set({ quality: v })} />
        </Field>
      )}
      <Field label="Área exportada">
        <Segmented size="sm" value={scopes.some((s) => s.value === e.scope) ? e.scope : "screen"} onChange={(v) => set({ scope: v })} options={scopes} />
      </Field>
      <Field label="Resolução" hint={e.sizing === "device" ? `${spec.label}: ${spec.width * spec.nativeScale} px de largura (${spec.nativeScale}x).` : undefined}>
        <Segmented
          size="sm"
          value={e.sizing}
          onChange={(v) => set({ sizing: v })}
          options={[
            { value: "device", label: "Original" },
            { value: "w1080", label: "1080" },
            { value: "w1440", label: "1440" },
            { value: "custom", label: "Personal." },
            { value: "scale", label: "Escala" },
          ]}
        />
      </Field>
      {e.sizing === "custom" && (
        <Field label="Largura (px)">
          <Input type="number" min={100} max={8000} value={e.customWidth} onChange={(ev) => set({ customWidth: parseInt(ev.target.value || "0", 10) })} />
        </Field>
      )}
      {e.sizing === "scale" && (
        <Field label="Escala">
          <Segmented
            size="sm"
            value={e.scale}
            onChange={(v) => set({ scale: v })}
            options={[
              { value: 1, label: "1x" },
              { value: 2, label: "2x" },
              { value: 3, label: "3x" },
            ]}
          />
        </Field>
      )}
      {e.scope === "screen" && <Toggle label="Com moldura de smartphone" checked={e.withFrame} onChange={(v) => set({ withFrame: v })} />}
      <Field label="Fundo">
        <Segmented
          size="sm"
          value={e.format === "jpeg" ? "solid" : e.background}
          onChange={(v) => set({ background: v })}
          options={[
            { value: "solid", label: "Sólido" },
            { value: "transparent", label: "Transparente", title: e.format === "jpeg" ? "JPG não suporta transparência" : undefined },
          ]}
        />
      </Field>
      {(e.background === "solid" || e.format === "jpeg") && (
        <Field label="Cor de fundo">
          <ColorInput value={e.backgroundColor} onChange={(v) => set({ backgroundColor: v })} />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Cantos arredondados">
          <Slider value={e.cornerRadius} min={0} max={80} onChange={(v) => set({ cornerRadius: v })} suffix="pt" />
        </Field>
        <Field label="Margem">
          <Slider value={e.padding} min={0} max={120} onChange={(v) => set({ padding: v })} suffix="pt" />
        </Field>
      </div>
      {!compact && (
        <Field label="Recorte personalizado (% de cada lado)">
          <div className="grid grid-cols-4 gap-1.5">
            {(["top", "bottom", "left", "right"] as const).map((k) => (
              <label key={k} className="space-y-0.5 text-[10.5px] text-dim">
                {{ top: "Topo", bottom: "Base", left: "Esq.", right: "Dir." }[k]}
                <Input type="number" min={0} max={45} value={e.crop[k]} onChange={(ev) => set({ crop: { ...e.crop, [k]: Math.max(0, Math.min(45, Number(ev.target.value))) } })} className="h-7" />
              </label>
            ))}
          </div>
        </Field>
      )}
    </div>
  );
}

export function ExportDialog() {
  const open = useApp((s) => s.exportOpen);
  const doc = useActiveDoc();
  const docs = useApp((s) => s.docs);
  const selectedMsgs = useApp((s) => s.selectedMessageIds);
  const selectedComment = useApp((s) => s.selectedCommentId);
  const { setExportOpen, recordExport, toast } = useApp.getState();
  const [busy, setBusy] = useState<string | null>(null);
  const [last, setLast] = useState<{ url: string; w: number; h: number; size: number } | null>(null);
  const projectDocs = useMemo(() => (doc ? Object.values(docs).filter((d) => d.projectId === doc.projectId) : []), [docs, doc]);
  const [batchIds, setBatchIds] = useState<string[] | null>(null);
  if (!doc) return null;
  const blockers = exportBlockers(doc);
  const batch = batchIds ?? projectDocs.map((d) => d.id);

  const onlyIdsFor = (d: SocialProofDoc) => (d.platform === "instagram-comments" ? (selectedComment ? [selectedComment] : []) : selectedMsgs);

  const exportOne = async () => {
    if (blockers.length) return toast(blockers[0], "error");
    if (doc.export.scope === "selected" && !selectedMsgs.length) return toast("Selecione mensagens na pré-visualização ou na lista (Shift/Ctrl+clique).", "error");
    setBusy("Renderizando em alta resolução…");
    try {
      const r = await captureDoc(doc, doc.export, doc.export.scope === "selected" ? onlyIdsFor(doc) : null);
      const name = `${safeFileName(doc.name)}${doc.mode === "demo" ? "-simulacao" : ""}.${EXT[doc.export.format]}`;
      downloadBlob(r.blob, name);
      if (last) URL.revokeObjectURL(last.url);
      setLast({ url: URL.createObjectURL(r.blob), w: r.width, h: r.height, size: r.blob.size });
      recordExport({ docId: doc.id, docName: doc.name, format: doc.export.format, width: r.width, height: r.height, mode: doc.mode, scope: doc.export.scope });
      toast(`Exportado: ${r.width} × ${r.height} px.`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha na exportação.", "error");
    } finally {
      setBusy(null);
    }
  };

  const exportBatch = async () => {
    const list = projectDocs.filter((d) => batch.includes(d.id));
    const blocked = list.filter((d) => exportBlockers(d).length);
    const ok = list.filter((d) => !exportBlockers(d).length);
    if (!ok.length) return toast("Nenhuma prova pronta para exportar.", "error");
    const zip = new JSZip();
    const used = new Set<string>();
    try {
      for (let i = 0; i < ok.length; i++) {
        const d = ok[i];
        setBusy(`Exportando ${i + 1} de ${ok.length}: ${d.name}`);
        // Exportação em lote usa as configurações de cada prova, mas "Selecionadas" vira "Tela completa".
        const settings = { ...d.export, scope: d.export.scope === "selected" ? ("screen" as const) : d.export.scope };
        const r = await captureDoc(d, settings);
        let base = `${safeFileName(d.name)}${d.mode === "demo" ? "-simulacao" : ""}`;
        while (used.has(base)) base += "-2";
        used.add(base);
        zip.file(`${base}.${EXT[settings.format]}`, r.blob);
        recordExport({ docId: d.id, docName: d.name, format: settings.format, width: r.width, height: r.height, mode: d.mode, scope: settings.scope });
      }
      setBusy("Compactando ZIP…");
      const blob = await zip.generateAsync({ type: "blob" });
      downloadBlob(blob, `provas-${new Date().toISOString().slice(0, 10)}.zip`);
      toast(`${ok.length} imagem(ns) exportada(s) em ZIP.${blocked.length ? ` ${blocked.length} ignorada(s) por falta de autorização/origem.` : ""}`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha na exportação em lote.", "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !busy && setExportOpen(false)}
      title="Exportar imagem"
      wide
      footer={
        <>
          {busy && (
            <span className="mr-auto flex items-center gap-2 text-[12px] text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> {busy}
            </span>
          )}
          <Button variant="secondary" disabled={!!busy} onClick={exportBatch} title="Exporta as provas marcadas deste projeto num arquivo ZIP">
            <Package className="h-3.5 w-3.5" /> Lote em ZIP ({batch.length})
          </Button>
          <Button variant="primary" disabled={!!busy || blockers.length > 0} onClick={exportOne}>
            <Download className="h-3.5 w-3.5" /> Exportar esta prova
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[1fr_250px] gap-5">
        <div className="space-y-3">
          {blockers.length > 0 && (
            <div className="rounded-md border border-warn/30 bg-warn/5 px-3 py-2 text-[12px] text-muted">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-warn">
                <AlertTriangle className="h-3.5 w-3.5" /> Exportação bloqueada
              </div>
              {blockers.map((b) => (
                <div key={b}>• {b}</div>
              ))}
              <div className="mt-1 text-dim">Resolva na aba Autenticidade.</div>
            </div>
          )}
          {doc.mode === "demo" && <div className="rounded-md border border-line bg-panel-2 px-3 py-2 text-[12px] text-muted">Simulação: o selo “Simulação · Conteúdo demonstrativo” é incluído na imagem e não pode ser removido.</div>}
          <ExportSettingsForm doc={doc} />
        </div>
        <div className="space-y-3">
          <div className="text-[11.5px] font-medium text-muted">Última exportação</div>
          <div className="checker flex h-72 items-center justify-center overflow-hidden rounded-lg border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {last ? <img src={last.url} alt="Prévia da exportação" className="max-h-full max-w-full object-contain" /> : <span className="px-6 text-center text-[11.5px] text-dim">A imagem exportada aparece aqui.</span>}
          </div>
          {last && (
            <div className="text-[11.5px] text-dim">
              {last.w} × {last.h} px · {(last.size / 1024).toFixed(0)} KB
            </div>
          )}
          <div className="text-[11.5px] font-medium text-muted">Lote do projeto</div>
          <div className="max-h-40 space-y-1 overflow-y-auto">
            {projectDocs.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-[12px]">
                <input type="checkbox" checked={batch.includes(d.id)} onChange={(e) => setBatchIds(e.target.checked ? [...batch, d.id] : batch.filter((x) => x !== d.id))} className="accent-[var(--color-accent)]" />
                <span className="truncate">{d.name}</span>
                {exportBlockers(d).length > 0 && <span className="text-[10.5px] text-warn">pendente</span>}
              </label>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
