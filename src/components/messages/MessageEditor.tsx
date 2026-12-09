"use client";

import { useMemo, useState } from "react";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Plus,
  Trash2,
  Copy,
  EyeOff,
  Eye,
  CalendarDays,
  Image as ImageIcon,
  Mic,
  Video,
  FileText,
  Link2,
  MessageSquareText,
  ArrowLeftRight,
  Info,
  Reply,
  Clapperboard,
  BookImage,
  CircleDot,
} from "lucide-react";
import type { Message, MessageType, SocialProofDoc } from "@/types";
import { useApp } from "@/stores/app-store";
import { canAddContent, changedMessageIds } from "@/lib/authenticity";
import { Button, Field, Input, Select, Textarea, Toggle, Segmented, cn } from "@/components/ui";
import { MediaField } from "@/features/media/MediaPicker";

const TYPE_META: Record<MessageType, { label: string; icon: React.ReactNode; platforms: ("whatsapp" | "instagram-dm")[] }> = {
  text: { label: "Texto", icon: <MessageSquareText className="h-3.5 w-3.5" />, platforms: ["whatsapp", "instagram-dm"] },
  image: { label: "Imagem", icon: <ImageIcon className="h-3.5 w-3.5" />, platforms: ["whatsapp", "instagram-dm"] },
  audio: { label: "Áudio", icon: <Mic className="h-3.5 w-3.5" />, platforms: ["whatsapp", "instagram-dm"] },
  video: { label: "Vídeo", icon: <Video className="h-3.5 w-3.5" />, platforms: ["whatsapp", "instagram-dm"] },
  document: { label: "Documento", icon: <FileText className="h-3.5 w-3.5" />, platforms: ["whatsapp"] },
  link: { label: "Link", icon: <Link2 className="h-3.5 w-3.5" />, platforms: ["whatsapp", "instagram-dm"] },
  "story-reply": { label: "Resposta a story", icon: <CircleDot className="h-3.5 w-3.5" />, platforms: ["instagram-dm"] },
  "post-share": { label: "Publicação", icon: <BookImage className="h-3.5 w-3.5" />, platforms: ["instagram-dm"] },
  "reel-share": { label: "Reel", icon: <Clapperboard className="h-3.5 w-3.5" />, platforms: ["instagram-dm"] },
  date: { label: "Separador de data", icon: <CalendarDays className="h-3.5 w-3.5" />, platforms: ["whatsapp", "instagram-dm"] },
  system: { label: "Aviso do sistema", icon: <Info className="h-3.5 w-3.5" />, platforms: ["whatsapp", "instagram-dm"] },
};

const QUICK_EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "🙏", "🔥", "👏", "😍", "🥰"];

function summary(m: Message): string {
  if (m.type === "date") return m.text || m.date || "Data";
  if (m.text) return m.text.replace(/\n/g, " ");
  if (m.type === "document") return m.fileName || "Documento";
  if (m.type === "link") return m.linkUrl || "Link";
  return TYPE_META[m.type].label;
}

function Row({ m, selected, changed, onClick }: { m: Message; selected: boolean; changed: boolean; onClick: (e: React.MouseEvent) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: m.id });
  const special = m.type === "date" || m.type === "system";
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group flex items-center gap-1.5 rounded-md border px-1.5 py-1.5 text-[12px] transition-colors",
        selected ? "border-accent/60 bg-accent/10" : "border-line bg-panel-2 hover:border-line-2",
        isDragging && "z-10 shadow-lg",
        m.hidden && "opacity-50"
      )}
      onClick={onClick}
    >
      <button type="button" {...attributes} {...listeners} className="cursor-grab touch-none text-dim hover:text-muted active:cursor-grabbing" aria-label="Arrastar para reordenar">
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <span className={cn("shrink-0", special ? "text-dim" : m.from === "me" ? "text-ok" : "text-[#5aa9ff]")}>{TYPE_META[m.type].icon}</span>
      {!special && <span className={cn("w-9 shrink-0 text-[10.5px] font-semibold uppercase", m.from === "me" ? "text-ok" : "text-[#5aa9ff]")}>{m.from === "me" ? "Eu" : "Ele(a)"}</span>}
      <span className={cn("flex-1 truncate", special ? "text-center text-dim" : "text-fg/90")}>{summary(m)}</span>
      {changed && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn" title="Texto diferente do original" />}
      {!special && <span className="shrink-0 text-[11px] tabular-nums text-dim">{m.time}</span>}
    </div>
  );
}

export function MessageEditor({ doc }: { doc: SocialProofDoc }) {
  const selected = useApp((s) => s.selectedMessageIds);
  const { addMessage, moveMessage, selectMessage, deleteMessages, duplicateMessages, updateDoc } = useApp.getState();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const allowAdd = canAddContent(doc);
  const changed = useMemo(() => changedMessageIds(doc), [doc]);
  const platform = doc.platform === "instagram-dm" ? "instagram-dm" : "whatsapp";
  const [addType, setAddType] = useState<MessageType>("text");
  const last = selected[selected.length - 1];

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = doc.messages.findIndex((m) => m.id === e.active.id);
    const to = doc.messages.findIndex((m) => m.id === e.over!.id);
    moveMessage(from, to);
  };

  const single = selected.length === 1 ? doc.messages.find((m) => m.id === selected[0]) : undefined;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="secondary" disabled={!allowAdd} onClick={() => addMessage({ from: "them", type: "text" }, last)}>
          <Plus className="h-3.5 w-3.5" /> Recebida
        </Button>
        <Button size="sm" variant="secondary" disabled={!allowAdd} onClick={() => addMessage({ from: "me", type: "text" }, last)}>
          <Plus className="h-3.5 w-3.5" /> Enviada
        </Button>
        <Button size="sm" variant="ghost" onClick={() => addMessage({ type: "date", date: new Date().toISOString().slice(0, 10) }, last)}>
          <CalendarDays className="h-3.5 w-3.5" /> Data
        </Button>
        <div className="flex flex-1 gap-1">
          <Select value={addType} onChange={(e) => setAddType(e.target.value as MessageType)} className="h-7 text-[12px]" aria-label="Tipo de mensagem a adicionar">
            {(Object.keys(TYPE_META) as MessageType[])
              .filter((t) => TYPE_META[t].platforms.includes(platform))
              .map((t) => (
                <option key={t} value={t}>
                  {TYPE_META[t].label}
                </option>
              ))}
          </Select>
          <Button size="sm" variant="secondary" disabled={!allowAdd && addType !== "date"} onClick={() => addMessage({ type: addType, duration: addType === "audio" || addType === "video" ? 18 : 0, text: addType === "system" ? "" : undefined }, last)} title="Adicionar tipo escolhido">
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {!allowAdd && (
        <div className="rounded-md border border-ok/25 bg-ok/5 px-2.5 py-2 text-[11.5px] leading-snug text-muted">
          Depoimento autêntico: o conteúdo original está preservado. Você pode corrigir a apresentação, ocultar trechos e proteger dados; cada alteração fica no histórico.
        </div>
      )}

      {selected.length > 1 && (
        <div className="flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent/5 px-2 py-1.5 text-[12px]">
          <span className="flex-1 text-muted">{selected.length} selecionadas</span>
          <Button size="sm" variant="ghost" disabled={!allowAdd} onClick={() => duplicateMessages(selected)} title="Duplicar (Ctrl/⌘+D)">
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" title="Inverter remetente" onClick={() => updateDoc((d) => d.messages.forEach((m) => selected.includes(m.id) && (m.from = m.from === "me" ? "them" : "me")))}>
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" title="Ocultar/mostrar" onClick={() => updateDoc((d) => d.messages.forEach((m) => selected.includes(m.id) && (m.hidden = !m.hidden)))}>
            <EyeOff className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="danger" title="Excluir (Delete)" onClick={() => deleteMessages(selected)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {doc.messages.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-[12px] leading-relaxed text-muted">
          Nenhuma mensagem ainda.
          <br />
          {allowAdd ? "Adicione mensagens com os botões acima ou importe uma conversa na aba Autenticidade." : ""}
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={doc.messages.map((m) => m.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-1">
              {doc.messages.map((m) => (
                <Row key={m.id} m={m} selected={selected.includes(m.id)} changed={changed.has(m.id)} onClick={(e) => selectMessage(m.id, e.shiftKey ? "range" : e.metaKey || e.ctrlKey ? "toggle" : "single")} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
      <div className="text-[11px] leading-snug text-dim">Arraste para reordenar · Shift/Ctrl+clique para selecionar várias · Ctrl/⌘+Enter adiciona · Alt+↑/↓ move</div>

      {single && <MessageDetail key={single.id} doc={doc} m={single} allowAdd={allowAdd} />}
    </div>
  );
}

function MessageDetail({ doc, m, allowAdd }: { doc: SocialProofDoc; m: Message; allowAdd: boolean }) {
  const { updateMessage, deleteMessages, duplicateMessages } = useApp.getState();
  const set = (patch: Partial<Message>) => updateMessage(m.id, patch);
  const platform = doc.platform === "instagram-dm" ? "instagram-dm" : "whatsapp";
  const others = doc.messages.filter((x) => x.id !== m.id && x.type !== "date" && x.type !== "system");
  const special = m.type === "date" || m.type === "system";

  return (
    <div className="anim-in space-y-3 rounded-lg border border-line bg-panel-2/60 p-3">
      <div className="flex items-center gap-2">
        <div className="flex-1 text-[12px] font-semibold">Editar mensagem</div>
        <Button size="icon" variant="ghost" title={m.hidden ? "Mostrar" : "Ocultar"} onClick={() => set({ hidden: !m.hidden })}>
          {m.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        </Button>
        <Button size="icon" variant="ghost" title="Duplicar" disabled={!allowAdd} onClick={() => duplicateMessages([m.id])}>
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button size="icon" variant="danger" title="Excluir" onClick={() => deleteMessages([m.id])}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      <Field label="Tipo">
        <Select value={m.type} disabled={!allowAdd && !special} onChange={(e) => set({ type: e.target.value as MessageType })}>
          {(Object.keys(TYPE_META) as MessageType[])
            .filter((t) => TYPE_META[t].platforms.includes(platform))
            .map((t) => (
              <option key={t} value={t}>
                {TYPE_META[t].label}
              </option>
            ))}
        </Select>
      </Field>

      {m.type === "date" ? (
        <>
          <Field label="Data">
            <Input type="date" value={m.date} onChange={(e) => set({ date: e.target.value })} />
          </Field>
          <Field label="Texto personalizado" hint="Vazio = automático (Hoje, Ontem, dia da semana ou data, conforme o idioma).">
            <Input value={m.text} placeholder="Automático" onChange={(e) => set({ text: e.target.value })} />
          </Field>
          {platform === "instagram-dm" && (
            <Field label="Horário">
              <Input type="time" value={m.time} onChange={(e) => set({ time: e.target.value })} />
            </Field>
          )}
        </>
      ) : (
        <>
          {m.type !== "system" && (
            <Field label="Remetente">
              <Segmented
                value={m.from}
                onChange={(v) => set({ from: v })}
                options={[
                  { value: "them", label: "Recebida" },
                  { value: "me", label: "Enviada" },
                ]}
              />
            </Field>
          )}
          {["text", "image", "video", "link", "document", "system", "story-reply", "post-share", "reel-share"].includes(m.type) && (
            <Field label={m.type === "text" ? "Conteúdo" : m.type === "system" ? "Texto do aviso (vazio = aviso de criptografia)" : "Texto / legenda"}>
              <Textarea value={m.text} rows={m.type === "text" ? 4 : 2} onChange={(e) => set({ text: e.target.value })} placeholder="Escreva a mensagem. Emojis e quebras de linha são preservados." />
              <div className="flex flex-wrap gap-0.5 pt-1">
                {QUICK_EMOJIS.map((e) => (
                  <button key={e} type="button" className="rounded px-1 text-[15px] hover:bg-line" onClick={() => set({ text: m.text + e })} title={`Inserir ${e}`}>
                    {e}
                  </button>
                ))}
              </div>
            </Field>
          )}
          {["image", "video", "story-reply", "post-share", "reel-share", "link"].includes(m.type) && (
            <Field label={m.type === "link" ? "Imagem da prévia (opcional)" : "Mídia"}>
              <MediaField value={m.mediaId} onChange={(id) => set({ mediaId: id })} />
            </Field>
          )}
          {(m.type === "audio" || m.type === "video") && (
            <Field label="Duração (segundos)">
              <Input type="number" min={1} max={3600} value={m.duration} onChange={(e) => set({ duration: Math.max(0, parseInt(e.target.value || "0", 10)) })} />
            </Field>
          )}
          {m.type === "document" && (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Nome do arquivo" className="col-span-2">
                <Input value={m.fileName} onChange={(e) => set({ fileName: e.target.value })} placeholder="arquivo.pdf" />
              </Field>
              <Field label="Páginas">
                <Input type="number" min={0} value={m.pages} onChange={(e) => set({ pages: parseInt(e.target.value || "0", 10) })} />
              </Field>
              <Field label="Tamanho">
                <Input value={m.fileSize} onChange={(e) => set({ fileSize: e.target.value })} placeholder="2,4 MB" />
              </Field>
            </div>
          )}
          {m.type === "link" && (
            <>
              <Field label="URL">
                <Input value={m.linkUrl} onChange={(e) => set({ linkUrl: e.target.value })} placeholder="https://" />
              </Field>
              <Field label="Título da prévia">
                <Input value={m.linkTitle} onChange={(e) => set({ linkTitle: e.target.value })} />
              </Field>
              <Field label="Descrição da prévia">
                <Input value={m.linkDescription} onChange={(e) => set({ linkDescription: e.target.value })} />
              </Field>
            </>
          )}
          {(m.type === "post-share" || m.type === "reel-share") && (
            <Field label="Autor da publicação">
              <Input value={m.shareAuthor} onChange={(e) => set({ shareAuthor: e.target.value })} placeholder="nome.de.utilizador" />
            </Field>
          )}
          {m.type !== "system" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Horário">
                  <Input type="time" value={m.time} onChange={(e) => set({ time: e.target.value })} />
                </Field>
                <Field label="Data">
                  <Input type="date" value={m.date} onChange={(e) => set({ date: e.target.value })} />
                </Field>
              </div>
              {m.from === "me" && platform === "whatsapp" && (
                <Field label="Estado de entrega">
                  <Segmented
                    size="sm"
                    value={m.status}
                    onChange={(v) => set({ status: v })}
                    options={[
                      { value: "pending", label: "Pendente" },
                      { value: "sent", label: "Enviada" },
                      { value: "delivered", label: "Entregue" },
                      { value: "read", label: "Lida" },
                    ]}
                  />
                </Field>
              )}
              <Field label="Reações">
                <div className="flex flex-wrap items-center gap-1">
                  {m.reactions.map((r, i) => (
                    <button key={i} type="button" className="rounded-full border border-line bg-panel px-1.5 text-[14px] hover:border-danger" title="Remover reação" onClick={() => set({ reactions: m.reactions.filter((_, j) => j !== i) })}>
                      {r}
                    </button>
                  ))}
                  <Select value="" onChange={(e) => e.target.value && set({ reactions: [...m.reactions, e.target.value] })} className="h-7 w-24 text-[12px]" aria-label="Adicionar reação">
                    <option value="">+ Reação</option>
                    {QUICK_EMOJIS.map((e) => (
                      <option key={e} value={e}>
                        {e}
                      </option>
                    ))}
                  </Select>
                </div>
              </Field>
              <Field label={<span className="inline-flex items-center gap-1"><Reply className="h-3 w-3" /> Em resposta a</span>}>
                <Select value={m.replyToId ?? ""} onChange={(e) => set({ replyToId: e.target.value || null })}>
                  <option value="">Nenhuma</option>
                  {others.map((o) => (
                    <option key={o.id} value={o.id}>
                      {(o.from === "me" ? "Eu: " : "Ele(a): ") + summary(o).slice(0, 50)}
                    </option>
                  ))}
                </Select>
              </Field>
              {platform === "whatsapp" && (
                <div className="grid grid-cols-2 gap-x-4">
                  <Toggle label="Encaminhada" checked={m.forwarded} onChange={(v) => set({ forwarded: v })} />
                  <Toggle label="Editada" checked={m.edited} onChange={(v) => set({ edited: v })} />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
