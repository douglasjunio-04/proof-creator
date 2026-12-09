"use client";

import type { Comment, CommentReply, SocialProofDoc } from "@/types";
import { displayUsername } from "@/lib/privacy";
import { Avatar, MediaSlot, Selectable, useRender } from "@/components/preview/render-context";
import { IOS_FONT } from "@/components/device/DeviceRenderer";
import { VerifiedBadge } from "@/components/instagram/InstagramDirect";

const pal = (dark: boolean) =>
  dark
    ? { bg: "#000", sheet: "#1c1c1e", text: "#f5f5f5", meta: "#a8a8a8", border: "#363636", hl: "rgba(255,255,255,0.06)", card: "#1c1c1e" }
    : { bg: "#fff", sheet: "#ffffff", text: "#000", meta: "#737373", border: "#dbdbdb", hl: "rgba(0,149,246,0.06)", card: "#ffffff" };
type Pal = ReturnType<typeof pal>;

function Heart({ color, filled }: { color: string; filled?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4 6.4 4c2.3 0 3.9 1.4 5.6 3.4C13.7 5.4 15.3 4 17.6 4c4.1 0 6 4.4 4.4 7.7C19.5 16.4 12 21 12 21z" fill={filled ? "#ff3040" : "none"} stroke={filled ? "#ff3040" : color} strokeWidth="1.9" />
    </svg>
  );
}

function CommentRow({ c, p, depth, doc }: { c: CommentReply; p: Pal; depth: number; doc: SocialProofDoc }) {
  const { text, s } = useRender();
  const size = depth ? 26 : 34;
  const fs = 14 * doc.conversation.fontScale;
  return (
    <div style={{ display: "flex", gap: 11, padding: `9px 14px 9px ${14 + depth * 46}px`, alignItems: "flex-start" }}>
      <Avatar mediaId={c.avatarMediaId} name={c.username} size={size} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13, color: p.text }}>
          <span style={{ fontWeight: 600 }}>{displayUsername(c.username, doc.privacy) || "utilizador"}</span>
          {c.verified && <VerifiedBadge size={12} />}
          <span style={{ color: p.meta, fontWeight: 400 }}>{c.timeAgo}</span>
        </div>
        <div style={{ fontSize: fs, color: p.text, lineHeight: 1.35, whiteSpace: "pre-wrap", wordBreak: "break-word", marginTop: 1 }}>{text(c.text)}</div>
        <div style={{ display: "flex", gap: 14, alignItems: "center", fontSize: 12.5, color: p.meta, fontWeight: 600, marginTop: 5 }}>
          <span>{s.reply}</span>
          {c.likedByAuthor && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 400 }}>
              <span style={{ position: "relative", display: "inline-flex" }}>
                <Avatar mediaId={doc.contact.avatarMediaId} name={doc.contact.username || doc.contact.name} size={16} />
                <span style={{ position: "absolute", right: -4, bottom: -3 }}>
                  <Heart color={p.meta} filled />
                </span>
              </span>
              <span style={{ marginLeft: 4 }}>{s.likedByAuthor}</span>
            </span>
          )}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, paddingTop: 6, minWidth: 22 }}>
        <Heart color={p.meta} />
        {c.likes > 0 && <span style={{ fontSize: 11.5, color: p.meta }}>{c.likes.toLocaleString(doc.locale)}</span>}
      </div>
    </div>
  );
}

function CommentBlock({ c, p, doc, collapseAfter = 99 }: { c: Comment; p: Pal; doc: SocialProofDoc; collapseAfter?: number }) {
  const { s } = useRender();
  const shown = c.replies.slice(0, collapseAfter);
  const rest = c.replies.length - shown.length;
  return (
    <Selectable id={c.id}>
      <div style={{ background: c.highlighted ? p.hl : undefined, borderRadius: 10 }}>
        <CommentRow c={c} p={p} depth={0} doc={doc} />
        {shown.map((r) => (
          <CommentRow key={r.id} c={r} p={p} depth={1} doc={doc} />
        ))}
        {rest > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "2px 0 8px 60px", fontSize: 12.5, color: p.meta, fontWeight: 600 }}>
            <span style={{ width: 24, height: 1, background: p.meta, opacity: 0.6 }} /> {s.viewReplies(rest)}
          </div>
        )}
      </div>
    </Selectable>
  );
}

function visibleComments(doc: SocialProofDoc, onlyIds?: string[] | null) {
  return doc.comments.filter((c) => !c.hidden && (!onlyIds || onlyIds.includes(c.id)));
}

/** Lista de comentários sem interface do aparelho (usada em "apenas comentários"). */
export function CommentsList({ doc, standalone }: { doc: SocialProofDoc; standalone?: boolean }) {
  const ctx = useRender();
  const p = pal(doc.theme === "dark");
  const list = visibleComments(doc, ctx.onlyIds);
  const layout = doc.conversation.commentsLayout;
  if (layout === "cards") {
    return (
      <div data-part="comments" style={{ display: "flex", flexDirection: "column", gap: 12, padding: 16, background: standalone ? "transparent" : p.bg, fontFamily: IOS_FONT }}>
        {list.map((c) => (
          <Selectable key={c.id} id={c.id}>
            <div style={{ background: p.card, borderRadius: 18, boxShadow: doc.theme === "light" ? "0 4px 18px rgba(0,0,0,0.08)" : "0 0 0 1px #2c2c2e", padding: "4px 0" }}>
              <CommentRow c={c} p={p} depth={0} doc={doc} />
            </div>
          </Selectable>
        ))}
      </div>
    );
  }
  const items = layout === "single" ? list.slice(0, 1) : list;
  return (
    <div data-part="comments" style={{ background: p.sheet, fontFamily: IOS_FONT, padding: "6px 0", borderRadius: standalone ? 16 : 0 }}>
      {items.map((c) => (
        <CommentBlock key={c.id} c={c} p={p} doc={doc} collapseAfter={layout === "list" ? 0 : 99} />
      ))}
    </div>
  );
}

/** Tela completa: publicação esmaecida ao fundo com a folha de comentários aberta. */
export function InstagramCommentsScreen({ doc }: { doc: SocialProofDoc }) {
  const { s, text } = useRender();
  const p = pal(doc.theme === "dark");
  const emojis = ["❤️", "🙌", "🔥", "👏", "😢", "😍", "😮", "😂"];
  if (doc.conversation.commentsLayout !== "sheet") {
    return (
      <div style={{ flex: 1, background: doc.conversation.commentsLayout === "cards" ? (doc.theme === "dark" ? "#000" : "#f2f2f7") : p.bg, overflow: "hidden" }}>
        <CommentsList doc={doc} />
      </div>
    );
  }
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#000", position: "relative", minHeight: 0 }}>
      <div style={{ height: 150, position: "relative", opacity: 0.55, flexShrink: 0 }}>
        <MediaSlot mediaId={doc.conversation.wallpaperMediaId} width="100%" height={150} label="" />
      </div>
      <div style={{ flex: 1, background: p.sheet, borderRadius: "14px 14px 0 0", display: "flex", flexDirection: "column", minHeight: 0, marginTop: -14 }}>
        <div style={{ display: "flex", justifyContent: "center", padding: "8px 0 4px" }}>
          <div style={{ width: 38, height: 4, borderRadius: 4, background: p.meta, opacity: 0.5 }} />
        </div>
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: 15, color: p.text, padding: "4px 0 10px", borderBottom: `0.5px solid ${p.border}` }}>{s.comments}</div>
        {doc.conversation.postCaption && (
          <div style={{ display: "flex", gap: 11, padding: "12px 14px", borderBottom: `0.5px solid ${p.border}` }}>
            <Avatar mediaId={doc.contact.avatarMediaId} name={doc.contact.username || doc.contact.name} size={34} />
            <div style={{ fontSize: 14, color: p.text, lineHeight: 1.35 }}>
              <b>{displayUsername(doc.contact.username, doc.privacy)}</b> {text(doc.conversation.postCaption)}
            </div>
          </div>
        )}
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
          <CommentsList doc={doc} />
        </div>
        {doc.conversation.showComposer && (
          <div style={{ borderTop: `0.5px solid ${p.border}`, padding: `8px 14px ${doc.device.homeIndicator ? 30 : 10}px`, background: p.sheet }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, padding: "2px 4px 8px" }}>
              {emojis.map((e) => (
                <span key={e}>{e}</span>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar mediaId={null} name="" size={34} />
              <div style={{ flex: 1, border: `1px solid ${p.border}`, borderRadius: 22, padding: "9px 14px", fontSize: 14, color: p.meta }}>{s.addComment}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
