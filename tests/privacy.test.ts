import { describe, expect, it } from "vitest";
import { displayName, displayUsername, initialsOf, maskEmails, maskPhones, redactTerms, sanitizeText } from "@/lib/privacy";
import { privacySchema } from "@/schemas";

describe("privacidade", () => {
  it("mascara telefones BR e PT sem tocar em preços e horários", () => {
    expect(maskPhones("me chama no +55 (11) 91234-5678")).not.toContain("91234");
    expect(maskPhones("liga 912 345 678")).not.toContain("345");
    expect(maskPhones("custa R$ 97,00 às 14:30")).toBe("custa R$ 97,00 às 14:30");
  });
  it("mascara e-mails mantendo o domínio", () => {
    expect(maskEmails("escreve para maria.silva@gmail.com")).toMatch(/m●+@gmail\.com/);
  });
  it("oculta termos sem diferenciar maiúsculas", () => {
    expect(redactTerms("A Joana Pereira comprou", ["pereira"])).not.toMatch(/pereira/i);
  });
  it("anonimiza nomes com iniciais ou alias", () => {
    const p = privacySchema.parse({ anonymizeNames: true });
    expect(displayName("Maria Silva", p)).toBe("M. S.");
    expect(displayName("Maria Silva", { ...p, alias: "Cliente" })).toBe("Cliente");
    expect(displayUsername("maria.silva", p)).toMatch(/^m•+$/);
    expect(displayName("Maria", { ...p, anonymizeNames: false })).toBe("Maria");
  });
  it("preserva emojis e caracteres especiais", () => {
    const p = privacySchema.parse({});
    expect(sanitizeText("Ótimo! 😍🔥 ação, coração — ñ", p)).toBe("Ótimo! 😍🔥 ação, coração — ñ");
    expect(initialsOf("Élodie Ñúñez")).toBe("ÉÑ");
  });
});
