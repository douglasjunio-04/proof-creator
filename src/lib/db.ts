import { createStore, del, entries, get, set, setMany, clear, type UseStore } from "idb-keyval";
import type { Backup, MediaItem, Project, SocialProofDoc, Template } from "@/types";
import { SCHEMA_VERSION } from "@/types";
import { migrateDoc, parseBackup, projectSchema, mediaSchema, templateSchema } from "@/schemas";

// Persistência local em IndexedDB. Cada coleção usa um banco próprio
// (limitação do idb-keyval: um object store por banco).

let stores: Record<"projects" | "docs" | "media" | "templates" | "meta", UseStore> | null = null;

function s() {
  if (!stores) {
    stores = {
      projects: createStore("sps-projects", "items"),
      docs: createStore("sps-docs", "items"),
      media: createStore("sps-media", "items"),
      templates: createStore("sps-templates", "items"),
      meta: createStore("sps-meta", "items"),
    };
  }
  return stores;
}

async function all<T>(store: UseStore, parse: (v: unknown) => T): Promise<T[]> {
  const rows = await entries(store);
  const out: T[] = [];
  for (const [, v] of rows) {
    try {
      out.push(parse(v));
    } catch (err) {
      console.warn("[db] registro inválido ignorado", err);
    }
  }
  return out;
}

export const db = {
  async loadAll() {
    const [projects, docs, media, templates] = await Promise.all([
      all(s().projects, (v) => projectSchema.parse(v) as unknown as Project),
      all(s().docs, migrateDoc),
      all(s().media, (v) => mediaSchema.parse(v) as MediaItem),
      all(s().templates, (v) => templateSchema.parse(v) as unknown as Template),
    ]);
    return { projects, docs, media, templates };
  },
  putProject: (p: Project) => set(p.id, p, s().projects),
  deleteProject: (id: string) => del(id, s().projects),
  putDoc: (d: SocialProofDoc) => set(d.id, d, s().docs),
  deleteDoc: (id: string) => del(id, s().docs),
  putMedia: (m: MediaItem) => set(m.id, m, s().media),
  deleteMedia: (id: string) => del(id, s().media),
  putTemplate: (t: Template) => set(t.id, t, s().templates),
  deleteTemplate: (id: string) => del(id, s().templates),
  getMeta: <T,>(key: string) => get<T>(key, s().meta),
  setMeta: (key: string, v: unknown) => set(key, v, s().meta),

  async exportBackup(): Promise<Backup> {
    const data = await this.loadAll();
    return {
      app: "social-proof-studio",
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      projects: data.projects,
      docs: data.docs,
      media: data.media,
      templates: data.templates.filter((t) => !t.builtIn),
    };
  },

  /** Restaura um backup. mode "merge" mantém dados atuais; "replace" apaga antes. */
  async restoreBackup(raw: unknown, mode: "merge" | "replace" = "merge") {
    const b = parseBackup(raw);
    if (mode === "replace") {
      await Promise.all([clear(s().projects), clear(s().docs), clear(s().media), clear(s().templates)]);
    }
    await setMany(b.projects.map((p) => [p.id, p]), s().projects);
    await setMany(b.docs.map((d) => [d.id, d]), s().docs);
    await setMany(b.media.map((m) => [m.id, m]), s().media);
    await setMany(b.templates.map((t) => [t.id, t]), s().templates);
    return { projects: b.projects.length, docs: b.docs.length, media: b.media.length, templates: b.templates.length };
  },
};
