import type { Platform, SocialProofDoc, Template } from "@/types";
import { SCHEMA_VERSION } from "@/types";
import { createComment, createDoc, createMessage, createReply, todayStr } from "@/lib/factory";

// Templates iniciais. Contêm apenas conteúdo demonstrativo identificado
// ("Exemplo") ou campos vazios. Todo documento criado a partir de um template
// nasce em modo demonstração.

const T0 = "2026-01-01T00:00:00.000Z";

function body(doc: SocialProofDoc): Template["doc"] {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, projectId, createdAt, updatedAt, authenticity, ...rest } = doc;
  return rest;
}

function make(id: string, name: string, description: string, platform: Platform, build: (d: SocialProofDoc) => void): Template {
  const d = createDoc({ projectId: "", platform, mode: "demo", name });
  build(d);
  return { schemaVersion: SCHEMA_VERSION, id, name, description, builtIn: true, favorite: false, platform, doc: body(d), createdAt: T0, updatedAt: T0 };
}

const m = createMessage;

export function builtinTemplates(): Template[] {
  const today = todayStr();
  return [
    make("tpl_wa_light", "WhatsApp claro", "Conversa curta com tema claro", "whatsapp", (d) => {
      d.contact = { ...d.contact, name: "Contato Exemplo", status: "online" };
      d.messages = [
        m({ type: "date", date: today }),
        m({ from: "them", text: "Mensagem de exemplo do cliente.", time: "14:20", date: today }),
        m({ from: "me", text: "Resposta de exemplo da equipe.", time: "14:25", date: today }),
        m({ from: "them", text: "Outra mensagem de exemplo 🙂", time: "14:28", date: today }),
      ];
    }),
    make("tpl_wa_dark", "WhatsApp escuro", "Conversa curta com tema escuro", "whatsapp", (d) => {
      d.theme = "dark";
      d.device.appearance = "dark";
      d.conversation.wallpaperColor = "#0b141a";
      d.contact = { ...d.contact, name: "Contato Exemplo", status: "online" };
      d.messages = [
        m({ type: "date", date: today }),
        m({ from: "them", text: "Mensagem de exemplo no tema escuro.", time: "21:02", date: today }),
        m({ from: "me", text: "Resposta de exemplo.", time: "21:05", date: today }),
      ];
    }),
    make("tpl_ig_light", "Instagram Direct claro", "Direct com tema claro", "instagram-dm", (d) => {
      d.contact = { ...d.contact, name: "Perfil Exemplo", username: "perfil.exemplo", status: "Ativo(a) agora" };
      d.messages = [
        m({ type: "date", date: today, time: "10:12" }),
        m({ from: "them", text: "Mensagem de exemplo enviada pelo perfil.", time: "10:12" }),
        m({ from: "me", text: "Resposta de exemplo.", time: "10:15" }),
      ];
    }),
    make("tpl_ig_dark", "Instagram Direct escuro", "Direct com tema escuro", "instagram-dm", (d) => {
      d.theme = "dark";
      d.device.appearance = "dark";
      d.contact = { ...d.contact, name: "Perfil Exemplo", username: "perfil.exemplo", status: "Ativo(a) agora" };
      d.messages = [
        m({ type: "date", date: today, time: "22:40" }),
        m({ type: "story-reply", from: "them", text: "Resposta de exemplo a um story.", time: "22:40" }),
        m({ from: "me", text: "Resposta de exemplo.", time: "22:41" }),
      ];
    }),
    make("tpl_ig_comments", "Comentários do Instagram", "Lista de comentários com respostas", "instagram-comments", (d) => {
      d.conversation.commentsLayout = "sheet";
      d.conversation.postCaption = "Legenda de exemplo da publicação";
      d.contact = { ...d.contact, name: "Marca Exemplo", username: "marca.exemplo" };
      d.comments = [
        createComment({ username: "usuario.exemplo1", text: "Comentário de exemplo.", timeAgo: "2 h", likes: 12, replies: [createReply({ username: "marca.exemplo", text: "Resposta de exemplo da marca.", timeAgo: "1 h", likes: 2 })] }),
        createComment({ username: "usuario.exemplo2", text: "Outro comentário de exemplo 👏", timeAgo: "5 h", likes: 4 }),
      ];
    }),
    make("tpl_single", "Depoimento individual", "Uma única mensagem destacada", "whatsapp", (d) => {
      d.conversation.showComposer = false;
      d.export.scope = "conversation";
      d.contact = { ...d.contact, name: "Contato Exemplo", status: "online" };
      d.messages = [m({ from: "them", text: "Texto do depoimento (preencha com o conteúdo autorizado).", time: "09:30" })];
    }),
    make("tpl_review_long", "Depoimento longo", "Avaliação em formato longo", "review", (d) => {
      d.review = { ...d.review, layout: "long", authorName: "Nome Exemplo", rating: 5, title: "Título de exemplo", text: "Parágrafo de exemplo do depoimento.\n\nSegundo parágrafo de exemplo.", product: "Produto Exemplo", verifiedPurchase: false };
    }),
    make("tpl_wa_image", "Conversa com imagem", "Mensagem com espaço para imagem", "whatsapp", (d) => {
      d.contact = { ...d.contact, name: "Contato Exemplo", status: "online" };
      d.messages = [
        m({ type: "date", date: today }),
        m({ type: "image", from: "them", text: "Legenda de exemplo", time: "16:02" }),
        m({ from: "me", text: "Resposta de exemplo.", time: "16:04" }),
      ];
    }),
    make("tpl_wa_audio", "Conversa com áudio", "Mensagem de voz", "whatsapp", (d) => {
      d.contact = { ...d.contact, name: "Contato Exemplo", status: "online" };
      d.messages = [
        m({ type: "date", date: today }),
        m({ type: "audio", from: "them", duration: 42, time: "11:18" }),
        m({ from: "me", text: "Resposta de exemplo.", time: "11:20" }),
      ];
    }),
    make("tpl_review_card", "Card de avaliação", "Card com estrelas", "review", (d) => {
      d.review = { ...d.review, layout: "card", authorName: "Nome Exemplo", rating: 5, title: "", text: "Texto de exemplo da avaliação.", product: "Produto Exemplo" };
    }),
  ];
}
