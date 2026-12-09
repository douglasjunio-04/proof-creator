import type { PrivacySettings } from "@/types";

// Proteção de dados pessoais aplicada NA RENDERIZAÇÃO: os dados originais do
// documento nunca são alterados por estas funções.

const MASK = "●●●●";

// Telefones: +55 (11) 91234-5678, 11 91234 5678, +351 912 345 678, (11)91234-5678, 912345678...
const PHONE_RE = /\+?\(?\d[\d\s().-]{6,}\d/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export function maskPhones(text: string): string {
  return text.replace(PHONE_RE, (match) => {
    const digits = match.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) return match; // evita mascarar valores curtos (preços, horários)
    const lastTwo = digits.slice(-2);
    return `${MASK}-${MASK.slice(0, 2)}${lastTwo}`;
  });
}

export function maskEmails(text: string): string {
  return text.replace(EMAIL_RE, (email) => {
    const [user, domain] = email.split("@");
    return `${user.charAt(0)}${"●".repeat(Math.max(3, user.length - 1))}@${domain}`;
  });
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function redactTerms(text: string, terms: string[]): string {
  let out = text;
  for (const raw of terms) {
    const term = raw.trim();
    if (!term) continue;
    out = out.replace(new RegExp(escapeRe(term), "gi"), (m) => "●".repeat(Math.min(8, Math.max(3, m.length))));
  }
  return out;
}

export function sanitizeText(text: string, p: PrivacySettings): string {
  let out = text;
  if (p.maskEmails) out = maskEmails(out);
  if (p.maskPhones) out = maskPhones(out);
  if (p.redactTerms.length) out = redactTerms(out, p.redactTerms);
  return out;
}

export function initialsOf(name: string): string {
  const parts = name
    .replace(/[@_.]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  const first = Array.from(parts[0])[0] ?? "";
  const last = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] ?? "" : "";
  return (first + last).toUpperCase();
}

/** Nome exibido: original, alias ou iniciais com pontos ("M. S."). */
export function displayName(name: string, p: PrivacySettings): string {
  if (!p.anonymizeNames) return name;
  if (p.alias.trim()) return p.alias.trim();
  const ini = initialsOf(name);
  return ini === "?" ? "Cliente" : Array.from(ini).join(". ") + ".";
}

/** Nome de utilizador anonimizado: mantém 1º caractere ("m•••••"). */
export function displayUsername(username: string, p: PrivacySettings): string {
  if (!p.anonymizeNames || !username) return username;
  const chars = Array.from(username.replace(/^@/, ""));
  return (chars[0] ?? "u") + "•".repeat(Math.max(4, Math.min(8, chars.length - 1)));
}
