import { describe, expect, it } from "vitest";
import { createDoc, createMessage } from "@/lib/factory";
import { canAddContent, canChangeMode, changedMessageIds, diffForLog, exportBlockers, freezeOriginal, restoreOriginal } from "@/lib/authenticity";

function authenticDoc() {
  const d = createDoc({ projectId: "p", platform: "whatsapp", mode: "authentic" });
  d.messages = [createMessage({ id: "m1", text: "Texto original", from: "them" })];
  return d;
}

describe("modo autêntico", () => {
  it("não permite converter simulação em autêntico", () => {
    expect(canChangeMode("demo", "authentic").ok).toBe(false);
    expect(canChangeMode("authentic", "demo").ok).toBe(true);
  });
  it("bloqueia exportação sem original, origem e autorização", () => {
    const d = authenticDoc();
    expect(exportBlockers(d)).toHaveLength(3);
    const f = freezeOriginal(d);
    f.authenticity.source = "WhatsApp 12/03";
    f.authenticity.authorizationGranted = true;
    expect(exportBlockers(f)).toHaveLength(0);
    expect(exportBlockers(createDoc({ projectId: "p", platform: "whatsapp", mode: "demo" }))).toHaveLength(0);
  });
  it("congela o original, impede conteúdo novo e registra alterações", () => {
    const f = freezeOriginal(authenticDoc());
    expect(canAddContent(f)).toBe(false);
    const next = structuredClone(f);
    next.messages[0].text = "Texto corrigido";
    const log = diffForLog(f, next);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ kind: "edit-text", before: "Texto original", after: "Texto corrigido" });
    expect(changedMessageIds(next).has("m1")).toBe(true);
    const restored = restoreOriginal(next);
    expect(restored.messages[0].text).toBe("Texto original");
    expect(restored.authenticity.changeLog.at(-1)?.kind).toBe("restore");
  });
  it("não registra nada antes de congelar", () => {
    const d = authenticDoc();
    const n = structuredClone(d);
    n.messages[0].text = "x";
    expect(diffForLog(d, n)).toHaveLength(0);
  });
});
