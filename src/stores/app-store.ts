"use client";

import { create } from "zustand";
import type {
  ChangeLogEntry,
  Comment,
  ContentMode,
  ExportRecord,
  MediaItem,
  Message,
  Platform,
  Project,
  SocialProofDoc,
  Template,
} from "@/types";
import { SCHEMA_VERSION } from "@/types";
import { db } from "@/lib/db";
import { createDoc, createMessage, createProject, deepClone, duplicateDoc, nowIso, uid } from "@/lib/factory";
import { canAddContent, canChangeMode, diffForLog, freezeOriginal, restoreOriginal } from "@/lib/authenticity";
import { builtinTemplates } from "@/features/templates/builtin";
import { emptyHistory, record, redo, undo, type HistoryState } from "./history";
import { deviceSchema, exportSettingsSchema } from "@/schemas";

export type View = "editor" | "projects" | "templates" | "media" | "settings";
export type SaveState = "saved" | "saving" | "unsaved" | "error";

interface Toast {
  id: string;
  kind: "info" | "success" | "error";
  text: string;
}

interface AppState {
  loaded: boolean;
  projects: Record<string, Project>;
  docs: Record<string, SocialProofDoc>;
  media: Record<string, MediaItem>;
  templates: Record<string, Template>;
  activeProjectId: string | null;
  activeDocId: string | null;
  view: View;
  platformFilter: Platform | null;
  selectedMessageIds: string[];
  selectedCommentId: string | null;
  history: Record<string, HistoryState<SocialProofDoc>>;
  saveState: SaveState;
  zoom: number; // 0 = ajustar
  previewFullscreen: boolean;
  exportOpen: boolean;
  toasts: Toast[];

  init: () => Promise<void>;
  setView: (v: View, platform?: Platform | null) => void;
  toast: (text: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: string) => void;
  setZoom: (z: number) => void;
  setFullscreen: (v: boolean) => void;
  setExportOpen: (v: boolean) => void;

  // Projetos
  createProject: (p?: Partial<Project>) => string;
  updateProject: (id: string, patch: Partial<Project>) => void;
  duplicateProject: (id: string) => string | null;
  deleteProject: (id: string) => void;
  setActiveProject: (id: string) => void;
  recordExport: (r: Omit<ExportRecord, "id" | "at">) => void;

  // Documentos
  createDoc: (platform: Platform, mode: ContentMode, templateId?: string) => string | null;
  openDoc: (id: string) => void;
  updateDoc: (updater: (d: SocialProofDoc) => SocialProofDoc | void, key?: string | null, docId?: string) => void;
  duplicateDoc: (id?: string) => string | null;
  deleteDoc: (id: string) => void;
  setMode: (mode: ContentMode) => boolean;
  freezeOriginal: () => void;
  restoreOriginal: () => void;
  undo: () => void;
  redo: () => void;

  // Mensagens
  addMessage: (partial?: Partial<Message>, afterId?: string) => string | null;
  updateMessage: (id: string, patch: Partial<Message>) => void;
  deleteMessages: (ids: string[]) => void;
  duplicateMessages: (ids: string[]) => void;
  moveMessage: (fromIndex: number, toIndex: number) => void;
  selectMessage: (id: string, mode?: "single" | "toggle" | "range") => void;
  setSelection: (ids: string[]) => void;

  // Comentários
  addComment: (partial?: Partial<Comment>) => string | null;
  updateComment: (id: string, patch: Partial<Comment>) => void;
  deleteComment: (id: string) => void;
  moveComment: (fromIndex: number, toIndex: number) => void;
  selectComment: (id: string | null) => void;

  // Mídia
  addMedia: (m: MediaItem) => void;
  updateMedia: (id: string, patch: Partial<MediaItem>) => void;
  deleteMedia: (id: string) => void;

  // Templates
  saveAsTemplate: (name: string, description?: string) => string | null;
  updateTemplate: (id: string, patch: Partial<Template>) => void;
  duplicateTemplate: (id: string) => void;
  deleteTemplate: (id: string) => void;
  importTemplate: (t: Template) => void;

  // Backup
  reloadFromDb: () => Promise<void>;
}

// ---- Salvamento automático (debounced) ----
const dirty = { projects: new Set<string>(), docs: new Set<string>(), media: new Set<string>(), templates: new Set<string>() };
const deleted = { projects: new Set<string>(), docs: new Set<string>(), media: new Set<string>(), templates: new Set<string>() };
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSave(get: () => AppState, set: (p: Partial<AppState>) => void) {
  set({ saveState: "unsaved" });
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flush(get, set), 500);
}

async function flush(get: () => AppState, set: (p: Partial<AppState>) => void) {
  saveTimer = null;
  const st = get();
  set({ saveState: "saving" });
  try {
    const ops: Promise<unknown>[] = [];
    for (const id of dirty.projects) if (st.projects[id]) ops.push(db.putProject(st.projects[id]));
    for (const id of dirty.docs) if (st.docs[id]) ops.push(db.putDoc(st.docs[id]));
    for (const id of dirty.media) if (st.media[id]) ops.push(db.putMedia(st.media[id]));
    for (const id of dirty.templates) if (st.templates[id] && !st.templates[id].builtIn) ops.push(db.putTemplate(st.templates[id]));
    for (const id of deleted.projects) ops.push(db.deleteProject(id));
    for (const id of deleted.docs) ops.push(db.deleteDoc(id));
    for (const id of deleted.media) ops.push(db.deleteMedia(id));
    for (const id of deleted.templates) ops.push(db.deleteTemplate(id));
    Object.values(dirty).forEach((x) => x.clear());
    Object.values(deleted).forEach((x) => x.clear());
    await Promise.all(ops);
    set({ saveState: "saved" });
  } catch (err) {
    console.error(err);
    set({ saveState: "error" });
    get().toast("Não foi possível salvar no armazenamento local. Verifique o espaço disponível no navegador.", "error");
  }
}

export async function flushNow() {
  const st = useApp.getState();
  if (saveTimer) clearTimeout(saveTimer);
  await flush(useApp.getState, (p) => useApp.setState(p));
  return st;
}

/** Junta entradas de histórico consecutivas no mesmo campo (digitação). */
function mergeLog(log: ChangeLogEntry[], add: ChangeLogEntry[]): ChangeLogEntry[] {
  const out = [...log];
  for (const e of add) {
    const last = out[out.length - 1];
    if (last && last.kind === e.kind && last.target === e.target && last.field === e.field && Date.parse(e.at) - Date.parse(last.at) < 10000) {
      out[out.length - 1] = { ...last, after: e.after, at: e.at };
    } else out.push(e);
  }
  return out;
}

function applyDefaults(doc: SocialProofDoc, project: Project | undefined): SocialProofDoc {
  if (!project) return doc;
  return {
    ...doc,
    locale: project.locale,
    device: deviceSchema.parse({ ...doc.device, ...project.defaults.device }),
    export: exportSettingsSchema.parse({ ...doc.export, ...project.defaults.export }),
  };
}

export const useApp = create<AppState>((set, get) => {
  const markDoc = (id: string) => {
    dirty.docs.add(id);
    scheduleSave(get, set);
  };
  const activeDoc = () => {
    const id = get().activeDocId;
    return id ? get().docs[id] : undefined;
  };

  return {
    loaded: false,
    projects: {},
    docs: {},
    media: {},
    templates: {},
    activeProjectId: null,
    activeDocId: null,
    view: "projects",
    platformFilter: null,
    selectedMessageIds: [],
    selectedCommentId: null,
    history: {},
    saveState: "saved",
    zoom: 0,
    previewFullscreen: false,
    exportOpen: false,
    toasts: [],

    async init() {
      if (get().loaded) return;
      let data: Awaited<ReturnType<typeof db.loadAll>> = { projects: [], docs: [], media: [], templates: [] };
      try {
        data = await db.loadAll();
      } catch (err) {
        console.error(err);
        get().toast("O armazenamento local (IndexedDB) não está disponível neste navegador. Os dados não serão salvos.", "error");
      }
      const templates: Record<string, Template> = {};
      const favs = ((await db.getMeta<string[]>("builtinFavorites").catch(() => undefined)) ?? []) as string[];
      for (const t of builtinTemplates()) templates[t.id] = { ...t, favorite: favs.includes(t.id) };
      for (const t of data.templates) templates[t.id] = t;
      const projects = Object.fromEntries(data.projects.map((p) => [p.id, p]));
      const docs = Object.fromEntries(data.docs.map((d) => [d.id, d]));
      const media = Object.fromEntries(data.media.map((m) => [m.id, m]));
      if (!data.projects.length) {
        const p = createProject({ name: "Meu primeiro projeto" });
        projects[p.id] = p;
        dirty.projects.add(p.id);
      }
      const last = (await db.getMeta<{ project?: string; doc?: string }>("last").catch(() => undefined)) ?? {};
      const activeProjectId = last.project && projects[last.project] ? last.project : Object.values(projects).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0].id;
      const activeDocId = last.doc && docs[last.doc] ? last.doc : null;
      set({ loaded: true, projects, docs, media, templates, activeProjectId, activeDocId, view: activeDocId ? "editor" : "projects" });
      if (dirty.projects.size) scheduleSave(get, set);
    },

    setView(v, platform = null) {
      set({ view: v, platformFilter: platform });
    },
    toast(text, kind = "info") {
      const id = uid("t_");
      set((s) => ({ toasts: [...s.toasts, { id, kind, text }] }));
      setTimeout(() => get().dismissToast(id), kind === "error" ? 7000 : 3500);
    },
    dismissToast(id) {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    },
    setZoom: (zoom) => set({ zoom }),
    setFullscreen: (previewFullscreen) => set({ previewFullscreen }),
    setExportOpen: (exportOpen) => set({ exportOpen }),

    // ---------------- Projetos ----------------
    createProject(partial) {
      const p = createProject(partial);
      set((s) => ({ projects: { ...s.projects, [p.id]: p }, activeProjectId: p.id, activeDocId: null }));
      dirty.projects.add(p.id);
      scheduleSave(get, set);
      void db.setMeta("last", { project: p.id });
      return p.id;
    },
    updateProject(id, patch) {
      const p = get().projects[id];
      if (!p) return;
      set((s) => ({ projects: { ...s.projects, [id]: { ...p, ...patch, updatedAt: nowIso() } } }));
      dirty.projects.add(id);
      scheduleSave(get, set);
    },
    duplicateProject(id) {
      const p = get().projects[id];
      if (!p) return null;
      const np = { ...deepClone(p), id: uid("p_"), name: `${p.name} (cópia)`, exportHistory: [], createdAt: nowIso(), updatedAt: nowIso() };
      const newDocs: Record<string, SocialProofDoc> = {};
      for (const d of Object.values(get().docs)) {
        if (d.projectId !== id) continue;
        const nd = duplicateDoc(d, np.id);
        nd.name = d.name;
        newDocs[nd.id] = nd;
        dirty.docs.add(nd.id);
      }
      set((s) => ({ projects: { ...s.projects, [np.id]: np }, docs: { ...s.docs, ...newDocs } }));
      dirty.projects.add(np.id);
      scheduleSave(get, set);
      return np.id;
    },
    deleteProject(id) {
      const s = get();
      if (Object.keys(s.projects).length <= 1) {
        s.toast("Mantenha pelo menos um projeto.", "error");
        return;
      }
      const docs = { ...s.docs };
      for (const d of Object.values(docs)) if (d.projectId === id) {
        delete docs[d.id];
        deleted.docs.add(d.id);
      }
      const projects = { ...s.projects };
      delete projects[id];
      deleted.projects.add(id);
      const nextProject = Object.keys(projects)[0];
      set({ projects, docs, activeProjectId: s.activeProjectId === id ? nextProject : s.activeProjectId, activeDocId: s.activeDocId && docs[s.activeDocId] ? s.activeDocId : null });
      scheduleSave(get, set);
    },
    setActiveProject(id) {
      set({ activeProjectId: id, activeDocId: null, selectedMessageIds: [], view: "projects" });
      void db.setMeta("last", { project: id });
    },
    recordExport(r) {
      const pid = get().activeProjectId;
      const p = pid ? get().projects[pid] : undefined;
      if (!p) return;
      const rec: ExportRecord = { ...r, id: uid("e_"), at: nowIso() };
      get().updateProject(p.id, { exportHistory: [rec, ...p.exportHistory].slice(0, 300) });
    },

    // ---------------- Documentos ----------------
    createDoc(platform, mode, templateId) {
      const pid = get().activeProjectId;
      if (!pid) return null;
      const project = get().projects[pid];
      let doc = createDoc({ projectId: pid, platform, mode, locale: project?.locale });
      const tpl = templateId ? get().templates[templateId] : undefined;
      if (tpl) {
        const body = deepClone(tpl.doc);
        // Templates só podem originar conteúdo demonstrativo. Em modo autêntico usamos apenas a apresentação.
        doc = {
          ...doc,
          ...body,
          platform: tpl.platform,
          mode,
          name: tpl.name,
          locale: project?.locale ?? body.locale,
          messages: mode === "authentic" ? [] : body.messages.map((m) => ({ ...m, id: uid("m_") })),
          comments: mode === "authentic" ? [] : body.comments.map((c) => ({ ...c, id: uid("c_") })),
          review: mode === "authentic" ? { ...body.review, authorName: "", title: "", text: "", product: "" } : body.review,
          contact: mode === "authentic" ? { ...body.contact, name: "", username: "", avatarMediaId: null } : body.contact,
        };
      } else {
        doc = applyDefaults(doc, project);
      }
      if (mode === "authentic") doc.authenticity.changeLog = [{ id: uid("l_"), at: nowIso(), kind: "import", target: "documento", field: "criação", before: "", after: "importação iniciada" }];
      doc.schemaVersion = SCHEMA_VERSION;
      set((s) => ({ docs: { ...s.docs, [doc.id]: doc }, activeDocId: doc.id, view: "editor", selectedMessageIds: [] }));
      markDoc(doc.id);
      void db.setMeta("last", { project: pid, doc: doc.id });
      return doc.id;
    },
    openDoc(id) {
      const d = get().docs[id];
      if (!d) return;
      set({ activeDocId: id, activeProjectId: d.projectId, view: "editor", selectedMessageIds: [], selectedCommentId: null });
      void db.setMeta("last", { project: d.projectId, doc: id });
    },
    updateDoc(updater, key = null, docId) {
      const id = docId ?? get().activeDocId;
      if (!id) return;
      const prev = get().docs[id];
      if (!prev) return;
      const draft = deepClone(prev);
      let next = (updater(draft) ?? draft) as SocialProofDoc;
      const log = diffForLog(prev, next);
      if (log.length) next = { ...next, authenticity: { ...next.authenticity, changeLog: mergeLog(next.authenticity.changeLog, log) } };
      next.updatedAt = nowIso();
      const h = record(get().history[id] ?? emptyHistory(), prev, key);
      set((s) => ({ docs: { ...s.docs, [id]: next }, history: { ...s.history, [id]: h } }));
      markDoc(id);
    },
    duplicateDoc(id) {
      const d = get().docs[id ?? get().activeDocId ?? ""];
      if (!d) return null;
      const copy = duplicateDoc(d);
      set((s) => ({ docs: { ...s.docs, [copy.id]: copy } }));
      markDoc(copy.id);
      get().toast(`“${copy.name}” criado.`, "success");
      return copy.id;
    },
    deleteDoc(id) {
      const docs = { ...get().docs };
      delete docs[id];
      deleted.docs.add(id);
      set((s) => ({ docs, activeDocId: s.activeDocId === id ? null : s.activeDocId, view: s.activeDocId === id ? "projects" : s.view }));
      scheduleSave(get, set);
    },
    setMode(mode) {
      const d = activeDoc();
      if (!d) return false;
      const check = canChangeMode(d.mode, mode);
      if (!check.ok) {
        get().toast(check.reason ?? "Alteração não permitida.", "error");
        return false;
      }
      get().updateDoc((doc) => {
        doc.mode = mode;
        doc.authenticity.changeLog.push({ id: uid("l_"), at: nowIso(), kind: "mode", target: "documento", field: "modo", before: d.mode, after: mode });
      });
      return true;
    },
    freezeOriginal() {
      get().updateDoc((doc) => freezeOriginal(doc));
      get().toast("Conteúdo original preservado. A partir de agora, todas as alterações ficam registradas.", "success");
    },
    restoreOriginal() {
      get().updateDoc((doc) => restoreOriginal(doc));
      get().toast("Conteúdo original restaurado.", "success");
    },
    undo() {
      const id = get().activeDocId;
      if (!id) return;
      const cur = get().docs[id];
      const r = undo(get().history[id] ?? emptyHistory<SocialProofDoc>(), cur);
      if (!r) return;
      let value = r.value;
      // O histórico de autenticidade é apenas acrescentado, nunca desfeito.
      if (cur.authenticity.frozenAt && value.mode === "authentic") {
        const extra = diffForLog(cur, value);
        value = { ...value, authenticity: { ...value.authenticity, frozenAt: value.authenticity.frozenAt ?? cur.authenticity.frozenAt, originalSnapshot: value.authenticity.originalSnapshot ?? cur.authenticity.originalSnapshot, changeLog: [...cur.authenticity.changeLog, ...extra] } };
      }
      set((s) => ({ docs: { ...s.docs, [id]: value }, history: { ...s.history, [id]: r.h } }));
      markDoc(id);
    },
    redo() {
      const id = get().activeDocId;
      if (!id) return;
      const cur = get().docs[id];
      const r = redo(get().history[id] ?? emptyHistory<SocialProofDoc>(), cur);
      if (!r) return;
      let value = r.value;
      if (cur.authenticity.frozenAt && value.mode === "authentic") {
        const extra = diffForLog(cur, value);
        value = { ...value, authenticity: { ...value.authenticity, changeLog: [...cur.authenticity.changeLog, ...extra] } };
      }
      set((s) => ({ docs: { ...s.docs, [id]: value }, history: { ...s.history, [id]: r.h } }));
      markDoc(id);
    },

    // ---------------- Mensagens ----------------
    addMessage(partial = {}, afterId) {
      const d = activeDoc();
      if (!d) return null;
      if (!canAddContent(d) && partial.type !== "date") {
        get().toast("Depoimento autêntico congelado: não é possível adicionar conteúdo novo. Só separadores de data e ajustes de apresentação.", "error");
        return null;
      }
      const lastMsg = [...d.messages].reverse().find((m) => m.type !== "date");
      const msg = createMessage({
        from: lastMsg?.from === "them" ? "me" : "them",
        time: lastMsg?.time ?? "10:00",
        date: lastMsg?.date ?? new Date().toISOString().slice(0, 10),
        text: partial.type && partial.type !== "text" ? "" : d.mode === "demo" ? "Nova mensagem" : "",
        ...partial,
      });
      get().updateDoc((doc) => {
        const idx = afterId ? doc.messages.findIndex((m) => m.id === afterId) : -1;
        if (idx >= 0) doc.messages.splice(idx + 1, 0, msg);
        else doc.messages.push(msg);
      });
      set({ selectedMessageIds: [msg.id] });
      return msg.id;
    },
    updateMessage(id, patch) {
      get().updateDoc((doc) => {
        const m = doc.messages.find((x) => x.id === id);
        if (m) Object.assign(m, patch);
      }, `msg:${id}:${Object.keys(patch).join(",")}`);
    },
    deleteMessages(ids) {
      if (!ids.length) return;
      get().updateDoc((doc) => {
        doc.messages = doc.messages.filter((m) => !ids.includes(m.id)).map((m) => (m.replyToId && ids.includes(m.replyToId) ? { ...m, replyToId: null } : m));
      });
      set({ selectedMessageIds: [] });
    },
    duplicateMessages(ids) {
      const d = activeDoc();
      if (!d || !ids.length) return;
      if (!canAddContent(d)) {
        get().toast("Depoimento autêntico congelado: duplicar mensagens criaria conteúdo novo.", "error");
        return;
      }
      const newIds: string[] = [];
      get().updateDoc((doc) => {
        const out: Message[] = [];
        for (const m of doc.messages) {
          out.push(m);
          if (ids.includes(m.id)) {
            const c = { ...deepClone(m), id: uid("m_") };
            newIds.push(c.id);
            out.push(c);
          }
        }
        doc.messages = out;
      });
      set({ selectedMessageIds: newIds });
    },
    moveMessage(from, to) {
      if (from === to) return;
      get().updateDoc((doc) => {
        const [m] = doc.messages.splice(from, 1);
        doc.messages.splice(to, 0, m);
      });
    },
    selectMessage(id, mode = "single") {
      const s = get();
      if (mode === "toggle") {
        set({ selectedMessageIds: s.selectedMessageIds.includes(id) ? s.selectedMessageIds.filter((x) => x !== id) : [...s.selectedMessageIds, id] });
      } else if (mode === "range" && s.selectedMessageIds.length) {
        const d = activeDoc();
        if (!d) return;
        const ids = d.messages.map((m) => m.id);
        const a = ids.indexOf(s.selectedMessageIds[s.selectedMessageIds.length - 1]);
        const b = ids.indexOf(id);
        const [lo, hi] = a < b ? [a, b] : [b, a];
        set({ selectedMessageIds: Array.from(new Set([...s.selectedMessageIds, ...ids.slice(lo, hi + 1)])) });
      } else set({ selectedMessageIds: [id] });
    },
    setSelection: (ids) => set({ selectedMessageIds: ids }),

    // ---------------- Comentários ----------------
    addComment(partial = {}) {
      const d = activeDoc();
      if (!d) return null;
      if (!canAddContent(d)) {
        get().toast("Depoimento autêntico congelado: não é possível adicionar comentários novos.", "error");
        return null;
      }
      const c: Comment = {
        id: uid("c_"),
        username: d.mode === "demo" ? "usuario.exemplo" : "",
        avatarMediaId: null,
        text: d.mode === "demo" ? "Comentário de exemplo" : "",
        timeAgo: "1 h",
        likes: 0,
        verified: false,
        likedByAuthor: false,
        highlighted: false,
        replies: [],
        hidden: false,
        ...partial,
      };
      get().updateDoc((doc) => {
        doc.comments.push(c);
      });
      set({ selectedCommentId: c.id });
      return c.id;
    },
    updateComment(id, patch) {
      get().updateDoc((doc) => {
        const c = doc.comments.find((x) => x.id === id);
        if (c) Object.assign(c, patch);
      }, `cmt:${id}:${Object.keys(patch).join(",")}`);
    },
    deleteComment(id) {
      get().updateDoc((doc) => {
        doc.comments = doc.comments.filter((c) => c.id !== id);
      });
    },
    moveComment(from, to) {
      if (from === to) return;
      get().updateDoc((doc) => {
        const [c] = doc.comments.splice(from, 1);
        doc.comments.splice(to, 0, c);
      });
    },
    selectComment: (id) => set({ selectedCommentId: id }),

    // ---------------- Mídia ----------------
    addMedia(m) {
      set((s) => ({ media: { ...s.media, [m.id]: m } }));
      dirty.media.add(m.id);
      scheduleSave(get, set);
    },
    updateMedia(id, patch) {
      const m = get().media[id];
      if (!m) return;
      set((s) => ({ media: { ...s.media, [id]: { ...m, ...patch } } }));
      dirty.media.add(id);
      scheduleSave(get, set);
    },
    deleteMedia(id) {
      const media = { ...get().media };
      delete media[id];
      deleted.media.add(id);
      set({ media });
      scheduleSave(get, set);
    },

    // ---------------- Templates ----------------
    saveAsTemplate(name, description = "") {
      const d = activeDoc();
      if (!d) return null;
      const t = nowIso();
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id, projectId, createdAt, updatedAt, authenticity, ...rest } = deepClone(d);
      const body: Template["doc"] = { ...rest, mode: "demo" };
      // Templates guardam estrutura e apresentação. Conteúdo de depoimento autêntico não é copiado.
      if (d.mode === "authentic") {
        body.messages = body.messages.map((m) => ({ ...m, text: m.type === "date" ? m.text : "", mediaId: null }));
        body.comments = body.comments.map((c) => ({ ...c, username: "", text: "", avatarMediaId: null, replies: [] }));
        body.review = { ...body.review, authorName: "", text: "", title: "", avatarMediaId: null, photoMediaId: null };
        body.contact = { ...body.contact, name: "", username: "", avatarMediaId: null };
      }
      const tpl: Template = { schemaVersion: SCHEMA_VERSION, id: uid("tpl_"), name, description, builtIn: false, favorite: false, platform: d.platform, doc: body, createdAt: t, updatedAt: t };
      set((s) => ({ templates: { ...s.templates, [tpl.id]: tpl } }));
      dirty.templates.add(tpl.id);
      scheduleSave(get, set);
      return tpl.id;
    },
    updateTemplate(id, patch) {
      const t = get().templates[id];
      if (!t) return;
      const nt = { ...t, ...patch, updatedAt: nowIso() };
      set((s) => ({ templates: { ...s.templates, [id]: nt } }));
      if (t.builtIn) {
        const favs = Object.values(get().templates).filter((x) => x.builtIn && x.favorite).map((x) => x.id);
        void db.setMeta("builtinFavorites", favs);
      } else {
        dirty.templates.add(id);
        scheduleSave(get, set);
      }
    },
    duplicateTemplate(id) {
      const t = get().templates[id];
      if (!t) return;
      const nt: Template = { ...deepClone(t), id: uid("tpl_"), name: `${t.name} (cópia)`, builtIn: false, favorite: false, createdAt: nowIso(), updatedAt: nowIso() };
      set((s) => ({ templates: { ...s.templates, [nt.id]: nt } }));
      dirty.templates.add(nt.id);
      scheduleSave(get, set);
    },
    deleteTemplate(id) {
      const t = get().templates[id];
      if (!t || t.builtIn) return;
      const templates = { ...get().templates };
      delete templates[id];
      deleted.templates.add(id);
      set({ templates });
      scheduleSave(get, set);
    },
    importTemplate(t) {
      const nt: Template = { ...t, id: uid("tpl_"), builtIn: false, doc: { ...t.doc, mode: "demo" } };
      set((s) => ({ templates: { ...s.templates, [nt.id]: nt } }));
      dirty.templates.add(nt.id);
      scheduleSave(get, set);
    },

    async reloadFromDb() {
      set({ loaded: false, history: {} });
      await get().init();
    },
  };
});

export const useActiveDoc = () => useApp((s) => (s.activeDocId ? s.docs[s.activeDocId] : undefined));
export const useActiveProject = () => useApp((s) => (s.activeProjectId ? s.projects[s.activeProjectId] : undefined));
