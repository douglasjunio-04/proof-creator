"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Message, SocialProofDoc } from "@/types";
import { formatDateSeparator, formatDuration, formatTime } from "@/lib/i18n";
import { displayUsername } from "@/lib/privacy";
import { Avatar, MediaSlot, Selectable, useRender } from "@/components/preview/render-context";
import { IOS_FONT } from "@/components/device/DeviceRenderer";
import { visibleMessages } from "@/components/whatsapp/WhatsApp";

export function igPalette(dark: boolean) {
  return dark
    ? { bg: "#000000", text: "#f5f5f5", meta: "#a8a8a8", inBg: "#262626", inText: "#f5f5f5", border: "#262626", icon: "#f5f5f5", input: "#262626", quote: "#1a1a1a" }
    : { bg: "#ffffff", text: "#000000", meta: "#737373", inBg: "#efefef", inText: "#000000", border: "#dbdbdb", icon: "#000000", input: "#efefef", quote: "#f5f5f5" };
}
type Pal = ReturnType<typeof igPalette>;

function sentBackground(doc: SocialProofDoc): string {
  switch (doc.conversation.igBubbleColor) {
    case "blue":
      return "#3797f0";
    case "purple":
      return "#7b3cf0";
    case "gray":
      return doc.theme === "dark" ? "#3a3a3a" : "#dedede";
    default:
      return "linear-gradient(180deg, #a033ff 0%, #6a5cff 45%, #3797f0 100%)";
  }
}

export function InstagramHeader({ doc, pal }: { doc: SocialProofDoc; pal: Pal }) {
  const { name } = useRender();
  const c = doc.contact;
  const conv = doc.conversation;
  const sub = c.status || displayUsername(c.username, doc.privacy);
  return (
    <div data-part="ig-header" style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 14px 10px 10px", background: pal.bg, borderBottom: `0.5px solid ${pal.border}`, flexShrink: 0 }}>
      <svg width="12" height="22" viewBox="0 0 13 22" aria-hidden>
        <path d="M11 2 2 11l9 9" fill="none" stroke={pal.icon} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <Avatar mediaId={c.avatarMediaId} name={c.name || c.username} size={34} />
      <div style={{ flex: 1, minWidth: 0, lineHeight: 1.2 }}>
        {c.showName && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 16, fontWeight: 700, color: pal.text }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name(c.name) || displayUsername(c.username, doc.privacy) || "perfil"}</span>
            {c.verified && <VerifiedBadge size={13} />}
          </div>
        )}
        {sub && <div style={{ fontSize: 12, color: pal.meta, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
      {conv.showCallIcons && (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="none" stroke={pal.icon} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      )}
      {conv.showVideoIcon && (
        <svg width="28" height="22" viewBox="0 0 28 20" style={{ marginLeft: 12 }} aria-hidden>
          <rect x="1.5" y="2.5" width="17" height="15" rx="4" fill="none" stroke={pal.icon} strokeWidth="1.9" />
          <path d="M19 8l6.5-4v12L19 12z" fill="none" stroke={pal.icon} strokeWidth="1.9" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

export function VerifiedBadge({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <path fill="#0095f6" d="M19.998 3.094 14.638 0l-2.972 5.15H5.432v6.354L0 14.64 3.094 20 0 25.359l5.432 3.137v5.905h5.975L14.638 40l5.36-3.094L25.358 40l3.232-5.6h6.162v-6.01L40 25.359 36.905 20 40 14.641l-5.248-3.03v-6.46h-6.419L25.358 0l-5.36 3.094Zm7.415 11.225 2.254 2.287-11.43 11.5-6.835-6.93 2.244-2.258 4.587 4.581 9.18-9.18Z" />
    </svg>
  );
}

function Composer({ doc, pal }: { doc: SocialProofDoc; pal: Pal }) {
  const { s } = useRender();
  return (
    <div data-part="ig-composer" style={{ padding: `8px 12px ${doc.device.homeIndicator ? 30 : 10}px`, background: pal.bg, flexShrink: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: pal.input, borderRadius: 24, padding: "5px 12px 5px 5px", height: 44 }}>
        <div style={{ width: 34, height: 34, borderRadius: 99, background: "#3797f0", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="16" viewBox="0 0 24 22" aria-hidden>
            <path d="M3 7a2 2 0 0 1 2-2h2.5l1.6-2h5.8l1.6 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#fff" />
            <circle cx="12" cy="12" r="3.6" fill="#3797f0" />
          </svg>
        </div>
        <span style={{ flex: 1, color: pal.meta, fontSize: 15.5 }}>{s.igMessage}</span>
        <svg width="20" height="22" viewBox="0 0 20 24" aria-hidden>
          <rect x="6" y="2" width="8" height="13" rx="4" fill="none" stroke={pal.icon} strokeWidth="1.8" />
          <path d="M2.5 11a7.5 7.5 0 0 0 15 0M10 18.5V22" fill="none" stroke={pal.icon} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke={pal.icon} strokeWidth="1.8" />
          <circle cx="9" cy="9" r="1.8" fill={pal.icon} />
          <path d="M4 18l5-5 4 4 3-3 4 4" fill="none" stroke={pal.icon} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
          <path d="M14 21H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v6z" fill="none" stroke={pal.icon} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 21v-3a4 4 0 0 1 4-4h3" fill="none" stroke={pal.icon} strokeWidth="1.8" />
        </svg>
      </div>
    </div>
  );
}

function radiusFor(out: boolean, first: boolean, last: boolean): CSSProperties {
  const big = 22;
  const small = 5;
  return out
    ? { borderTopLeftRadius: big, borderBottomLeftRadius: big, borderTopRightRadius: first ? big : small, borderBottomRightRadius: last ? big : small }
    : { borderTopRightRadius: big, borderBottomRightRadius: big, borderTopLeftRadius: first ? big : small, borderBottomLeftRadius: last ? big : small };
}

export function InstagramMessageBubble({ m, pal, first, last, showSeen }: { m: Message; pal: Pal; first: boolean; last: boolean; showSeen: boolean }) {
  const { doc, text, s, name, media } = useRender();
  const out = m.from === "me";
  const sentBg = sentBackground(doc);
  const sentText = doc.conversation.igBubbleColor === "gray" ? pal.text : "#fff";
  const fs = 16 * doc.conversation.fontScale;
  const bubbleBase: CSSProperties = { padding: "9px 14px", fontSize: fs, lineHeight: 1.3, whiteSpace: "pre-wrap", wordBreak: "break-word", overflowWrap: "anywhere", background: out ? sentBg : pal.inBg, color: out ? sentText : pal.inText, ...radiusFor(out, first, last) };
  const quoted = m.replyToId ? doc.messages.find((x) => x.id === m.replyToId) : undefined;
  const author = displayUsername(m.shareAuthor || doc.contact.username || "perfil", doc.privacy);

  let label: string | null = null;
  if (m.type === "story-reply") label = out ? s.repliedToStory : s.repliedToStory;
  else if (quoted) label = out ? `${s.you} · ${s.reply}` : s.repliedToYou;

  let body: ReactNode;
  switch (m.type) {
    case "image":
    case "video": {
      const item = m.mediaId ? media[m.mediaId] : undefined;
      const h = item && item.width ? Math.round(Math.min(340, Math.max(140, (230 * item.height) / item.width))) : 300;
      body = (
        <div style={{ position: "relative" }}>
          <MediaSlot mediaId={m.mediaId} width={230} height={h} radius={18} label={m.type === "image" ? s.photo : s.video} />
          {m.type === "video" && (
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden>
                <path d="M7 4v16l13-8z" fill="#fff" />
              </svg>
            </div>
          )}
          {m.text && <div style={{ ...bubbleBase, marginTop: 4, display: "inline-block" }}>{text(m.text)}</div>}
        </div>
      );
      break;
    }
    case "audio":
      body = (
        <div style={{ ...bubbleBase, display: "flex", alignItems: "center", gap: 10, width: 220 }}>
          <svg width="16" height="18" viewBox="0 0 24 24" aria-hidden>
            <path d="M6 3.5v17l14-8.5z" fill={out ? sentText : pal.inText} />
          </svg>
          <svg width="130" height="22" viewBox="0 0 130 22" aria-hidden>
            {Array.from({ length: 30 }, (_, i) => {
              const h = 4 + (((m.id.charCodeAt(i % m.id.length) || 5) * (i + 2)) % 15);
              return <rect key={i} x={i * 4.3} y={11 - h / 2} width="2.2" height={h} rx="1.1" fill={out ? sentText : pal.inText} opacity={0.9} />;
            })}
          </svg>
          <span style={{ fontSize: 12.5 }}>{formatDuration(m.duration || 0)}</span>
        </div>
      );
      break;
    case "story-reply":
      body = (
        <div style={{ display: "flex", flexDirection: "column", alignItems: out ? "flex-end" : "flex-start", gap: 4 }}>
          <div style={{ display: "flex", gap: 8, flexDirection: out ? "row-reverse" : "row" }}>
            <div style={{ width: 3, borderRadius: 3, background: pal.border }} />
            <MediaSlot mediaId={m.mediaId} width={112} height={196} radius={14} label="Story" />
          </div>
          {m.text && <div style={bubbleBase}>{text(m.text)}</div>}
        </div>
      );
      break;
    case "post-share":
    case "reel-share": {
      const reel = m.type === "reel-share";
      body = (
        <div style={{ width: 230, borderRadius: 18, overflow: "hidden", background: pal.inBg }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 10px" }}>
            <Avatar mediaId={null} name={author} size={26} />
            <span style={{ fontSize: 13.5, fontWeight: 600, color: pal.inText }}>{author}</span>
          </div>
          <div style={{ position: "relative" }}>
            <MediaSlot mediaId={m.mediaId} width={230} height={reel ? 380 : 230} label={reel ? s.sharedReel : s.sharedPost} />
            {reel && (
              <svg width="22" height="22" viewBox="0 0 24 24" style={{ position: "absolute", top: 10, right: 10 }} aria-hidden>
                <rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="none" stroke="#fff" strokeWidth="2" />
                <path d="M2.5 8h19M8 2.5l3 5.5M14 2.5l3 5.5M10 11.5v6l5-3z" stroke="#fff" strokeWidth="1.6" fill="#fff" />
              </svg>
            )}
          </div>
          {m.text && <div style={{ padding: "8px 10px 10px", fontSize: 13.5, color: pal.inText, whiteSpace: "pre-wrap" }}><b>{author}</b> {text(m.text)}</div>}
        </div>
      );
      break;
    }
    case "link":
      body = (
        <div style={{ ...bubbleBase, maxWidth: 270 }}>
          {m.text && m.text !== m.linkUrl && <>{text(m.text)} </>}
          <span style={{ textDecoration: "underline" }}>{m.linkUrl}</span>
        </div>
      );
      break;
    case "document":
      body = <div style={bubbleBase}>📄 {text(m.fileName || s.document)}</div>;
      break;
    default:
      body = <div style={bubbleBase}>{text(m.text)}</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: out ? "flex-end" : "flex-start", padding: "0 14px", marginTop: first ? doc.conversation.bubbleSpacing + (label ? 6 : 0) : 2, marginBottom: m.reactions.length ? 14 : 0 }}>
      {label && <div style={{ fontSize: 12, color: pal.meta, margin: out ? "0 4px 3px 0" : "0 0 3px 40px" }}>{label}</div>}
      {quoted && m.type !== "story-reply" && (
        <div style={{ margin: out ? "0 0 -8px 0" : "0 0 -8px 38px", maxWidth: 230, padding: "8px 12px 14px", borderRadius: 18, background: pal.quote, border: `1px solid ${pal.border}`, color: pal.meta, fontSize: 13.5, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
          {quoted.type === "text" ? text(quoted.text) : quoted.type === "image" ? s.photo : quoted.type === "audio" ? s.audio : quoted.type === "video" ? s.video : name(quoted.text)}
        </div>
      )}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, maxWidth: "78%", position: "relative" }}>
        {!out && (
          <div style={{ width: 28, flexShrink: 0 }}>{last && <Avatar mediaId={doc.contact.avatarMediaId} name={doc.contact.name || doc.contact.username} size={28} />}</div>
        )}
        <div style={{ position: "relative", minWidth: 0 }}>
          {body}
          {m.reactions.length > 0 && (
            <div style={{ position: "absolute", bottom: -16, [out ? "right" : "left"]: 8, background: pal.inBg, border: `2px solid ${pal.bg}`, borderRadius: 99, padding: "0 5px", fontSize: 13, display: "flex", alignItems: "center", gap: 1 }}>
              {Array.from(new Set(m.reactions)).slice(0, 3).join("")}
              {m.reactions.length > 1 && <span style={{ fontSize: 11, color: pal.meta, marginLeft: 2 }}>{m.reactions.length}</span>}
            </div>
          )}
        </div>
      </div>
      {showSeen && <div style={{ fontSize: 12, color: pal.meta, marginTop: m.reactions.length ? 18 : 4, marginRight: 4 }}>{s.seen}</div>}
    </div>
  );
}

export function InstagramMessages({ doc, pal, fill }: { doc: SocialProofDoc; pal: Pal; fill?: boolean }) {
  const ctx = useRender();
  const list = visibleMessages(doc, ctx.onlyIds);
  const lastOutIdx = (() => {
    for (let i = list.length - 1; i >= 0; i--) if (list[i].type !== "date" && list[i].type !== "system") return list[i].from === "me" ? i : -1;
    return -1;
  })();
  return (
    <div data-part="ig-messages" style={{ background: pal.bg, flex: fill ? 1 : undefined, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: doc.conversation.anchor === "bottom" ? "flex-end" : "flex-start", padding: "10px 0 14px", fontFamily: IOS_FONT }}>
      {list.map((m, i) => {
        if (m.type === "date" || m.type === "system") {
          if (m.type === "date" && !doc.conversation.showDateSeparators) return null;
          const label = m.type === "date" ? m.text || `${formatDateSeparator(m.date, doc.locale)} ${formatTime(m.time, doc.device.hour12, doc.locale)}` : ctx.text(m.text);
          return (
            <Selectable key={m.id} id={m.id} style={{ textAlign: "center", fontSize: 12, color: pal.meta, fontWeight: 500, margin: "14px 0 8px" }}>
              {label}
            </Selectable>
          );
        }
        const prev = list[i - 1];
        const next = list[i + 1];
        const isGroup = (x?: Message) => x && x.type !== "date" && x.type !== "system" && x.from === m.from && x.type !== "story-reply" && !x.replyToId;
        const first = !isGroup(prev) || m.type === "story-reply" || !!m.replyToId;
        const last = !isGroup(next);
        return (
          <Selectable key={m.id} id={m.id}>
            <InstagramMessageBubble m={m} pal={pal} first={first} last={last} showSeen={doc.conversation.showSeenIndicator && i === lastOutIdx} />
          </Selectable>
        );
      })}
    </div>
  );
}

export function InstagramDirectScreen({ doc }: { doc: SocialProofDoc }) {
  const pal = igPalette(doc.theme === "dark");
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, background: pal.bg }}>
      {doc.conversation.showHeader && <InstagramHeader doc={doc} pal={pal} />}
      <InstagramMessages doc={doc} pal={pal} fill />
      {doc.conversation.showComposer && <Composer doc={doc} pal={pal} />}
    </div>
  );
}
