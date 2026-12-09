"use client";

import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, Trash2, Eye, EyeOff, CornerDownRight, Star } from "lucide-react";
import type { Comment, CommentReply, SocialProofDoc } from "@/types";
import { useApp } from "@/stores/app-store";
import { canAddContent } from "@/lib/authenticity";
import { createReply } from "@/lib/factory";
import { Button, Field, Input, Textarea, Toggle, cn } from "@/components/ui";
import { MediaField } from "@/features/media/MediaPicker";

function Row({ c, selected, onClick }: { c: Comment; selected: boolean; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: c.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} onClick={onClick} className={cn("flex items-center gap-1.5 rounded-md border px-1.5 py-1.5 text-[12px]", selected ? "border-accent/60 bg-accent/10" : "border-line bg-panel-2 hover:border-line-2", c.hidden && "opacity-50")}>
      <button type="button" {...attributes} {...listeners} className="cursor-grab touch-none text-dim" aria-label="Arrastar">
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <span className="font-semibold text-fg/90">{c.username || "utilizador"}</span>
      <span className="flex-1 truncate text-muted">{c.text}</span>
      {c.highlighted && <Star className="h-3 w-3 text-warn" />}
      {c.replies.length > 0 && <span className="text-[11px] text-dim">↳{c.replies.length}</span>}
    </div>
  );
}

function ReplyFields({ r, onChange, onRemove, allowAdd }: { r: CommentReply; onChange: (p: Partial<CommentReply>) => void; onRemove: () => void; allowAdd: boolean }) {
  return (
    <div className="space-y-2 rounded-md border border-line bg-panel p-2">
      <div className="flex items-center gap-2">
        <CornerDownRight className="h-3.5 w-3.5 text-dim" />
        <Input value={r.username} onChange={(e) => onChange({ username: e.target.value })} placeholder="utilizador" className="h-7" />
        <Button size="icon" variant="danger" onClick={onRemove} title="Remover resposta">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      <Textarea value={r.text} rows={2} onChange={(e) => onChange({ text: e.target.value })} disabled={!allowAdd && false} />
      <div className="grid grid-cols-2 gap-2">
        <Input value={r.timeAgo} onChange={(e) => onChange({ timeAgo: e.target.value })} placeholder="1 h" className="h-7" />
        <Input type="number" min={0} value={r.likes} onChange={(e) => onChange({ likes: parseInt(e.target.value || "0", 10) })} className="h-7" title="Curtidas" />
      </div>
      <MediaField value={r.avatarMediaId} onChange={(id) => onChange({ avatarMediaId: id })} round label="Foto de perfil" kind="avatar" />
    </div>
  );
}

export function CommentsEditor({ doc }: { doc: SocialProofDoc }) {
  const selectedId = useApp((s) => s.selectedCommentId);
  const { addComment, updateComment, deleteComment, moveComment, selectComment } = useApp.getState();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const allowAdd = canAddContent(doc);
  const c = doc.comments.find((x) => x.id === selectedId);
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    moveComment(
      doc.comments.findIndex((x) => x.id === e.active.id),
      doc.comments.findIndex((x) => x.id === e.over!.id)
    );
  };
  return (
    <div className="space-y-3">
      <Button size="sm" variant="secondary" disabled={!allowAdd} onClick={() => addComment()}>
        <Plus className="h-3.5 w-3.5" /> Adicionar comentário
      </Button>
      {doc.comments.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-[12px] text-muted">Nenhum comentário ainda.</div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={doc.comments.map((x) => x.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-1">
              {doc.comments.map((x) => (
                <Row key={x.id} c={x} selected={x.id === selectedId} onClick={() => selectComment(x.id)} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
      {c && (
        <div key={c.id} className="anim-in space-y-3 rounded-lg border border-line bg-panel-2/60 p-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 text-[12px] font-semibold">Editar comentário</div>
            <Button size="icon" variant="ghost" onClick={() => updateComment(c.id, { hidden: !c.hidden })} title={c.hidden ? "Mostrar" : "Ocultar"}>
              {c.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </Button>
            <Button size="icon" variant="danger" onClick={() => deleteComment(c.id)} title="Excluir">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
          <Field label="Foto de perfil">
            <MediaField value={c.avatarMediaId} onChange={(id) => updateComment(c.id, { avatarMediaId: id })} round kind="avatar" />
          </Field>
          <Field label="Nome de utilizador">
            <Input value={c.username} onChange={(e) => updateComment(c.id, { username: e.target.value })} />
          </Field>
          <Field label="Comentário">
            <Textarea value={c.text} rows={3} onChange={(e) => updateComment(c.id, { text: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Tempo de publicação">
              <Input value={c.timeAgo} onChange={(e) => updateComment(c.id, { timeAgo: e.target.value })} placeholder="2 h, 3 sem…" />
            </Field>
            <Field label="Curtidas" hint={doc.mode === "authentic" ? "Use a quantidade real." : undefined}>
              <Input type="number" min={0} value={c.likes} onChange={(e) => updateComment(c.id, { likes: parseInt(e.target.value || "0", 10) })} />
            </Field>
          </div>
          <Toggle label="Selo de verificado" checked={c.verified} onChange={(v) => updateComment(c.id, { verified: v })} />
          <Toggle label="Curtido pelo autor" checked={c.likedByAuthor} onChange={(v) => updateComment(c.id, { likedByAuthor: v })} />
          <Toggle label="Comentário destacado" checked={c.highlighted} onChange={(v) => updateComment(c.id, { highlighted: v })} />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-muted">Respostas</span>
              <Button size="sm" variant="ghost" disabled={!allowAdd} onClick={() => updateComment(c.id, { replies: [...c.replies, createReply({ username: doc.contact.username, text: doc.mode === "demo" ? "Resposta de exemplo" : "" })] })}>
                <Plus className="h-3.5 w-3.5" /> Resposta
              </Button>
            </div>
            {c.replies.map((r) => (
              <ReplyFields
                key={r.id}
                r={r}
                allowAdd={allowAdd}
                onChange={(p) => updateComment(c.id, { replies: c.replies.map((x) => (x.id === r.id ? { ...x, ...p } : x)) })}
                onRemove={() => updateComment(c.id, { replies: c.replies.filter((x) => x.id !== r.id) })}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
