import { SCHEMA_VERSION } from "@/types";
import type {
  Comment,
  CommentReply,
  ContentMode,
  Locale,
  Message,
  Platform,
  Project,
  SocialProofDoc,
} from "@/types";
import {
  authenticitySchema,
  contactSchema,
  conversationSchema,
  deviceSchema,
  exportSettingsSchema,
  privacySchema,
  reviewSchema,
} from "@/schemas";

export const uid = (prefix = "") =>
  prefix +
  (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
    : Math.random().toString(36).slice(2, 18));

export const nowIso = () => new Date().toISOString();
export const todayStr = () => new Date().toISOString().slice(0, 10);

export function createMessage(partial: Partial<Message> = {}): Message {
  return {
    id: uid("m_"),
    type: "text",
    from: "them",
    text: "",
    time: "10:00",
    date: todayStr(),
    status: "read",
    reactions: [],
    mediaId: null,
    duration: 0,
    fileName: "",
    fileSize: "",
    pages: 0,
    linkUrl: "",
    linkTitle: "",
    linkDescription: "",
    replyToId: null,
    forwarded: false,
    edited: false,
    hidden: false,
    shareAuthor: "",
    ...partial,
  };
}

export function createReply(partial: Partial<CommentReply> = {}): CommentReply {
  return {
    id: uid("r_"),
    username: "",
    avatarMediaId: null,
    text: "",
    timeAgo: "1 h",
    likes: 0,
    verified: false,
    likedByAuthor: false,
    ...partial,
  };
}

export function createComment(partial: Partial<Comment> = {}): Comment {
  return {
    ...createReply(),
    id: uid("c_"),
    highlighted: false,
    replies: [],
    hidden: false,
    ...partial,
  };
}

export function createDoc(opts: {
  projectId: string;
  platform: Platform;
  mode: ContentMode;
  locale?: Locale;
  name?: string;
}): SocialProofDoc {
  const t = nowIso();
  const platformDefaults: Record<Platform, string> = {
    whatsapp: "Conversa WhatsApp",
    "instagram-dm": "Instagram Direct",
    "instagram-comments": "Comentários do Instagram",
    review: "Avaliação",
  };
  const doc: SocialProofDoc = {
    schemaVersion: SCHEMA_VERSION,
    id: uid("d_"),
    projectId: opts.projectId,
    name: opts.name ?? platformDefaults[opts.platform],
    platform: opts.platform,
    mode: opts.mode,
    locale: opts.locale ?? "pt-BR",
    theme: "light",
    device: deviceSchema.parse({}),
    contact: contactSchema.parse({}),
    conversation: conversationSchema.parse({}),
    messages: [],
    comments: [],
    review: reviewSchema.parse({ date: todayStr() }),
    privacy: privacySchema.parse({}),
    authenticity: authenticitySchema.parse({}),
    export: exportSettingsSchema.parse({}),
    tags: [],
    createdAt: t,
    updatedAt: t,
  };
  return doc;
}

export function createProject(partial: Partial<Project> = {}): Project {
  const t = nowIso();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid("p_"),
    name: "Novo projeto",
    brand: "",
    product: "",
    country: "BR",
    locale: "pt-BR",
    brandColor: "#7c5cff",
    logoMediaId: null,
    favoriteTemplateIds: [],
    defaults: { device: {}, export: {} },
    exportHistory: [],
    createdAt: t,
    updatedAt: t,
    ...partial,
  };
}

export const deepClone = <T,>(v: T): T => (typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

/** Duplica um documento com novos ids (mensagens/comentários incluídos). */
export function duplicateDoc(doc: SocialProofDoc, projectId = doc.projectId): SocialProofDoc {
  const copy = deepClone(doc);
  const t = nowIso();
  const idMap = new Map<string, string>();
  copy.messages = copy.messages.map((m) => {
    const id = uid("m_");
    idMap.set(m.id, id);
    return { ...m, id };
  });
  copy.messages = copy.messages.map((m) => ({ ...m, replyToId: m.replyToId ? idMap.get(m.replyToId) ?? null : null }));
  copy.comments = copy.comments.map((c) => ({ ...c, id: uid("c_"), replies: c.replies.map((r) => ({ ...r, id: uid("r_") })) }));
  return { ...copy, id: uid("d_"), projectId, name: `${doc.name} (cópia)`, createdAt: t, updatedAt: t };
}
