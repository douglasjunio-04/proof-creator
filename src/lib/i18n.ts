import type { Locale } from "@/types";

// Textos da interface REPRESENTADA (WhatsApp/Instagram/iOS), por idioma.
// A interface administrativa do editor é em português brasileiro.

export interface RenderStrings {
  today: string;
  yesterday: string;
  online: string;
  typing: string;
  message: string; // placeholder WhatsApp
  igMessage: string; // placeholder Instagram
  forwarded: string;
  edited: string;
  seen: string;
  seenAt: (t: string) => string;
  repliedToStory: string;
  repliedToYou: string;
  you: string;
  sharedPost: string;
  sharedReel: string;
  comments: string;
  reply: string;
  viewReplies: (n: number) => string;
  likes: (n: number) => string;
  addComment: string;
  verifiedPurchase: string;
  demoLabel: string;
  activeNow: string;
  page: (n: number) => string;
  encryption: string;
  photo: string;
  video: string;
  audio: string;
  document: string;
  likedByAuthor: string;
}

const pt = (europe: boolean): RenderStrings => ({
  today: "Hoje",
  yesterday: "Ontem",
  online: "online",
  typing: europe ? "a escrever..." : "digitando...",
  message: "Mensagem",
  igMessage: "Mensagem...",
  forwarded: "Encaminhada",
  edited: "Editada",
  seen: "Visto",
  seenAt: (t) => `Visto às ${t}`,
  repliedToStory: europe ? "Respondeu ao seu story" : "Respondeu ao seu story",
  repliedToYou: europe ? "Respondeu-lhe" : "Respondeu a você",
  you: europe ? "Você" : "Você",
  sharedPost: "Publicação",
  sharedReel: "Reel",
  comments: "Comentários",
  reply: "Responder",
  viewReplies: (n) => `Ver mais ${n} ${n === 1 ? "resposta" : "respostas"}`,
  likes: (n) => `${n.toLocaleString(europe ? "pt-PT" : "pt-BR")} ${n === 1 ? "curtida" : europe ? "gostos" : "curtidas"}`,
  addComment: "Adicione um comentário...",
  verifiedPurchase: "Compra verificada",
  demoLabel: "SIMULAÇÃO · CONTEÚDO DEMONSTRATIVO",
  activeNow: "Ativo(a) agora",
  page: (n) => `${n} ${n === 1 ? "página" : "páginas"}`,
  encryption: "As mensagens e as chamadas são protegidas com a criptografia de ponta a ponta.",
  photo: "Foto",
  video: "Vídeo",
  audio: "Áudio",
  document: "Documento",
  likedByAuthor: "Curtido pelo autor",
});

const STRINGS: Record<Locale, RenderStrings> = {
  "pt-BR": pt(false),
  "pt-PT": pt(true),
  en: {
    today: "Today",
    yesterday: "Yesterday",
    online: "online",
    typing: "typing...",
    message: "Message",
    igMessage: "Message...",
    forwarded: "Forwarded",
    edited: "Edited",
    seen: "Seen",
    seenAt: (t) => `Seen ${t}`,
    repliedToStory: "Replied to your story",
    repliedToYou: "Replied to you",
    you: "You",
    sharedPost: "Post",
    sharedReel: "Reel",
    comments: "Comments",
    reply: "Reply",
    viewReplies: (n) => `View ${n} more ${n === 1 ? "reply" : "replies"}`,
    likes: (n) => `${n.toLocaleString("en")} ${n === 1 ? "like" : "likes"}`,
    addComment: "Add a comment...",
    verifiedPurchase: "Verified purchase",
    demoLabel: "SIMULATION · DEMO CONTENT",
    activeNow: "Active now",
    page: (n) => `${n} ${n === 1 ? "page" : "pages"}`,
    encryption: "Messages and calls are end-to-end encrypted.",
    photo: "Photo",
    video: "Video",
    audio: "Audio",
    document: "Document",
    likedByAuthor: "Liked by author",
  },
  es: {
    today: "Hoy",
    yesterday: "Ayer",
    online: "en línea",
    typing: "escribiendo...",
    message: "Mensaje",
    igMessage: "Mensaje...",
    forwarded: "Reenviado",
    edited: "Editado",
    seen: "Visto",
    seenAt: (t) => `Visto a las ${t}`,
    repliedToStory: "Respondió a tu historia",
    repliedToYou: "Te respondió",
    you: "Tú",
    sharedPost: "Publicación",
    sharedReel: "Reel",
    comments: "Comentarios",
    reply: "Responder",
    viewReplies: (n) => `Ver ${n} ${n === 1 ? "respuesta" : "respuestas"} más`,
    likes: (n) => `${n.toLocaleString("es")} Me gusta`,
    addComment: "Añade un comentario...",
    verifiedPurchase: "Compra verificada",
    demoLabel: "SIMULACIÓN · CONTENIDO DEMOSTRATIVO",
    activeNow: "Activo(a) ahora",
    page: (n) => `${n} ${n === 1 ? "página" : "páginas"}`,
    encryption: "Los mensajes y las llamadas están cifrados de extremo a extremo.",
    photo: "Foto",
    video: "Video",
    audio: "Audio",
    document: "Documento",
    likedByAuthor: "Le gustó al autor",
  },
};

export const getStrings = (locale: Locale): RenderStrings => STRINGS[locale] ?? STRINGS["pt-BR"];

export const LOCALE_LABELS: Record<Locale, string> = {
  "pt-BR": "Português (Brasil)",
  "pt-PT": "Português (Portugal)",
  en: "English",
  es: "Español",
};

/** Formata "HH:mm" conforme 12/24h e idioma. */
export function formatTime(time: string, hour12: boolean, locale: Locale): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!m) return time;
  const h = Math.min(23, parseInt(m[1], 10));
  const min = m[2];
  if (!hour12) return `${String(h).padStart(locale === "en" ? 1 : 2, "0")}:${min}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const suffix = locale === "en" ? (h < 12 ? " AM" : " PM") : h < 12 ? " a.m." : " p.m.";
  return `${h12}:${min}${suffix}`;
}

/** Hora da barra de status do iOS: sem AM/PM e sem zero à esquerda. */
export function formatStatusBarTime(time: string, hour12: boolean): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!m) return time;
  let h = Math.min(23, parseInt(m[1], 10));
  if (hour12) h = h % 12 === 0 ? 12 : h % 12;
  return `${h}:${m[2]}`;
}

/** Rótulo do separador de data ("Hoje", "Ontem", dia da semana ou data). */
export function formatDateSeparator(date: string, locale: Locale, reference = new Date()): string {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  const s = getStrings(locale);
  const ref = new Date(reference);
  ref.setHours(12, 0, 0, 0);
  const diffDays = Math.round((ref.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return s.today;
  if (diffDays === 1) return s.yesterday;
  if (diffDays > 1 && diffDays < 7) {
    const wd = d.toLocaleDateString(locale, { weekday: "long" });
    return wd.charAt(0).toUpperCase() + wd.slice(1);
  }
  return d.toLocaleDateString(locale, { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
