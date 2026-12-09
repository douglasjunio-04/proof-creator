import { describe, expect, it } from "vitest";
import { chatToMessages, parseWhatsAppExport } from "@/lib/whatsapp-import";

const android = `12/03/2026 14:20 - As mensagens e as chamadas são protegidas com a criptografia de ponta a ponta.
12/03/2026 14:20 - Maria Silva: Oi! Recebi o produto 😍
12/03/2026 14:21 - Maria Silva: Chegou super rápido
e veio muito bem embalado
12/03/2026 14:25 - Loja: Que bom, Maria! Obrigado 🙏
13/03/2026 09:02 - Maria Silva: <Mídia oculta>
13/03/2026 09:03 - Maria Silva: Já estou usando <Mensagem editada>`;

const ios = `[12/03/26, 2:20:11 PM] Maria Silva: Bom dia
[12/03/26, 2:21:00 PM] Loja: Olá!
[12/03/26, 2:22:00 PM] Maria Silva: ‎foto.jpg (arquivo anexado)`;

describe("importação de conversa do WhatsApp", () => {
  it("lê formato Android, multilinha e sistema", () => {
    const r = parseWhatsAppExport(android);
    expect(r.participants).toEqual(["Maria Silva", "Loja"]);
    expect(r.messages).toHaveLength(6);
    expect(r.messages[2].text).toBe("Chegou super rápido\ne veio muito bem embalado");
    const msgs = chatToMessages(r, "Loja");
    const types = msgs.map((m) => m.type);
    expect(types.filter((t) => t === "date")).toHaveLength(2);
    expect(types).toContain("system");
    expect(msgs.find((m) => m.text.startsWith("Que bom"))?.from).toBe("me");
    expect(msgs.find((m) => m.text === "Já estou usando")?.edited).toBe(true);
    expect(msgs.some((m) => m.type === "image")).toBe(true);
  });
  it("lê formato iOS com AM/PM e anexos", () => {
    const r = parseWhatsAppExport(ios);
    expect(r.messages[0].time).toBe("14:20");
    expect(r.messages[0].date).toBe("2026-03-12");
    expect(r.messages[2].attachment).toBe("foto.jpg");
    const msgs = chatToMessages(r, "Loja");
    expect(msgs.at(-1)?.type).toBe("image");
  });
});
