import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it } from "vitest";
import { useApp } from "@/stores/app-store";

const s = () => useApp.getState();

describe("fluxo do editor", () => {
  beforeAll(async () => {
    await s().init();
  });
  it("cria projeto padrão e prova a partir de template", () => {
    expect(Object.keys(s().projects).length).toBeGreaterThan(0);
    const id = s().createDoc("whatsapp", "demo", "tpl_wa_light")!;
    expect(s().docs[id].messages.length).toBe(4);
    expect(s().docs[id].mode).toBe("demo");
  });
  it("adiciona, duplica, reordena, desfaz e refaz", () => {
    const id = s().activeDocId!;
    const n = s().docs[id].messages.length;
    const mid = s().addMessage({ text: "nova" })!;
    expect(s().docs[id].messages).toHaveLength(n + 1);
    s().duplicateMessages([mid]);
    expect(s().docs[id].messages).toHaveLength(n + 2);
    s().moveMessage(0, 1);
    s().undo();
    s().undo();
    expect(s().docs[id].messages).toHaveLength(n + 1);
    s().redo();
    expect(s().docs[id].messages).toHaveLength(n + 2);
    s().deleteMessages([mid]);
    expect(s().docs[id].messages.find((m) => m.id === mid)).toBeUndefined();
  });
  it("modo autêntico: template não injeta conteúdo, congelado bloqueia conteúdo novo e registra edição", () => {
    const id = s().createDoc("whatsapp", "authentic", "tpl_wa_light")!;
    expect(s().docs[id].messages).toHaveLength(0);
    const mid = s().addMessage({ text: "Transcrição fiel", from: "them" })!;
    s().freezeOriginal();
    expect(s().addMessage({ text: "inventada" })).toBeNull();
    s().updateMessage(mid, { text: "Transcrição fiel." });
    const log = s().docs[id].authenticity.changeLog;
    expect(log.at(-1)).toMatchObject({ kind: "edit-text", before: "Transcrição fiel", after: "Transcrição fiel." });
    s().undo();
    expect(s().docs[id].messages[0].text).toBe("Transcrição fiel");
    expect(s().docs[id].authenticity.changeLog.length).toBeGreaterThan(log.length - 1);
    expect(s().setMode("demo")).toBe(true);
    expect(s().setMode("authentic")).toBe(false);
  });
  it("salvar como template remove conteúdo do depoimento autêntico", () => {
    const id = s().createDoc("instagram-dm", "authentic")!;
    s().addMessage({ text: "real", from: "them" });
    const tplId = s().saveAsTemplate("Meu layout")!;
    const t = s().templates[tplId];
    expect(t.doc.mode).toBe("demo");
    expect(t.doc.messages.every((m) => m.text === "")).toBe(true);
    expect(id).toBeTruthy();
  });
});
