import { z } from "zod";
import { SCHEMA_VERSION } from "@/types";
import type { Backup, SocialProofDoc, Template } from "@/types";

// Schemas versionados. Campos com default permitem carregar dados de versões
// anteriores sem quebrar. Ao mudar o modelo, incremente SCHEMA_VERSION e
// adicione a migração em migrateDoc.

const str = (d = "") => z.string().default(d);
const bool = (d = false) => z.boolean().default(d);
const num = (d = 0) => z.number().default(d);

export const localeSchema = z.enum(["pt-BR", "pt-PT", "en", "es"]);
export const platformSchema = z.enum(["whatsapp", "instagram-dm", "instagram-comments", "review"]);
export const themeSchema = z.enum(["light", "dark"]);

export const deviceSchema = z.object({
  model: z.enum(["iphone-16-pro-max", "iphone-16-pro", "iphone-16"]).default("iphone-16-pro-max"),
  appearance: themeSchema.default("light"),
  time: str("9:41"),
  hour12: bool(false),
  battery: num(84),
  showBatteryPercent: bool(false),
  charging: bool(false),
  lowPower: bool(false),
  cellularBars: num(4),
  wifiBars: num(3),
  connection: z.enum(["wifi", "4G", "LTE", "5G"]).default("wifi"),
  airplaneMode: bool(false),
  showLocation: bool(false),
  showFocus: bool(false),
  dynamicIsland: bool(true),
  homeIndicator: bool(true),
  safeArea: bool(true),
  statusBarColor: str(""),
  iconColor: str(""),
  showFrame: bool(true),
  frameColor: str("#2b2b2e"),
});

export const contactSchema = z.object({
  name: str(""),
  username: str(""),
  avatarMediaId: z.string().nullable().default(null),
  initials: str(""),
  status: str(""),
  verified: bool(false),
  showName: bool(true),
});

export const privacySchema = z.object({
  anonymizeNames: bool(false),
  alias: str(""),
  blurAvatars: bool(false),
  maskPhones: bool(true),
  maskEmails: bool(true),
  redactTerms: z.array(z.string()).default([]),
});

export const messageSchema = z.object({
  id: z.string(),
  type: z
    .enum(["text", "image", "audio", "video", "document", "link", "date", "system", "story-reply", "post-share", "reel-share"])
    .default("text"),
  from: z.enum(["me", "them"]).default("them"),
  text: str(""),
  time: str("10:00"),
  date: str(""),
  status: z.enum(["pending", "sent", "delivered", "read"]).default("read"),
  reactions: z.array(z.string()).default([]),
  mediaId: z.string().nullable().default(null),
  duration: num(0),
  fileName: str(""),
  fileSize: str(""),
  pages: num(0),
  linkUrl: str(""),
  linkTitle: str(""),
  linkDescription: str(""),
  replyToId: z.string().nullable().default(null),
  forwarded: bool(false),
  edited: bool(false),
  hidden: bool(false),
  shareAuthor: str(""),
});

const replySchema = z.object({
  id: z.string(),
  username: str(""),
  avatarMediaId: z.string().nullable().default(null),
  text: str(""),
  timeAgo: str(""),
  likes: num(0),
  verified: bool(false),
  likedByAuthor: bool(false),
});

export const commentSchema = replySchema.extend({
  highlighted: bool(false),
  replies: z.array(replySchema).default([]),
  hidden: bool(false),
});

export const reviewSchema = z.object({
  authorName: str(""),
  avatarMediaId: z.string().nullable().default(null),
  rating: num(5),
  title: str(""),
  text: str(""),
  date: str(""),
  product: str(""),
  verifiedPurchase: bool(false),
  location: str(""),
  photoMediaId: z.string().nullable().default(null),
  layout: z.enum(["card", "long", "quote"]).default("card"),
  accentColor: str("#f5a524"),
});

export const conversationSchema = z.object({
  wallpaper: z.enum(["default", "solid", "image", "none"]).default("default"),
  wallpaperColor: str("#efeae2"),
  wallpaperMediaId: z.string().nullable().default(null),
  showHeader: bool(true),
  showComposer: bool(true),
  showCallIcons: bool(true),
  showVideoIcon: bool(true),
  showDateSeparators: bool(true),
  showSeenIndicator: bool(true),
  igBubbleColor: z.enum(["gradient", "blue", "purple", "gray"]).default("gradient"),
  commentsLayout: z.enum(["sheet", "single", "list", "cards"]).default("sheet"),
  postCaption: str(""),
  fontScale: num(1),
  bubbleSpacing: num(8),
  unreadCount: num(0),
  anchor: z.enum(["top", "bottom"]).default("top"),
});

export const exportSettingsSchema = z.object({
  format: z.enum(["png", "jpeg", "webp"]).default("png"),
  quality: num(0.95),
  scope: z.enum(["screen", "conversation", "selected", "comments"]).default("screen"),
  sizing: z.enum(["device", "w1080", "w1440", "custom", "scale"]).default("device"),
  customWidth: num(1200),
  scale: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(3),
  withFrame: bool(false),
  background: z.enum(["transparent", "solid"]).default("solid"),
  backgroundColor: str("#ffffff"),
  cornerRadius: num(0),
  padding: num(0),
  crop: z
    .object({ top: num(0), right: num(0), bottom: num(0), left: num(0) })
    .default({ top: 0, right: 0, bottom: 0, left: 0 }),
});

export const changeLogSchema = z.object({
  id: z.string(),
  at: z.string(),
  kind: z.enum(["import", "edit-text", "edit-field", "privacy", "hide", "reorder", "delete", "restore", "freeze", "mode"]),
  target: str(""),
  field: str(""),
  before: str(""),
  after: str(""),
});

export const authenticitySchema = z.object({
  source: str(""),
  sourceType: z
    .enum(["screenshot", "chat-export", "manual-transcription", "review-platform", "other"])
    .default("screenshot"),
  authorizationGranted: bool(false),
  authorizationNote: str(""),
  authorizedBy: str(""),
  authorizationDate: str(""),
  originalCaptureIds: z.array(z.string()).default([]),
  originalSnapshot: z.string().nullable().default(null),
  frozenAt: z.string().nullable().default(null),
  changeLog: z.array(changeLogSchema).default([]),
});

const docBody = {
  name: str("Sem título"),
  platform: platformSchema,
  mode: z.enum(["authentic", "demo"]).default("demo"),
  locale: localeSchema.default("pt-BR"),
  theme: themeSchema.default("light"),
  device: deviceSchema.default(deviceSchema.parse({})),
  contact: contactSchema.default(contactSchema.parse({})),
  conversation: conversationSchema.default(conversationSchema.parse({})),
  messages: z.array(messageSchema).default([]),
  comments: z.array(commentSchema).default([]),
  review: reviewSchema.default(reviewSchema.parse({})),
  privacy: privacySchema.default(privacySchema.parse({})),
  export: exportSettingsSchema.default(exportSettingsSchema.parse({})),
  tags: z.array(z.string()).default([]),
};

export const docSchema = z.object({
  schemaVersion: num(SCHEMA_VERSION),
  id: z.string(),
  projectId: z.string(),
  ...docBody,
  authenticity: authenticitySchema.default(authenticitySchema.parse({})),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const templateSchema = z.object({
  schemaVersion: num(SCHEMA_VERSION),
  id: z.string(),
  name: z.string(),
  description: str(""),
  builtIn: bool(false),
  favorite: bool(false),
  platform: platformSchema,
  doc: z.object({ schemaVersion: num(SCHEMA_VERSION), ...docBody }),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const exportRecordSchema = z.object({
  id: z.string(),
  docId: z.string(),
  docName: str(""),
  at: z.string(),
  format: z.enum(["png", "jpeg", "webp"]),
  width: num(0),
  height: num(0),
  mode: z.enum(["authentic", "demo"]),
  scope: z.enum(["screen", "conversation", "selected", "comments"]),
});

export const projectSchema = z.object({
  schemaVersion: num(SCHEMA_VERSION),
  id: z.string(),
  name: z.string(),
  brand: str(""),
  product: str(""),
  country: str("BR"),
  locale: localeSchema.default("pt-BR"),
  brandColor: str("#7c5cff"),
  logoMediaId: z.string().nullable().default(null),
  favoriteTemplateIds: z.array(z.string()).default([]),
  defaults: z
    .object({ device: z.record(z.string(), z.unknown()).default({}), export: z.record(z.string(), z.unknown()).default({}) })
    .default({ device: {}, export: {} }),
  exportHistory: z.array(exportRecordSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const mediaSchema = z.object({
  schemaVersion: num(SCHEMA_VERSION),
  id: z.string(),
  name: str("imagem"),
  folder: str("Geral"),
  kind: z.enum(["photo", "screenshot", "product", "document", "avatar"]).default("photo"),
  mime: z.string(),
  dataUrl: z.string().startsWith("data:"),
  width: num(0),
  height: num(0),
  size: num(0),
  tags: z.array(z.string()).default([]),
  createdAt: z.string(),
});

export const backupSchema = z.object({
  app: z.literal("social-proof-studio"),
  schemaVersion: z.number(),
  exportedAt: z.string(),
  projects: z.array(projectSchema).default([]),
  docs: z.array(docSchema).default([]),
  media: z.array(mediaSchema).default([]),
  templates: z.array(templateSchema).default([]),
});

/** Migração de documentos entre versões de schema. */
export function migrateDoc(raw: unknown): SocialProofDoc {
  const doc = docSchema.parse(raw) as SocialProofDoc;
  // v1 é a versão inicial; futuras migrações entram aqui.
  doc.schemaVersion = SCHEMA_VERSION;
  return enforceModeRules(doc);
}

/**
 * Regras invioláveis de autenticidade: um documento só é "authentic" se tiver
 * origem registrada E conteúdo original congelado. Caso contrário vira "demo".
 */
export function enforceModeRules(doc: SocialProofDoc): SocialProofDoc {
  if (doc.mode === "authentic" && !doc.authenticity.originalSnapshot && doc.authenticity.frozenAt) {
    return { ...doc, mode: "demo" };
  }
  return doc;
}

export function parseBackup(raw: unknown): Backup {
  const b = backupSchema.parse(raw) as unknown as Backup;
  b.docs = b.docs.map((d) => migrateDoc(d));
  return b;
}

export function parseTemplate(raw: unknown): Template {
  const t = templateSchema.parse(raw) as unknown as Template;
  // Templates nunca carregam modo autêntico: conteúdo de template é sempre demonstrativo.
  t.doc.mode = "demo";
  return t;
}
