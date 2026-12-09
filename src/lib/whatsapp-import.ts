import type { Message } from "@/types";
import { createMessage } from "./factory";

// Importador de conversas exportadas pelo WhatsApp ("Exportar conversa" → .txt).
// Suporta os formatos Android e iOS mais comuns:
//   Android: 12/03/2026 14:20 - Maria Silva: texto
//            12/03/26, 2:20 PM - Maria Silva: texto
//   iOS:     [12/03/2026, 14:20:11] Maria Silva: texto
//            [12/03/26 14:20:11] Maria Silva: texto

export interface ParsedChat {
  participants: string[];
  messages: Array<{ author: string | null; date: string; time: string; text: string; attachment: string | null }>;
}

const LINE_RE =
  /^‎?\[?(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([APap]\.?\s?[Mm]\.?)?\]?\s*(?:-\s*)?(.*)$/;

const ATTACHMENT_RE = /<(?:anexado|attached|adjunto):\s*([^>]+)>|^(.+\.(?:jpe?g|png|webp|opus|mp4|pdf|docx?))\s*\((?:arquivo anexado|file attached|archivo adjunto)\)/i;

function normalizeYear(y: string): string {
  return y.length === 2 ? `20${y}` : y;
}

export function parseWhatsAppExport(raw: string, opts: { dayFirst?: boolean } = {}): ParsedChat {
  const dayFirst = opts.dayFirst ?? true;
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const out: ParsedChat["messages"] = [];
  const participants = new Set<string>();

  for (const line of lines) {
    const m = LINE_RE.exec(line);
    if (m) {
      const [, a, b, y, hh, mm, ampm, rest] = m;
      const day = dayFirst ? a : b;
      const month = dayFirst ? b : a;
      let hour = parseInt(hh, 10);
      if (ampm) {
        const pm = /p/i.test(ampm);
        if (pm && hour < 12) hour += 12;
        if (!pm && hour === 12) hour = 0;
      }
      const date = `${normalizeYear(y)}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      const time = `${String(hour).padStart(2, "0")}:${mm}`;
      const sep = rest.indexOf(": ");
      let author: string | null = null;
      let text = rest;
      if (sep > 0 && sep < 60) {
        author = rest.slice(0, sep).replace(/^‎/, "").trim();
        text = rest.slice(sep + 2);
        participants.add(author);
      }
      text = text.replace(/\u200e/g, "");
      const att = ATTACHMENT_RE.exec(text);
      out.push({ author, date, time, text: text.replace(/‎/g, ""), attachment: att ? (att[1] ?? att[2]).trim() : null });
    } else if (out.length && line.trim() !== "") {
      // continuação de mensagem com várias linhas
      out[out.length - 1].text += "\n" + line;
    }
  }
  return { participants: [...participants], messages: out };
}

/** Converte o resultado em mensagens do editor. `me` = participante que representa a marca/equipe. */
export function chatToMessages(chat: ParsedChat, me: string): Message[] {
  const result: Message[] = [];
  let lastDate = "";
  for (const p of chat.messages) {
    if (p.date !== lastDate) {
      result.push(createMessage({ type: "date", date: p.date, text: "", time: p.time }));
      lastDate = p.date;
    }
    if (!p.author) {
      result.push(createMessage({ type: "system", text: p.text, date: p.date, time: p.time }));
      continue;
    }
    const from = p.author === me ? "me" : "them";
    const edited = /<(?:Mensagem editada|This message was edited|Se editó este mensaje)>/i.test(p.text);
    const text = p.text.replace(/\s*<(?:Mensagem editada|This message was edited|Se editó este mensaje)>/i, "");
    if (p.attachment) {
      const ext = p.attachment.split(".").pop()?.toLowerCase() ?? "";
      const type = ["jpg", "jpeg", "png", "webp"].includes(ext)
        ? "image"
        : ext === "opus"
          ? "audio"
          : ext === "mp4"
            ? "video"
            : "document";
      result.push(
        createMessage({ type, from, date: p.date, time: p.time, text: "", fileName: p.attachment, duration: type === "audio" ? 15 : 0, edited })
      );
      continue;
    }
    const isOmitted = /^<(?:Mídia oculta|Media omitted|Multimedia omitido)>$/i.test(text.trim());
    result.push(
      createMessage({
        type: isOmitted ? "image" : /^https?:\/\/\S+$/.test(text.trim()) ? "link" : "text",
        from,
        date: p.date,
        time: p.time,
        text: isOmitted ? "" : text,
        linkUrl: /^https?:\/\/\S+$/.test(text.trim()) ? text.trim() : "",
        edited,
      })
    );
  }
  return result;
}
