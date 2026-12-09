"use client";

import type { MediaItem, SocialProofDoc, ExportScope } from "@/types";
import { DeviceRenderer } from "@/components/device/DeviceRenderer";
import { getDevice } from "@/lib/devices";
import { WhatsAppMessages, WhatsAppScreen, waPalette } from "@/components/whatsapp/WhatsApp";
import { InstagramDirectScreen, InstagramMessages, igPalette } from "@/components/instagram/InstagramDirect";
import { CommentsList, InstagramCommentsScreen } from "@/components/comments/InstagramComments";
import { ReviewCard, ReviewScreen } from "@/components/reviews/ReviewCard";
import { RenderProvider, makeCtx, type RenderCtx } from "./render-context";

function screenColors(doc: SocialProofDoc) {
  const dark = doc.theme === "dark";
  switch (doc.platform) {
    case "whatsapp": {
      const p = waPalette(dark);
      return { screen: p.wall, status: doc.conversation.showHeader ? p.header : p.wall };
    }
    case "instagram-dm":
      return { screen: igPalette(dark).bg, status: igPalette(dark).bg };
    case "instagram-comments":
      return doc.conversation.commentsLayout === "sheet" ? { screen: "#000", status: "#000" } : { screen: dark ? "#000" : doc.conversation.commentsLayout === "cards" ? "#f2f2f7" : "#fff", status: dark ? "#000" : doc.conversation.commentsLayout === "cards" ? "#f2f2f7" : "#fff" };
    case "review":
      return { screen: dark ? "#000" : "#f2f2f7", status: dark ? "#000" : "#f2f2f7" };
  }
}

function PlatformScreen({ doc }: { doc: SocialProofDoc }) {
  switch (doc.platform) {
    case "whatsapp":
      return <WhatsAppScreen doc={doc} />;
    case "instagram-dm":
      return <InstagramDirectScreen doc={doc} />;
    case "instagram-comments":
      return <InstagramCommentsScreen doc={doc} />;
    case "review":
      return <ReviewScreen doc={doc} />;
  }
}

function Inner({ doc, scope, withFrame }: { doc: SocialProofDoc; scope: ExportScope; withFrame: boolean }) {
  const spec = getDevice(doc.device.model);
  const dark = doc.theme === "dark";
  if (scope === "screen") {
    const c = screenColors(doc);
    // A barra de status do iPhone usa contraste com o fundo do app.
    const device = { ...doc.device, appearance: doc.platform === "instagram-comments" && doc.conversation.commentsLayout === "sheet" ? ("dark" as const) : doc.device.appearance };
    return (
      <DeviceRenderer device={device} withFrame={withFrame} screenBackground={c.screen} statusBackground={c.status}>
        <PlatformScreen doc={doc} />
      </DeviceRenderer>
    );
  }
  if (scope === "comments" || doc.platform === "instagram-comments") {
    return (
      <div style={{ width: spec.width, background: dark ? "#000" : "#fff", borderRadius: 16, overflow: "hidden" }}>
        <CommentsList doc={doc} standalone />
      </div>
    );
  }
  if (doc.platform === "review") {
    return (
      <div style={{ width: spec.width, padding: 16 }}>
        <ReviewCard doc={doc} />
      </div>
    );
  }
  // conversa / mensagens selecionadas
  return (
    <div style={{ width: spec.width, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {doc.platform === "whatsapp" ? <WhatsAppMessages doc={doc} pal={waPalette(dark)} /> : <InstagramMessages doc={doc} pal={igPalette(dark)} />}
      <div style={{ background: doc.platform === "whatsapp" ? waPalette(dark).wall : igPalette(dark).bg }}>
      </div>
    </div>
  );
}

export function Composition({
  doc,
  media,
  scope = "screen",
  withFrame,
  ctx,
}: {
  doc: SocialProofDoc;
  media: Record<string, MediaItem>;
  scope?: ExportScope;
  withFrame?: boolean;
  ctx?: Partial<RenderCtx>;
}) {
  const value = makeCtx(doc, media, { ...ctx, onlyIds: scope === "selected" ? ctx?.onlyIds ?? [] : null });
  return (
    <RenderProvider value={value}>
      <Inner doc={doc} scope={scope} withFrame={withFrame ?? doc.device.showFrame} />
    </RenderProvider>
  );
}
