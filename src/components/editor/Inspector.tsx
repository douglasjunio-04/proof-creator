"use client";

import { useState } from "react";
import { Layers, Palette, Smartphone, ShieldCheck, Download, BookmarkPlus } from "lucide-react";
import { useActiveDoc, useApp } from "@/stores/app-store";
import { Button, Section, Tabs, Input } from "@/components/ui";
import { MessageEditor } from "@/components/messages/MessageEditor";
import { CommentsEditor } from "@/components/comments/CommentsEditor";
import { ReviewEditor } from "@/components/reviews/ReviewEditor";
import { ContactPanel, ConversationPanel, DeviceSettingsPanel } from "./SettingsPanels";
import { AuthenticityPanel } from "@/features/authenticity/AuthenticityPanel";
import { ExportSettingsForm } from "@/components/export/ExportDialog";

type Tab = "content" | "style" | "device" | "auth" | "export";

export function Inspector() {
  const doc = useActiveDoc();
  const [tab, setTab] = useState<Tab>("content");
  const { setExportOpen, saveAsTemplate, toast } = useApp.getState();
  const [tplName, setTplName] = useState("");
  if (!doc) return null;
  const contentTitle = doc.platform === "instagram-comments" ? "Comentários" : doc.platform === "review" ? "Avaliação" : "Mensagens";

  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-panel">
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "content", label: "Conteúdo", icon: <Layers className="h-3.5 w-3.5" /> },
          { value: "style", label: "Visual", icon: <Palette className="h-3.5 w-3.5" /> },
          { value: "device", label: "Aparelho", icon: <Smartphone className="h-3.5 w-3.5" /> },
          { value: "auth", label: doc.mode === "authentic" ? "Origem" : "Dados", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
          { value: "export", label: "", icon: <Download className="h-3.5 w-3.5" /> },
        ]}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "content" && (
          <>
            {doc.platform !== "review" && <ContactPanel doc={doc} />}
            <Section title={contentTitle}>
              {doc.platform === "instagram-comments" ? <CommentsEditor doc={doc} /> : doc.platform === "review" ? <ReviewEditor doc={doc} /> : <MessageEditor doc={doc} />}
            </Section>
          </>
        )}
        {tab === "style" && (
          <>
            <ConversationPanel doc={doc} />
            <Section title="Salvar como template" icon={<BookmarkPlus className="h-3.5 w-3.5" />} defaultOpen={false}>
              <div className="text-[11.5px] leading-snug text-dim">
                Guarda plataforma, aparelho, tema, visual, exportação, privacidade e estrutura.{doc.mode === "authentic" ? " Textos e fotos do depoimento autêntico não são copiados." : ""}
              </div>
              <Input value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Nome do template" />
              <Button
                size="sm"
                variant="secondary"
                disabled={!tplName.trim()}
                onClick={() => {
                  saveAsTemplate(tplName.trim());
                  setTplName("");
                  toast("Template salvo.", "success");
                }}
              >
                Salvar template
              </Button>
            </Section>
          </>
        )}
        {tab === "device" && <DeviceSettingsPanel doc={doc} />}
        {tab === "auth" && <AuthenticityPanel doc={doc} />}
        {tab === "export" && (
          <Section title="Configurações de exportação" icon={<Download className="h-3.5 w-3.5" />}>
            <ExportSettingsForm doc={doc} compact />
            <Button variant="primary" className="w-full" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" /> Exportar…
            </Button>
          </Section>
        )}
      </div>
    </aside>
  );
}
