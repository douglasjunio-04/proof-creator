import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createDoc, createMessage, createProject } from "@/lib/factory";
import { parseBackup, parseTemplate } from "@/schemas";
import { builtinTemplates } from "@/features/templates/builtin";

describe("persistência e backup", () => {
  it("salva, recarrega e faz backup/restauração", async () => {
    const p = createProject({ name: "Oferta X" });
    const d = createDoc({ projectId: p.id, platform: "whatsapp", mode: "demo" });
    d.messages.push(createMessage({ text: "Olá 👋 — conversa longa\ncom quebra" }));
    await db.putProject(p);
    await db.putDoc(d);
    const loaded = await db.loadAll();
    expect(loaded.projects.map((x) => x.name)).toContain("Oferta X");
    expect(loaded.docs[0].messages[0].text).toBe("Olá 👋 — conversa longa\ncom quebra");

    const backup = JSON.parse(JSON.stringify(await db.exportBackup()));
    expect(parseBackup(backup).docs).toHaveLength(1);
    const r = await db.restoreBackup(backup, "replace");
    expect(r).toMatchObject({ projects: 1, docs: 1 });
    expect((await db.loadAll()).docs[0].id).toBe(d.id);
  });
  it("rejeita backup inválido", () => {
    expect(() => parseBackup({ app: "outro" })).toThrow();
  });
  it("templates iniciais são válidos e sempre demonstrativos", () => {
    const list = builtinTemplates();
    expect(list).toHaveLength(10);
    for (const t of list) {
      const parsed = parseTemplate(JSON.parse(JSON.stringify(t)));
      expect(parsed.doc.mode).toBe("demo");
    }
    const forged = JSON.parse(JSON.stringify(list[0]));
    forged.doc.mode = "authentic";
    expect(parseTemplate(forged).doc.mode).toBe("demo");
  });
});
