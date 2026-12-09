"use client";

import type { Review, SocialProofDoc } from "@/types";
import { useApp } from "@/stores/app-store";
import { ColorInput, Field, Input, Segmented, Slider, Textarea, Toggle } from "@/components/ui";
import { MediaField } from "@/features/media/MediaPicker";

export function ReviewEditor({ doc }: { doc: SocialProofDoc }) {
  const updateDoc = useApp((s) => s.updateDoc);
  const r = doc.review;
  const set = (p: Partial<Review>) => updateDoc((d) => void Object.assign(d.review, p), `review:${Object.keys(p).join(",")}`);
  return (
    <div className="space-y-3">
      <Field label="Layout">
        <Segmented
          value={r.layout}
          onChange={(v) => set({ layout: v })}
          options={[
            { value: "card", label: "Card" },
            { value: "long", label: "Longo" },
            { value: "quote", label: "Citação" },
          ]}
        />
      </Field>
      <Field label="Foto do autor">
        <MediaField value={r.avatarMediaId} onChange={(id) => set({ avatarMediaId: id })} round kind="avatar" />
      </Field>
      <Field label="Nome do autor">
        <Input value={r.authorName} onChange={(e) => set({ authorName: e.target.value })} />
      </Field>
      <Field label="Localização">
        <Input value={r.location} onChange={(e) => set({ location: e.target.value })} placeholder="Cidade, país" />
      </Field>
      <Field label={`Avaliação: ${r.rating.toFixed(1)} estrelas`}>
        <Slider value={r.rating} min={0} max={5} step={0.5} onChange={(v) => set({ rating: v })} />
      </Field>
      <Field label="Título">
        <Input value={r.title} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Depoimento">
        <Textarea value={r.text} rows={6} onChange={(e) => set({ text: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Data">
          <Input type="date" value={r.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <Field label="Produto">
          <Input value={r.product} onChange={(e) => set({ product: e.target.value })} />
        </Field>
      </div>
      <Field label="Foto anexada (opcional)">
        <MediaField value={r.photoMediaId} onChange={(id) => set({ photoMediaId: id })} />
      </Field>
      <Toggle
        label="Compra verificada"
        checked={r.verifiedPurchase}
        onChange={(v) => set({ verifiedPurchase: v })}
        disabled={doc.mode === "demo"}
        hint={doc.mode === "demo" ? "Indisponível em simulações: só depoimentos autênticos podem exibir compra verificada." : undefined}
      />
      <Field label="Cor de destaque">
        <ColorInput value={r.accentColor} onChange={(v) => set({ accentColor: v })} />
      </Field>
    </div>
  );
}
