// Modelo de dados do Social Proof Studio.
// Toda estrutura persistida passa pelos schemas Zod em src/schemas (versionados).

export const SCHEMA_VERSION = 1;

export type Locale = "pt-BR" | "pt-PT" | "en" | "es";
export type Platform = "whatsapp" | "instagram-dm" | "instagram-comments" | "review";
export type Theme = "light" | "dark";
/** authentic = depoimento real importado; demo = simulação identificada. */
export type ContentMode = "authentic" | "demo";

export type DeviceModel = "iphone-16-pro-max" | "iphone-16-pro" | "iphone-16";
export type ConnectionType = "wifi" | "4G" | "LTE" | "5G";

export interface DeviceSettings {
  model: DeviceModel;
  appearance: Theme;
  time: string; // "HH:mm" (24h, armazenado); a exibição respeita hour12
  hour12: boolean;
  battery: number; // 0-100
  showBatteryPercent: boolean;
  charging: boolean;
  lowPower: boolean;
  cellularBars: number; // 0-4
  wifiBars: number; // 0-3
  connection: ConnectionType;
  airplaneMode: boolean;
  showLocation: boolean;
  showFocus: boolean;
  dynamicIsland: boolean;
  homeIndicator: boolean;
  safeArea: boolean;
  statusBarColor: string; // "" = automático
  iconColor: string; // "" = automático
  showFrame: boolean;
  frameColor: string;
}

export interface Contact {
  name: string;
  username: string;
  avatarMediaId: string | null;
  initials: string;
  status: string;
  verified: boolean;
  showName: boolean;
}

export interface PrivacySettings {
  anonymizeNames: boolean;
  alias: string; // nome exibido quando anonimizado ("" = iniciais)
  blurAvatars: boolean;
  maskPhones: boolean;
  maskEmails: boolean;
  redactTerms: string[]; // termos substituídos por ●●●
}

export type MessageType =
  | "text"
  | "image"
  | "audio"
  | "video"
  | "document"
  | "link"
  | "date"
  | "system"
  | "story-reply"
  | "post-share"
  | "reel-share";

export type DeliveryStatus = "pending" | "sent" | "delivered" | "read";

export interface Message {
  id: string;
  type: MessageType;
  from: "me" | "them";
  text: string;
  time: string; // "HH:mm"
  date: string; // "YYYY-MM-DD" (para separadores de data)
  status: DeliveryStatus;
  reactions: string[];
  mediaId: string | null;
  /** duração (áudio/vídeo) em segundos */
  duration: number;
  /** documento */
  fileName: string;
  fileSize: string;
  pages: number;
  /** link */
  linkUrl: string;
  linkTitle: string;
  linkDescription: string;
  /** resposta a outra mensagem */
  replyToId: string | null;
  forwarded: boolean;
  edited: boolean;
  hidden: boolean;
  /** autor exibido em post/reel compartilhado */
  shareAuthor: string;
}

export interface CommentReply {
  id: string;
  username: string;
  avatarMediaId: string | null;
  text: string;
  timeAgo: string;
  likes: number;
  verified: boolean;
  likedByAuthor: boolean;
}

export interface Comment extends CommentReply {
  highlighted: boolean;
  replies: CommentReply[];
  hidden: boolean;
}

export type CommentsLayout = "sheet" | "single" | "list" | "cards";

export interface Review {
  authorName: string;
  avatarMediaId: string | null;
  rating: number; // 0-5
  title: string;
  text: string;
  date: string; // YYYY-MM-DD
  product: string;
  verifiedPurchase: boolean;
  location: string;
  photoMediaId: string | null;
  layout: "card" | "long" | "quote";
  accentColor: string;
}

export interface ConversationSettings {
  wallpaper: "default" | "solid" | "image" | "none";
  wallpaperColor: string;
  wallpaperMediaId: string | null;
  showHeader: boolean;
  showComposer: boolean;
  showCallIcons: boolean;
  showVideoIcon: boolean;
  showDateSeparators: boolean;
  showSeenIndicator: boolean;
  /** Instagram: cor do balão enviado */
  igBubbleColor: "gradient" | "blue" | "purple" | "gray";
  /** Comentários: layout */
  commentsLayout: CommentsLayout;
  /** Comentários: legenda/post de contexto */
  postCaption: string;
  fontScale: number; // 0.85 - 1.3
  bubbleSpacing: number; // px entre grupos
  unreadCount: number;
  /** quando as mensagens excedem a tela: mostrar início ou fim */
  anchor: "top" | "bottom";
}

export type ExportFormat = "png" | "jpeg" | "webp";
export type ExportScope = "screen" | "conversation" | "selected" | "comments";
export type ExportSizing = "device" | "w1080" | "w1440" | "custom" | "scale";

export interface ExportSettings {
  format: ExportFormat;
  quality: number; // 0.5-1 (jpg/webp)
  scope: ExportScope;
  sizing: ExportSizing;
  customWidth: number;
  scale: 1 | 2 | 3;
  withFrame: boolean;
  background: "transparent" | "solid";
  backgroundColor: string;
  cornerRadius: number; // px na imagem final
  padding: number; // px lógicos ao redor
  crop: { top: number; right: number; bottom: number; left: number }; // % por lado
}

export type ChangeKind =
  | "import"
  | "edit-text"
  | "edit-field"
  | "privacy"
  | "hide"
  | "reorder"
  | "delete"
  | "restore"
  | "freeze"
  | "mode";

export interface ChangeLogEntry {
  id: string;
  at: string; // ISO
  kind: ChangeKind;
  target: string; // id da mensagem/comentário ou "documento"
  field: string;
  before: string;
  after: string;
}

export interface Authenticity {
  source: string; // ex.: "WhatsApp da cliente, 12/03/2026"
  sourceType: "screenshot" | "chat-export" | "manual-transcription" | "review-platform" | "other";
  authorizationGranted: boolean;
  authorizationNote: string; // como/onde a autorização foi registrada
  authorizedBy: string;
  authorizationDate: string;
  originalCaptureIds: string[]; // mídias da captura original
  /** JSON imutável do conteúdo original, gravado ao concluir a importação */
  originalSnapshot: string | null;
  frozenAt: string | null;
  changeLog: ChangeLogEntry[];
}

export interface SocialProofDoc {
  schemaVersion: number;
  id: string;
  projectId: string;
  name: string;
  platform: Platform;
  mode: ContentMode;
  locale: Locale;
  theme: Theme;
  device: DeviceSettings;
  contact: Contact;
  conversation: ConversationSettings;
  messages: Message[];
  comments: Comment[];
  review: Review;
  privacy: PrivacySettings;
  authenticity: Authenticity;
  export: ExportSettings;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ExportRecord {
  id: string;
  docId: string;
  docName: string;
  at: string;
  format: ExportFormat;
  width: number;
  height: number;
  mode: ContentMode;
  scope: ExportScope;
}

export interface Project {
  schemaVersion: number;
  id: string;
  name: string;
  brand: string;
  product: string;
  country: string;
  locale: Locale;
  brandColor: string;
  logoMediaId: string | null;
  favoriteTemplateIds: string[];
  defaults: { device: Partial<DeviceSettings>; export: Partial<ExportSettings> };
  exportHistory: ExportRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface MediaItem {
  schemaVersion: number;
  id: string;
  name: string;
  folder: string;
  kind: "photo" | "screenshot" | "product" | "document" | "avatar";
  mime: string;
  dataUrl: string;
  width: number;
  height: number;
  size: number;
  tags: string[];
  createdAt: string;
}

export interface Template {
  schemaVersion: number;
  id: string;
  name: string;
  description: string;
  builtIn: boolean;
  favorite: boolean;
  platform: Platform;
  /** snapshot do documento sem identificadores de projeto */
  doc: Omit<SocialProofDoc, "id" | "projectId" | "createdAt" | "updatedAt" | "authenticity">;
  createdAt: string;
  updatedAt: string;
}

export interface Backup {
  app: "social-proof-studio";
  schemaVersion: number;
  exportedAt: string;
  projects: Project[];
  docs: SocialProofDoc[];
  media: MediaItem[];
  templates: Template[];
}
