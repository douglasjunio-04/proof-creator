"use client";

import { useRef, useState } from "react";
import { ShieldCheck, Lock, FileUp, ImagePlus, History, RotateCcw, FlaskConical, AlertTriangle, EyeOff } from "lucide-react";
import type { Authenticity, PrivacySettings, SocialProofDoc } from "@/types";
import { useApp } from "@/stores/app-store";
import { Badge, Button, Field, Input, Section, Select, Textarea, Toggle, Dialog, cn } from "@/components/ui";
import { chatToMessages, parseWhatsAppExport } from "@/lib/whatsapp-import";
import { exportBlockers, parseSnapshot } from "@/lib/authenticity";
import { useUpload } from "@/features/media/MediaPicker";
import { MediaEditorDialog } from "@/features/media/MediaEditor";

export function PrivacyEditor({ doc }: { doc: SocialProofDoc }) {
  const updateDoc = useApp((s) => s.updateDoc);
  const p = doc.privacy;
  const set = (patch: Partial<PrivacySettings>) => updateDoc((d) => void Object.assign(d.privacy, patch), `privacy:${Object.keys(patch).join(",")}`);
  const [term, setTerm] = useState("");
  return (
    <Section title="Proteção de dados pessoais" icon={<EyeOff className="h-3.5 w-3.5" />}>
      <div className="text-[11.5px] leading-snug text-dim">Aplicada apenas na imagem: os dados originais continuam guardados para auditoria.</div>
      <Toggle label="Anonimizar nomes" checked={p.anonymizeNames} onChange={(v) => set({ anonymizeNames: v })} />
      {p.anonymizeNames && (
        <Field label="Nome exibido" hint="Vazio = iniciais (ex.: “M. S.”). Nomes de utilizador ficam “m•••••”.">
          <Input value={p.alias} onChange={(e) => set({ alias: e.target.value })} placeholder="Cliente" />
        </Field>
      )}
      <Toggle label="Desfocar fotos de perfil" checked={p.blurAvatars} onChange={(v) => set({ blurAvatars: v })} />
      <Toggle label="Ocultar números de telefone" checked={p.maskPhones} onChange={(v) => set({ maskPhones: v })} />
      <Toggle label="Ocultar e-mails" checked={p.maskEmails} onChange={(v) => set({ maskEmails: v })} />
      <Field label="Ocultar termos específicos" hint="Sobrenomes, endereços, CPF, nomes de terceiros…">
        <div className="flex gap-1.5">
          <Input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && term.trim()) {
                set({ redactTerms: Array.from(new Set([...p.redactTerms, term.trim()])) });
                setTerm("");
              }
            }}
            placeholder="Digite e pressione Enter"
          />
        </div>
        <div className="flex flex-wrap gap-1 pt-1">
          {p.redactTerms.map((t) => (
            <button key={t} className="rounded bg-line px-1.5 py-0.5 text-[11px] text-muted hover:text-danger" onClick={() => set({ redactTerms: p.redactTerms.filter((x) => x !== t) })}>
              {t} ✕
            </button>
          ))}
        </div>
      </Field>
    </Section>
  );
}

const KIND_LABEL: Record<string, string> = {
  import: "Importação",
  "edit-text": "Texto alterado",
  "edit-field": "Campo alterado",
  privacy: "Privacidade",
  hide: "Visibilidade",
  reorder: "Ordem",
  delete: "Exclusão",
  restore: "Restauração",
  freeze: "Original preservado",
  mode: "Modo",
};

export function HistoryManager({ doc }: { doc: SocialProofDoc }) {
  const log = doc.authenticity.changeLog;
  return (
    <div className="space-y-1.5">
      {log.length === 0 && <div className="text-[12px] text-dim">Sem registros.</div>}
      {[...log].reverse().map((e) => (
        <div key={e.id} className="rounded-md border border-line bg-panel-2 px-2.5 py-2 text-[11.5px]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-fg/90">{KIND_LABEL[e.kind] ?? e.kind}</span>
            <span className="text-dim">{e.field}</span>
            <span className="ml-auto text-[10.5px] text-dim">{new Date(e.at).toLocaleString("pt-BR")}</span>
          </div>
          {(e.before || e.after) && (
            <div className="mt-1 space-y-0.5 leading-snug">
              {e.before && <div className="text-danger/90 line-through decoration-danger/40">{e.before.slice(0, 220)}</div>}
              {e.after && <div className="text-ok/90">{e.after.slice(0, 220)}</div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function AuthenticityPanel({ doc }: { doc: SocialProofDoc }) {
  const { updateDoc, freezeOriginal, restoreOriginal, setMode, toast } = useApp.getState();
  const media = useApp((s) => s.media);
  const a = doc.authenticity;
  const set = (patch: Partial<Authenticity>) => updateDoc((d) => void Object.assign(d.authenticity, patch), `auth:${Object.keys(patch).join(",")}`);
  const fileRef = useRef<HTMLInputElement>(null);
  const capRef = useRef<HTMLInputElement>(null);
  const upload = useUpload();
  const [pending, setPending] = useState<ReturnType<typeof parseWhatsAppExport> | null>(null);
  const [me, setMe] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editMedia, setEditMedia] = useState<string | null>(null);
  const frozen = !!a.frozenAt;
  const blockers = exportBlockers(doc);
  const snap = parseSnapshot(doc);

  if (doc.mode === "demo") {
    return (
      <Section title="Modo demonstração" icon={<FlaskConical className="h-3.5 w-3.5" />}>
        <div className="rounded-md border border-warn/30 bg-warn/5 px-3 py-2.5 text-[12px] leading-relaxed text-muted">
          Esta prova é uma <b className="text-warn">simulação</b> para prototipagem e testes de layout. Todas as exportações levam o selo “Simulação · Conteúdo demonstrativo”, que não pode ser removido.
          <br />
          Para usar um depoimento real, crie uma nova prova em <b>modo autêntico</b> e importe o original.
        </div>
        <PrivacyEditor doc={doc} />
      </Section>
    );
  }

  return (
    <>
      <Section title="Depoimento autêntico" icon={<ShieldCheck className="h-3.5 w-3.5" />} right={frozen ? <Badge tone="ok"><Lock className="h-3 w-3" /> Preservado</Badge> : <Badge tone="warn">Importando</Badge>}>
        {blockers.length > 0 && (
          <div className="space-y-1 rounded-md border border-warn/30 bg-warn/5 px-3 py-2 text-[11.5px] text-muted">
            <div className="flex items-center gap-1.5 font-semibold text-warn">
              <AlertTriangle className="h-3.5 w-3.5" /> Antes de exportar
            </div>
            {blockers.map((b) => (
              <div key={b}>• {b}</div>
            ))}
          </div>
        )}
        {!frozen && (
          <div className="space-y-2 rounded-md border border-line bg-panel-2/50 p-2.5">
            <div className="text-[12px] font-semibold">1. Importar o original</div>
            {doc.platform === "whatsapp" && (
              <>
                <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} className="w-full">
                  <FileUp className="h-3.5 w-3.5" /> Importar conversa exportada (.txt)
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".txt,text/plain"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    const parsed = parseWhatsAppExport(await f.text());
                    if (!parsed.messages.length) return toast("Não reconheci mensagens neste arquivo. Use “Exportar conversa” do WhatsApp (sem mídia).", "error");
                    setPending(parsed);
                    setMe(parsed.participants[1] ?? parsed.participants[0] ?? "");
                  }}
                />
              </>
            )}
            <Button size="sm" variant="secondary" className="w-full" onClick={() => capRef.current?.click()}>
              <ImagePlus className="h-3.5 w-3.5" /> Anexar captura(s) original(is)
            </Button>
            <input
              ref={capRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              hidden
              onChange={async (e) => {
                if (!e.target.files?.length) return;
                const added = await upload(e.target.files, "screenshot", "Capturas originais");
                e.target.value = "";
                set({ originalCaptureIds: [...a.originalCaptureIds, ...added.map((m) => m.id)], sourceType: a.sourceType });
              }}
            />
            <div className="text-[11px] leading-snug text-dim">Com a captura anexada, transcreva o conteúdo na aba Conteúdo exatamente como no original. Quando terminar, conclua a importação.</div>
          </div>
        )}
        {a.originalCaptureIds.length > 0 && (
          <Field label="Capturas originais (auditoria)">
            <div className="grid grid-cols-3 gap-1.5">
              {a.originalCaptureIds.map((id) =>
                media[id] ? (
                  <button key={id} title="Abrir para recortar/anonimizar uma cópia" onClick={() => setEditMedia(id)} className="overflow-hidden rounded-md border border-line hover:border-accent">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={media[id].dataUrl} alt="" className="aspect-[9/16] w-full object-cover object-top" />
                  </button>
                ) : null
              )}
            </div>
          </Field>
        )}
        <Field label="Origem do depoimento">
          <Input value={a.source} onChange={(e) => set({ source: e.target.value })} placeholder="Ex.: WhatsApp de suporte, 12/03/2026" />
        </Field>
        <Field label="Tipo de origem">
          <Select value={a.sourceType} onChange={(e) => set({ sourceType: e.target.value as Authenticity["sourceType"] })}>
            <option value="screenshot">Captura de tela</option>
            <option value="chat-export">Conversa exportada</option>
            <option value="manual-transcription">Transcrição manual</option>
            <option value="review-platform">Plataforma de avaliações</option>
            <option value="other">Outra</option>
          </Select>
        </Field>
        <div className="space-y-2 rounded-md border border-line bg-panel-2/50 p-2.5">
          <Toggle label="Autorização de uso registrada" checked={a.authorizationGranted} onChange={(v) => set({ authorizationGranted: v, authorizationDate: v && !a.authorizationDate ? new Date().toISOString().slice(0, 10) : a.authorizationDate })} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Autorizado por">
              <Input value={a.authorizedBy} onChange={(e) => set({ authorizedBy: e.target.value })} />
            </Field>
            <Field label="Data">
              <Input type="date" value={a.authorizationDate} onChange={(e) => set({ authorizationDate: e.target.value })} />
            </Field>
          </div>
          <Field label="Como foi registrada">
            <Textarea rows={2} value={a.authorizationNote} onChange={(e) => set({ authorizationNote: e.target.value })} placeholder="Ex.: mensagem de autorização em 14/03, termo assinado…" />
          </Field>
        </div>
        {!frozen ? (
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              const hasContent = doc.messages.length || doc.comments.length || doc.review.text;
              if (!hasContent) return toast("Importe ou transcreva o conteúdo antes de concluir.", "error");
              freezeOriginal();
            }}
          >
            <Lock className="h-3.5 w-3.5" /> Concluir importação e preservar original
          </Button>
        ) : (
          <div className="flex gap-1.5">
            <Button size="sm" variant="secondary" className="flex-1" onClick={() => setHistoryOpen(true)}>
              <History className="h-3.5 w-3.5" /> Histórico ({a.changeLog.length})
            </Button>
            <Button size="sm" variant="ghost" disabled={!snap} onClick={() => restoreOriginal()} title="Restaurar o conteúdo original congelado">
              <RotateCcw className="h-3.5 w-3.5" /> Restaurar original
            </Button>
          </div>
        )}
        <button
          className="text-[11px] text-dim underline-offset-2 hover:text-muted hover:underline"
          onClick={() => {
            if (confirmText("Converter em simulação? A prova passará a levar o selo de conteúdo demonstrativo e não poderá voltar a ser autêntica.")) setMode("demo");
          }}
        >
          Converter em simulação
        </button>
      </Section>
      <PrivacyEditor doc={doc} />

      <Dialog open={!!pending} onClose={() => setPending(null)} title="Importar conversa do WhatsApp">
        {pending && (
          <div className="space-y-3">
            <div className="text-[12.5px] text-muted">
              {pending.messages.length} mensagens encontradas de {pending.participants.length} participante(s). O conteúdo é importado sem alterações.
            </div>
            <Field label="Quem é a sua marca/equipe (mensagens enviadas)?">
              <Select value={me} onChange={(e) => setMe(e.target.value)}>
                {pending.participants.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPending(null)}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const msgs = chatToMessages(pending, me);
                  const other = pending.participants.find((p) => p !== me) ?? "";
                  updateDoc((d) => {
                    d.messages = msgs;
                    if (!d.contact.name) d.contact.name = other;
                    d.authenticity.sourceType = "chat-export";
                    d.authenticity.changeLog.push({ id: crypto.randomUUID(), at: new Date().toISOString(), kind: "import", target: "documento", field: "conversa .txt", before: "", after: `${msgs.length} itens importados` });
                  });
                  setPending(null);
                  toast("Conversa importada. Revise e conclua a importação para preservar o original.", "success");
                }}
              >
                Importar
              </Button>
            </div>
          </div>
        )}
      </Dialog>
      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} title="Histórico de alterações" wide>
        <HistoryManager doc={doc} />
      </Dialog>
      {editMedia && <MediaEditorDialog mediaId={editMedia} onClose={() => setEditMedia(null)} />}
    </>
  );
}

function confirmText(t: string) {
  return typeof window !== "undefined" ? window.confirm(t) : false;
}

export const authenticityDot = (doc: SocialProofDoc) => cn("h-2 w-2 rounded-full", doc.mode === "demo" ? "bg-warn" : "bg-ok");
