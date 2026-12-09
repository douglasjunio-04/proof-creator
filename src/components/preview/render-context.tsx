"use client";

import { createContext, useContext, type CSSProperties } from "react";
import type { MediaItem, SocialProofDoc } from "@/types";
import { getStrings, type RenderStrings } from "@/lib/i18n";
import { displayName, initialsOf, sanitizeText } from "@/lib/privacy";
import { IOS_FONT } from "@/components/device/DeviceRenderer";

export interface RenderCtx {
  doc: SocialProofDoc;
  media: Record<string, MediaItem>;
  s: RenderStrings;
  /** editor: permite clicar nas mensagens para selecionar */
  interactive: boolean;
  selectedIds: string[];
  onSelect?: (id: string, e: React.MouseEvent) => void;
  /** exportação "apenas mensagens selecionadas" */
  onlyIds?: string[] | null;
}

const Ctx = createContext<RenderCtx | null>(null);
export const RenderProvider = Ctx.Provider;

export function useRender(): RenderCtx & {
  text: (t: string) => string;
  name: (n: string) => string;
  mediaUrl: (id: string | null) => string | null;
} {
  const c = useContext(Ctx);
  if (!c) throw new Error("RenderProvider ausente");
  return {
    ...c,
    text: (t) => sanitizeText(t, c.doc.privacy),
    name: (n) => displayName(n, c.doc.privacy),
    mediaUrl: (id) => (id ? c.media[id]?.dataUrl ?? null : null),
  };
}

export function makeCtx(doc: SocialProofDoc, media: Record<string, MediaItem>, extra: Partial<RenderCtx> = {}): RenderCtx {
  return { doc, media, s: getStrings(doc.locale), interactive: false, selectedIds: [], ...extra };
}

const AVATAR_COLORS = ["#25d366", "#34b7f1", "#ff8a65", "#ba68c8", "#4db6ac", "#f06292", "#7986cb", "#ffb74d"];

export function Avatar({ mediaId, name, size, blur, ring }: { mediaId: string | null; name: string; size: number; blur?: boolean; ring?: string }) {
  const { mediaUrl, doc } = useRender();
  const url = mediaUrl(mediaId);
  const shouldBlur = blur ?? doc.privacy.blurAvatars;
  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: "50%",
    overflow: "hidden",
    flexShrink: 0,
    position: "relative",
    boxShadow: ring ? `0 0 0 2px ${ring}` : undefined,
  };
  if (url) {
    return (
      <div style={style}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", filter: shouldBlur ? `blur(${Math.max(3, size / 6)}px)` : undefined, transform: shouldBlur ? "scale(1.3)" : undefined }} />
      </div>
    );
  }
  const ini = doc.privacy.anonymizeNames ? "" : initialsOf(name);
  const color = AVATAR_COLORS[Array.from(name).reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <div style={{ ...style, background: ini && ini !== "?" ? color : "#c4c9cf", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 600, fontSize: size * 0.4, fontFamily: IOS_FONT }}>
      {ini && ini !== "?" ? (
        ini
      ) : (
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="8.5" r="4.5" fill="#fff" />
          <path d="M3.5 21.5c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7z" fill="#fff" />
        </svg>
      )}
    </div>
  );
}

/** Espaço de mídia sem imagem definida (campo a preencher). */
export function MediaSlot({ mediaId, width, height, radius = 0, label, fit = "cover" }: { mediaId: string | null; width: number | string; height: number; radius?: number; label: string; fit?: "cover" | "contain" }) {
  const { mediaUrl } = useRender();
  const url = mediaUrl(mediaId);
  if (url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" style={{ width, height, objectFit: fit, borderRadius: radius, display: "block" }} />;
  return (
    <div style={{ width, height, borderRadius: radius, background: "repeating-linear-gradient(45deg,#cfd4da,#cfd4da 10px,#d8dce1 10px,#d8dce1 20px)", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280", fontSize: 13, fontWeight: 500 }}>
      {label}
    </div>
  );
}

/** Selo obrigatório de simulação. Não pode ser desativado em documentos demonstrativos. */
export function DemoBadge({ position = "bottom", bottom = 96 }: { position?: "bottom" | "inline"; bottom?: number }) {
  const { doc, s } = useRender();
  if (doc.mode !== "demo") return null;
  const badge = (
    <div
      data-demo-badge="true"
      style={{ background: "rgba(40,40,44,0.86)", color: "#fff", fontFamily: IOS_FONT, fontSize: 12, fontWeight: 700, letterSpacing: 0.6, padding: "7px 12px", borderRadius: 8, textAlign: "center", boxShadow: "0 2px 10px rgba(0,0,0,0.25)", whiteSpace: "nowrap" }}
    >
      {s.demoLabel}
    </div>
  );
  if (position === "inline") return <div style={{ display: "flex", justifyContent: "center", padding: "10px 0" }}>{badge}</div>;
  return <div style={{ position: "absolute", left: 0, right: 0, bottom, display: "flex", justifyContent: "center", zIndex: 40, pointerEvents: "none" }}>{badge}</div>;
}

/** Wrapper clicável usado no editor para selecionar elementos. */
export function Selectable({ id, children, style }: { id: string; children: React.ReactNode; style?: CSSProperties }) {
  const { interactive, selectedIds, onSelect } = useRender();
  const selected = interactive && selectedIds.includes(id);
  if (!interactive) return <div style={style}>{children}</div>;
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(id, e);
      }}
      style={{ ...style, cursor: "pointer", outline: selected ? "2px solid #8b5cf6" : undefined, outlineOffset: 2, borderRadius: 8 }}
      data-editor-only={selected ? "selection" : undefined}
    >
      {children}
    </div>
  );
}
