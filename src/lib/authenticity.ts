import type { ChangeLogEntry, ContentMode, SocialProofDoc } from "@/types";
import { nowIso, uid } from "./factory";

// Regras do modo "depoimento autêntico":
// 1. O conteúdo original é congelado (snapshot imutável) ao concluir a importação.
// 2. Depois de congelado, não é possível adicionar novas mensagens/comentários de conteúdo,
//    só corrigir apresentação; toda alteração de texto é registrada no histórico.
// 3. Um documento demonstrativo nunca pode ser convertido em autêntico.
// 4. Exportar conteúdo autêntico exige origem e autorização registradas.

export const isFrozen = (doc: SocialProofDoc) => doc.mode === "authentic" && !!doc.authenticity.frozenAt;

/** Pode adicionar conteúdo novo (mensagens/comentários)? */
export function canAddContent(doc: SocialProofDoc): boolean {
  return !isFrozen(doc);
}

export function canChangeMode(from: ContentMode, to: ContentMode): { ok: boolean; reason?: string } {
  if (from === to) return { ok: true };
  if (from === "demo" && to === "authentic")
    return {
      ok: false,
      reason: "Conteúdo demonstrativo não pode ser convertido em depoimento autêntico. Crie um novo projeto em modo autêntico e importe o original.",
    };
  return { ok: true };
}

export function contentSnapshot(doc: SocialProofDoc): string {
  return JSON.stringify({
    contact: { name: doc.contact.name, username: doc.contact.username, avatarMediaId: doc.contact.avatarMediaId },
    messages: doc.messages,
    comments: doc.comments,
    review: doc.review,
  });
}

export function freezeOriginal(doc: SocialProofDoc): SocialProofDoc {
  if (doc.mode !== "authentic" || doc.authenticity.frozenAt) return doc;
  const at = nowIso();
  return {
    ...doc,
    authenticity: {
      ...doc.authenticity,
      originalSnapshot: contentSnapshot(doc),
      frozenAt: at,
      changeLog: [
        ...doc.authenticity.changeLog,
        { id: uid("l_"), at, kind: "freeze", target: "documento", field: "conteúdo", before: "", after: `${doc.messages.length} mensagens, ${doc.comments.length} comentários` },
      ],
    },
  };
}

type Snap = { messages: SocialProofDoc["messages"]; comments: SocialProofDoc["comments"]; review: SocialProofDoc["review"]; contact: Pick<SocialProofDoc["contact"], "name" | "username" | "avatarMediaId"> };

export function parseSnapshot(doc: SocialProofDoc): Snap | null {
  if (!doc.authenticity.originalSnapshot) return null;
  try {
    return JSON.parse(doc.authenticity.originalSnapshot) as Snap;
  } catch {
    return null;
  }
}

const MESSAGE_FIELDS = ["text", "type", "from", "time", "date", "reactions", "mediaId", "hidden", "edited", "forwarded", "replyToId", "linkUrl", "fileName"] as const;

/** Calcula as entradas de histórico entre duas versões de um documento autêntico congelado. */
export function diffForLog(prev: SocialProofDoc, next: SocialProofDoc): ChangeLogEntry[] {
  if (!isFrozen(prev)) return [];
  const at = nowIso();
  const entries: ChangeLogEntry[] = [];
  const push = (kind: ChangeLogEntry["kind"], target: string, field: string, before: unknown, after: unknown) =>
    entries.push({ id: uid("l_"), at, kind, target, field, before: fmt(before), after: fmt(after) });

  const prevMap = new Map(prev.messages.map((m) => [m.id, m]));
  const nextMap = new Map(next.messages.map((m) => [m.id, m]));
  for (const [id, pm] of prevMap) {
    const nm = nextMap.get(id);
    if (!nm) {
      push("delete", id, "mensagem", pm.text || pm.type, "");
      continue;
    }
    for (const f of MESSAGE_FIELDS) {
      const a = pm[f];
      const b = nm[f];
      if (JSON.stringify(a) !== JSON.stringify(b)) {
        push(f === "text" ? "edit-text" : f === "hidden" ? "hide" : "edit-field", id, f, a, b);
      }
    }
  }
  const prevOrder = prev.messages.map((m) => m.id).filter((id) => nextMap.has(id));
  const nextOrder = next.messages.map((m) => m.id).filter((id) => prevMap.has(id));
  if (prevOrder.join() !== nextOrder.join()) push("reorder", "mensagens", "ordem", "", "reordenadas");

  const prevC = new Map(prev.comments.map((c) => [c.id, c]));
  for (const nc of next.comments) {
    const pc = prevC.get(nc.id);
    if (!pc) continue;
    for (const f of ["text", "username", "likes", "timeAgo", "hidden"] as const) {
      if (pc[f] !== nc[f]) push(f === "text" ? "edit-text" : f === "hidden" ? "hide" : "edit-field", nc.id, `comentário.${f}`, pc[f], nc[f]);
    }
    if (JSON.stringify(pc.replies) !== JSON.stringify(nc.replies)) push("edit-field", nc.id, "comentário.respostas", "", "alteradas");
  }
  for (const pc of prev.comments) if (!next.comments.some((c) => c.id === pc.id)) push("delete", pc.id, "comentário", pc.text, "");

  for (const f of ["authorName", "rating", "title", "text", "date", "product"] as const) {
    if (prev.review[f] !== next.review[f]) push(f === "text" || f === "title" ? "edit-text" : "edit-field", "avaliação", f, prev.review[f], next.review[f]);
  }
  for (const f of ["name", "username", "avatarMediaId"] as const) {
    if (prev.contact[f] !== next.contact[f]) push("edit-field", "contato", f, prev.contact[f], next.contact[f]);
  }
  if (JSON.stringify(prev.privacy) !== JSON.stringify(next.privacy)) push("privacy", "documento", "privacidade", "", describePrivacy(next));
  if (prev.mode !== next.mode) push("mode", "documento", "modo", prev.mode, next.mode);
  return entries;
}

function describePrivacy(doc: SocialProofDoc) {
  const p = doc.privacy;
  return [
    p.anonymizeNames && "nomes anonimizados",
    p.blurAvatars && "fotos desfocadas",
    p.maskPhones && "telefones ocultos",
    p.maskEmails && "e-mails ocultos",
    p.redactTerms.length && `${p.redactTerms.length} termos ocultos`,
  ]
    .filter(Boolean)
    .join(", ") || "sem proteção";
}

function fmt(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

/** Restaura o conteúdo original congelado, mantendo apresentação e privacidade. */
export function restoreOriginal(doc: SocialProofDoc): SocialProofDoc {
  const snap = parseSnapshot(doc);
  if (!snap) return doc;
  return {
    ...doc,
    messages: snap.messages,
    comments: snap.comments,
    review: snap.review,
    contact: { ...doc.contact, ...snap.contact },
    authenticity: {
      ...doc.authenticity,
      changeLog: [...doc.authenticity.changeLog, { id: uid("l_"), at: nowIso(), kind: "restore", target: "documento", field: "conteúdo", before: "", after: "original restaurado" }],
    },
  };
}

/** Motivos que bloqueiam a exportação (vazio = pode exportar). */
export function exportBlockers(doc: SocialProofDoc): string[] {
  if (doc.mode !== "authentic") return [];
  const out: string[] = [];
  if (!doc.authenticity.frozenAt) out.push("Conclua a importação para congelar o conteúdo original.");
  if (!doc.authenticity.source.trim()) out.push("Registre a origem do depoimento.");
  if (!doc.authenticity.authorizationGranted) out.push("Registre a autorização de uso do depoimento.");
  return out;
}

/** Mensagens cujo texto difere do original (para destacar no editor). */
export function changedMessageIds(doc: SocialProofDoc): Set<string> {
  const snap = parseSnapshot(doc);
  const set = new Set<string>();
  if (!snap) return set;
  const orig = new Map(snap.messages.map((m) => [m.id, m]));
  for (const m of doc.messages) {
    const o = orig.get(m.id);
    if (o && o.text !== m.text) set.add(m.id);
  }
  return set;
}
