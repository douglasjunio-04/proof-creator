"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Message, SocialProofDoc } from "@/types";
import { formatDateSeparator, formatDuration, formatTime } from "@/lib/i18n";
import { Avatar, MediaSlot, Selectable, useRender } from "@/components/preview/render-context";
import { IOS_FONT } from "@/components/device/DeviceRenderer";

export function waPalette(dark: boolean) {
  return dark
    ? { header: "#0b141a", headerBorder: "#222d34", wall: "#0b141a", inBg: "#202c33", outBg: "#005c4b", text: "#e9edef", meta: "#8696a0", outMeta: "#a6d1c9", chip: "#182229", chipText: "#8696a0", accent: "#0a84ff", tick: "#53bdeb", composer: "#0b141a", input: "#1f2c34", quoteIn: "#1d282f", quoteOut: "#025144", sys: "#182229", sysText: "#ffd279", doodle: "rgba(255,255,255,0.035)" }
    : { header: "#f6f6f6", headerBorder: "#d8d8d8", wall: "#efeae2", inBg: "#ffffff", outBg: "#d9fdd3", text: "#111b21", meta: "#667781", outMeta: "#667781", chip: "#ffffff", chipText: "#54656f", accent: "#007aff", tick: "#53bdeb", composer: "#f6f6f6", input: "#ffffff", quoteIn: "#f5f6f6", quoteOut: "#d1f4cc", sys: "#ffeecd", sysText: "#54656f", doodle: "rgba(0,0,0,0.035)" };
}

type Pal = ReturnType<typeof waPalette>;

function Ticks({ status, color, metaColor }: { status: Message["status"]; color: string; metaColor: string }) {
  if (status === "pending")
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="8" fill="none" stroke={metaColor} strokeWidth="2" />
        <path d="M12 7.5V12l3 2" fill="none" stroke={metaColor} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  const c = status === "read" ? color : metaColor;
  if (status === "sent")
    return (
      <svg width="14" height="11" viewBox="0 0 16 11" aria-hidden>
        <path d="M1.5 6 5 9.5 11.5 1.5" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg width="17" height="11" viewBox="0 0 18 11" aria-hidden>
      <path d="M1 6l3.5 3.5L11 1.5M7.6 8.6l.9.9L15 1.5" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function wallpaperStyle(doc: SocialProofDoc, pal: Pal, mediaUrl: (id: string | null) => string | null): CSSProperties {
  const c = doc.conversation;
  if (c.wallpaper === "none") return { background: doc.theme === "dark" ? "#000" : "#fff" };
  if (c.wallpaper === "solid") return { background: c.wallpaperColor };
  if (c.wallpaper === "image") {
    const url = mediaUrl(c.wallpaperMediaId);
    if (url) return { backgroundColor: pal.wall, backgroundImage: `url(${url})`, backgroundSize: "cover", backgroundPosition: "center" };
  }
  // padrão: cor do WhatsApp com textura discreta em SVG
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'><g fill='none' stroke='${pal.doodle}' stroke-width='1.6'><circle cx='14' cy='16' r='6'/><path d='M50 10l8 8-8 8-8-8z'/><path d='M12 56c6-6 14-6 20 0'/><rect x='52' y='50' width='14' height='12' rx='3'/><path d='M36 34l4 6 4-6'/></g></svg>`;
  return { backgroundColor: c.wallpaperColor && doc.theme === "light" ? c.wallpaperColor : pal.wall, backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: "80px 80px" };
}

export function WhatsAppHeader({ doc, pal }: { doc: SocialProofDoc; pal: Pal }) {
  const { name, s } = useRender();
  const c = doc.contact;
  const conv = doc.conversation;
  return (
    <div data-part="wa-header" style={{ background: pal.header, borderBottom: `0.5px solid ${pal.headerBorder}`, display: "flex", alignItems: "center", padding: "4px 12px 8px 6px", gap: 8, flexShrink: 0 }}>
      <div style={{ display: "flex", alignItems: "center", color: pal.accent, gap: 2 }}>
        <svg width="13" height="22" viewBox="0 0 13 22" aria-hidden>
          <path d="M11 2 2 11l9 9" fill="none" stroke={pal.accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {conv.unreadCount > 0 && <span style={{ fontSize: 17 }}>{conv.unreadCount}</span>}
      </div>
      <Avatar mediaId={c.avatarMediaId} name={c.name} size={36} />
      <div style={{ flex: 1, minWidth: 0, lineHeight: 1.15 }}>
        {c.showName && <div style={{ fontSize: 16.5, fontWeight: 600, color: pal.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name(c.name) || "Contato"}</div>}
        {c.status && <div style={{ fontSize: 12.5, color: pal.meta, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.status === "online" ? s.online : c.status}</div>}
      </div>
      {conv.showVideoIcon && (
        <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden>
          <rect x="1.5" y="2.5" width="17" height="15" rx="4" fill="none" stroke={pal.accent} strokeWidth="2" />
          <path d="M19 8l6.5-4v12L19 12z" fill="none" stroke={pal.accent} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      )}
      {conv.showCallIcons && (
        <svg width="22" height="22" viewBox="0 0 24 24" style={{ marginLeft: 14 }} aria-hidden>
          <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="none" stroke={pal.accent} strokeWidth="1.9" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

export function WhatsAppComposer({ doc, pal }: { doc: SocialProofDoc; pal: Pal }) {
  const { s } = useRender();
  return (
    <div data-part="wa-composer" style={{ background: pal.composer, display: "flex", alignItems: "center", gap: 10, padding: `7px 12px ${doc.device.homeIndicator ? 30 : 8}px`, flexShrink: 0 }}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <path d="M12 4v16M4 12h16" stroke={pal.accent} strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div style={{ flex: 1, height: 34, borderRadius: 18, background: pal.input, border: `0.5px solid ${pal.headerBorder}`, display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "0 10px", color: pal.meta, fontSize: 15 }}>
        <span style={{ flex: 1, opacity: 0 }}>{s.message}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke={pal.accent} strokeWidth="1.7" />
          <circle cx="8.5" cy="9" r="1.2" fill={pal.accent} />
          <circle cx="15.5" cy="9" r="1.2" fill={pal.accent} />
          <path d="M8 14c2 2.2 6 2.2 8 0" fill="none" stroke={pal.accent} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </div>
      <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden>
        <path d="M3 7a2 2 0 0 1 2-2h2.5l1.6-2h5.8l1.6 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="none" stroke={pal.accent} strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3.6" fill="none" stroke={pal.accent} strokeWidth="1.8" />
      </svg>
      <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden>
        <rect x="6" y="2" width="8" height="13" rx="4" fill="none" stroke={pal.accent} strokeWidth="1.8" />
        <path d="M2.5 11a7.5 7.5 0 0 0 15 0M10 18.5V22" fill="none" stroke={pal.accent} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Tail({ side, color }: { side: "left" | "right"; color: string }) {
  // Cauda iOS: canto inferior
  const style: CSSProperties = side === "right" ? { position: "absolute", right: -6, bottom: 0 } : { position: "absolute", left: -6, bottom: 0, transform: "scaleX(-1)" };
  return (
    <svg width="12" height="16" viewBox="0 0 12 16" style={style} aria-hidden>
      <path d="M0 0v16h12C6 15.5 1.5 11 0 0z" fill={color} />
    </svg>
  );
}

function Waveform({ seed, color, played }: { seed: string; color: string; played: string }) {
  const bars = Array.from({ length: 34 }, (_, i) => {
    const code = seed.charCodeAt(i % seed.length) || 7;
    return 4 + ((code * (i + 3)) % 17);
  });
  return (
    <svg width="150" height="26" viewBox="0 0 150 26" aria-hidden>
      {bars.map((h, i) => (
        <rect key={i} x={i * 4.4} y={13 - h / 2} width="2.4" height={h} rx="1.2" fill={i < 3 ? played : color} />
      ))}
    </svg>
  );
}

function MetaLine({ m, pal, out, overlay }: { m: Message; pal: Pal; out: boolean; overlay?: boolean }) {
  const { doc, s } = useRender();
  const color = overlay ? "#fff" : out ? pal.outMeta : pal.meta;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, color, whiteSpace: "nowrap" }}>
      {m.edited && <span>{s.edited}</span>}
      <span>{formatTime(m.time, doc.device.hour12, doc.locale)}</span>
      {out && <Ticks status={m.status} color={overlay ? "#fff" : pal.tick} metaColor={color} />}
    </span>
  );
}

function Quote({ m, pal, out }: { m: Message; pal: Pal; out: boolean }) {
  const { doc, text, name, s } = useRender();
  const q = doc.messages.find((x) => x.id === m.replyToId);
  if (!q) return null;
  const who = q.from === "me" ? s.you : name(doc.contact.name) || "Contato";
  const label = q.type === "text" || q.type === "link" ? text(q.text) : q.type === "image" ? `📷 ${s.photo}` : q.type === "audio" ? `🎤 ${s.audio}` : q.type === "video" ? `🎥 ${s.video}` : `📄 ${q.fileName || s.document}`;
  return (
    <div style={{ background: out ? pal.quoteOut : pal.quoteIn, borderRadius: 6, borderLeft: `4px solid ${q.from === "me" ? "#06cf9c" : "#a791ff"}`, padding: "5px 8px", marginBottom: 4, fontSize: 13.5, maxHeight: 64, overflow: "hidden" }}>
      <div style={{ color: q.from === "me" ? "#06cf9c" : "#a791ff", fontWeight: 600, fontSize: 13 }}>{who}</div>
      <div style={{ color: pal.meta, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{label}</div>
    </div>
  );
}

export function WhatsAppMessageBubble({ m, pal, tail, groupStart }: { m: Message; pal: Pal; tail: boolean; groupStart: boolean }) {
  const { text, doc, s, media } = useRender();
  const out = m.from === "me";
  const bg = out ? pal.outBg : pal.inBg;
  const fs = 16 * doc.conversation.fontScale;
  const timeSpacer = <span style={{ display: "inline-block", width: (out ? 70 : 50) + (m.edited ? 44 : 0), height: 1 }} />;
  const isMediaOnly = (m.type === "image" || m.type === "video") && !m.text;
  const padding = m.type === "image" || m.type === "video" ? 3 : "6px 8px 7px 9px";

  let content: ReactNode;
  switch (m.type) {
    case "image":
    case "video": {
      const item = m.mediaId ? media[m.mediaId] : undefined;
      const h = item && item.width ? Math.round(Math.min(360, Math.max(140, (262 * item.height) / item.width))) : 220;
      content = (
        <div style={{ position: "relative" }}>
          <MediaSlot mediaId={m.mediaId} width={262} height={h} radius={9} label={m.type === "image" ? s.photo : s.video} />
          {m.type === "video" && (
            <>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 52, height: 52, borderRadius: 99, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
                    <path d="M7 4v16l13-8z" fill="#fff" />
                  </svg>
                </div>
              </div>
              <div style={{ position: "absolute", left: 8, bottom: 6, color: "#fff", fontSize: 11.5, textShadow: "0 1px 2px rgba(0,0,0,.6)" }}>🎥 {formatDuration(m.duration || 0)}</div>
            </>
          )}
          {isMediaOnly && (
            <div style={{ position: "absolute", right: 7, bottom: 5, background: "linear-gradient(transparent, rgba(0,0,0,0.35))", borderRadius: 8, padding: "2px 4px" }}>
              <MetaLine m={m} pal={pal} out={out} overlay />
            </div>
          )}
          {m.text && (
            <div style={{ padding: "5px 6px 2px", fontSize: fs, color: pal.text, whiteSpace: "pre-wrap", wordBreak: "break-word", position: "relative" }}>
              {text(m.text)}
              {timeSpacer}
            </div>
          )}
        </div>
      );
      break;
    }
    case "audio":
      content = (
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "2px 0 8px", width: 262 }}>
          {!out && (
            <div style={{ position: "relative" }}>
              <Avatar mediaId={doc.contact.avatarMediaId} name={doc.contact.name} size={44} />
              <svg width="18" height="18" viewBox="0 0 24 24" style={{ position: "absolute", right: -4, bottom: -2 }} aria-hidden>
                <circle cx="12" cy="12" r="11" fill={bg} />
                <rect x="9" y="4" width="6" height="10" rx="3" fill="#06cf9c" />
                <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3" stroke="#06cf9c" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              </svg>
            </div>
          )}
          <svg width="22" height="26" viewBox="0 0 24 24" aria-hidden>
            <path d="M6 3.5v17l14-8.5z" fill={pal.meta} />
          </svg>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Waveform seed={m.id} color={out ? "#8eb8ad" : "#b5bcc0"} played="#06cf9c" />
            <span style={{ fontSize: 11, color: out ? pal.outMeta : pal.meta }}>{formatDuration(m.duration || 0)}</span>
          </div>
          {out && <Avatar mediaId={null} name="" size={44} />}
        </div>
      );
      break;
    case "document": {
      const ext = (m.fileName.split(".").pop() || "PDF").toUpperCase().slice(0, 4);
      content = (
        <div style={{ width: 262 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", background: out ? pal.quoteOut : pal.quoteIn, borderRadius: 8, padding: "10px 10px" }}>
            <div style={{ width: 30, height: 38, borderRadius: 4, background: ext === "PDF" ? "#e5252a" : "#2f6fde", color: "#fff", fontSize: 9, fontWeight: 700, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 4 }}>{ext}</div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 15, color: pal.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{text(m.fileName || "documento.pdf")}</div>
              <div style={{ fontSize: 12, color: pal.meta }}>
                {[m.pages ? s.page(m.pages) : "", ext, m.fileSize].filter(Boolean).join(" · ")}
              </div>
            </div>
          </div>
          {m.text && <div style={{ fontSize: fs, color: pal.text, padding: "5px 2px 0", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{text(m.text)}{timeSpacer}</div>}
          {!m.text && <div style={{ height: 14 }} />}
        </div>
      );
      break;
    }
    case "link": {
      let domain = "";
      try {
        domain = m.linkUrl ? new URL(m.linkUrl).hostname.replace(/^www\./, "") : "";
      } catch {
        domain = m.linkUrl;
      }
      content = (
        <div style={{ maxWidth: 280 }}>
          {(m.linkTitle || m.mediaId) && (
            <div style={{ background: out ? pal.quoteOut : pal.quoteIn, borderRadius: 7, overflow: "hidden", marginBottom: 5 }}>
              {m.mediaId && <MediaSlot mediaId={m.mediaId} width="100%" height={140} label="" />}
              <div style={{ padding: "6px 9px" }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: pal.text }}>{text(m.linkTitle)}</div>
                {m.linkDescription && <div style={{ fontSize: 12.5, color: pal.meta, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{text(m.linkDescription)}</div>}
                {domain && <div style={{ fontSize: 12, color: pal.meta, marginTop: 2 }}>{domain}</div>}
              </div>
            </div>
          )}
          <div style={{ fontSize: fs, color: pal.text, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {m.text && m.text !== m.linkUrl && <>{text(m.text)} </>}
            <span style={{ color: "#027eb5", textDecoration: "underline" }}>{m.linkUrl}</span>
            {timeSpacer}
          </div>
        </div>
      );
      break;
    }
    default:
      content = (
        <div style={{ fontSize: fs, lineHeight: 1.3, color: pal.text, whiteSpace: "pre-wrap", wordBreak: "break-word", overflowWrap: "anywhere" }}>
          {text(m.text)}
          {timeSpacer}
        </div>
      );
  }

  return (
    <div style={{ display: "flex", justifyContent: out ? "flex-end" : "flex-start", padding: "0 16px", marginTop: groupStart ? doc.conversation.bubbleSpacing : 2, marginBottom: m.reactions.length ? 16 : 0 }}>
      <div style={{ position: "relative", maxWidth: "80%", background: bg, borderRadius: 9, borderBottomRightRadius: out && tail ? 0 : 9, borderBottomLeftRadius: !out && tail ? 0 : 9, padding, boxShadow: doc.theme === "light" ? "0 1px 0.5px rgba(11,20,26,.13)" : "none" }}>
        {tail && <Tail side={out ? "right" : "left"} color={bg} />}
        {m.forwarded && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, color: pal.meta, fontStyle: "italic", marginBottom: 2, padding: m.type === "image" || m.type === "video" ? "3px 6px 0" : 0 }}>
            <svg width="14" height="12" viewBox="0 0 24 20" aria-hidden>
              <path d="M14 2l8 7-8 7v-4.5C8 11.5 4.5 13.5 2 18c.8-6.5 4.5-11 12-12z" fill={pal.meta} />
            </svg>
            {s.forwarded}
          </div>
        )}
        <Quote m={m} pal={pal} out={out} />
        {content}
        {!isMediaOnly && (
          <div style={{ position: "absolute", right: 8, bottom: 4 }}>
            <MetaLine m={m} pal={pal} out={out} />
          </div>
        )}
        {m.reactions.length > 0 && (
          <div style={{ position: "absolute", bottom: -17, [out ? "right" : "left"]: 10, background: doc.theme === "dark" ? "#202c33" : "#fff", borderRadius: 99, padding: "1px 6px", fontSize: 14, display: "flex", gap: 1, alignItems: "center", boxShadow: "0 1px 2px rgba(0,0,0,.18)", border: `1px solid ${doc.theme === "dark" ? "#0b141a" : "#f0f0f0"}` }}>
            {Array.from(new Set(m.reactions)).slice(0, 3).join("")}
            {m.reactions.length > 1 && <span style={{ fontSize: 11, color: pal.meta, marginLeft: 2 }}>{m.reactions.length}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

export function visibleMessages(doc: SocialProofDoc, onlyIds?: string[] | null) {
  return doc.messages.filter((m) => !m.hidden && (!onlyIds || onlyIds.includes(m.id)));
}

export function WhatsAppMessages({ doc, pal, fill }: { doc: SocialProofDoc; pal: Pal; fill?: boolean }) {
  const ctx = useRender();
  const list = visibleMessages(doc, ctx.onlyIds);
  const bottom = doc.conversation.anchor === "bottom";
  return (
    <div
      data-part="wa-messages"
      style={{ ...wallpaperStyle(doc, pal, ctx.mediaUrl), flex: fill ? 1 : undefined, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: bottom ? "flex-end" : "flex-start", padding: "8px 0 14px", fontFamily: IOS_FONT }}
    >
      {list.map((m, i) => {
        if (m.type === "date") {
          if (!doc.conversation.showDateSeparators) return null;
          return (
            <Selectable key={m.id} id={m.id} style={{ display: "flex", justifyContent: "center", margin: "10px 0 6px" }}>
              <span style={{ background: pal.chip, color: pal.chipText, fontSize: 12.5, fontWeight: 500, padding: "5px 12px", borderRadius: 8, boxShadow: doc.theme === "light" ? "0 1px 0.5px rgba(11,20,26,.1)" : "none" }}>
                {m.text || formatDateSeparator(m.date, doc.locale)}
              </span>
            </Selectable>
          );
        }
        if (m.type === "system") {
          return (
            <Selectable key={m.id} id={m.id} style={{ display: "flex", justifyContent: "center", margin: "8px 30px" }}>
              <span style={{ background: pal.sys, color: pal.sysText, fontSize: 12.5, padding: "6px 10px", borderRadius: 8, textAlign: "center", lineHeight: 1.3 }}>{ctx.text(m.text || ctx.s.encryption)}</span>
            </Selectable>
          );
        }
        const prev = list[i - 1];
        const next = list[i + 1];
        const sameAsPrev = prev && prev.type !== "date" && prev.type !== "system" && prev.from === m.from;
        const sameAsNext = next && next.type !== "date" && next.type !== "system" && next.from === m.from;
        return (
          <Selectable key={m.id} id={m.id}>
            <WhatsAppMessageBubble m={m} pal={pal} tail={!sameAsNext} groupStart={!sameAsPrev} />
          </Selectable>
        );
      })}
    </div>
  );
}

/** Tela completa do WhatsApp (conteúdo dentro do DeviceRenderer). */
export function WhatsAppScreen({ doc }: { doc: SocialProofDoc }) {
  const pal = waPalette(doc.theme === "dark");
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      {doc.conversation.showHeader && <WhatsAppHeader doc={doc} pal={pal} />}
      <WhatsAppMessages doc={doc} pal={pal} fill />
      {doc.conversation.showComposer && <WhatsAppComposer doc={doc} pal={pal} />}
    </div>
  );
}
