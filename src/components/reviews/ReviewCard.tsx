"use client";

import type { SocialProofDoc } from "@/types";
import { Avatar, MediaSlot, useRender } from "@/components/preview/render-context";
import { IOS_FONT } from "@/components/device/DeviceRenderer";

function Stars({ rating, color, size = 18, empty }: { rating: number; color: string; size?: number; empty: string }) {
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        const gid = `g${i}-${Math.round(fill * 100)}`;
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            <defs>
              <linearGradient id={gid}>
                <stop offset={`${fill * 100}%`} stopColor={color} />
                <stop offset={`${fill * 100}%`} stopColor={empty} />
              </linearGradient>
            </defs>
            <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6L2.5 9.3l6.6-.8z" fill={`url(#${gid})`} />
          </svg>
        );
      })}
    </div>
  );
}

export function ReviewCard({ doc }: { doc: SocialProofDoc }) {
  const { text, name, s } = useRender();
  const r = doc.review;
  const dark = doc.theme === "dark";
  const c = dark
    ? { bg: "#1c1c1e", text: "#f5f5f7", meta: "#a1a1a6", border: "#2c2c2e", empty: "#3a3a3c" }
    : { bg: "#ffffff", text: "#1d1d1f", meta: "#6e6e73", border: "#e5e5ea", empty: "#e0e0e5" };
  const date = r.date ? new Date(`${r.date}T12:00:00`).toLocaleDateString(doc.locale, { day: "2-digit", month: "long", year: "numeric" }) : "";
  const fs = 15 * doc.conversation.fontScale;
  const author = name(r.authorName) || "Cliente";

  if (r.layout === "quote") {
    return (
      <div data-part="review" style={{ background: c.bg, color: c.text, borderRadius: 22, padding: "26px 24px", fontFamily: IOS_FONT, boxShadow: dark ? "0 0 0 1px #2c2c2e" : "0 10px 30px rgba(0,0,0,0.08)" }}>
        <div style={{ fontSize: 54, lineHeight: 0.6, color: r.accentColor, fontFamily: "Georgia, serif" }}>“</div>
        <div style={{ fontSize: fs + 3, lineHeight: 1.45, fontWeight: 500, whiteSpace: "pre-wrap", margin: "8px 0 18px" }}>{text(r.text)}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar mediaId={r.avatarMediaId} name={r.authorName} size={44} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{author}</div>
            <div style={{ fontSize: 13, color: c.meta }}>{[r.location, r.product].filter(Boolean).join(" · ")}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-part="review" style={{ background: c.bg, color: c.text, borderRadius: 20, padding: 20, fontFamily: IOS_FONT, boxShadow: dark ? "0 0 0 1px #2c2c2e" : "0 10px 30px rgba(0,0,0,0.08)", border: dark ? undefined : `1px solid ${c.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Avatar mediaId={r.avatarMediaId} name={r.authorName} size={46} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 15.5 }}>{author}</div>
          <div style={{ fontSize: 12.5, color: c.meta }}>{[r.location, date].filter(Boolean).join(" · ")}</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "14px 0 8px" }}>
        <Stars rating={r.rating} color={r.accentColor} empty={c.empty} />
        {r.verifiedPurchase && doc.mode === "authentic" && (
          <span style={{ fontSize: 12, color: "#1a8f3c", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 3 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden>
              <circle cx="12" cy="12" r="10" fill="#1a8f3c" />
              <path d="M7 12.5l3 3 7-7" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </svg>
            {s.verifiedPurchase}
          </span>
        )}
      </div>
      {r.title && <div style={{ fontWeight: 700, fontSize: fs + 2, marginBottom: 6 }}>{text(r.title)}</div>}
      <div style={{ fontSize: fs, lineHeight: 1.5, whiteSpace: "pre-wrap", wordBreak: "break-word", color: c.text }}>{text(r.text)}</div>
      {r.photoMediaId && (
        <div style={{ marginTop: 12 }}>
          <MediaSlot mediaId={r.photoMediaId} width="100%" height={r.layout === "long" ? 240 : 160} radius={12} label="" />
        </div>
      )}
      {r.product && <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${c.border}`, fontSize: 12.5, color: c.meta }}>{r.product}</div>}
    </div>
  );
}

export function ReviewScreen({ doc }: { doc: SocialProofDoc }) {
  const bg = doc.theme === "dark" ? "#000" : "#f2f2f7";
  return (
    <div style={{ flex: 1, background: bg, padding: "24px 16px", display: "flex", flexDirection: "column", justifyContent: doc.review.layout === "long" ? "flex-start" : "center" }}>
      <ReviewCard doc={doc} />
    </div>
  );
}
