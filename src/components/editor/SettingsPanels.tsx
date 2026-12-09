"use client";

import { useState } from "react";
import type { ConnectionType, ConversationSettings, Contact, DeviceSettings, Locale, SocialProofDoc } from "@/types";
import { useApp } from "@/stores/app-store";
import { ColorInput, Field, Input, Segmented, Select, Slider, Toggle, Section, Button } from "@/components/ui";
import { MediaField } from "@/features/media/MediaPicker";
import { LOCALE_LABELS } from "@/lib/i18n";
import { Smartphone, Battery, Wifi, Palette, User, MessageSquare, Languages } from "lucide-react";

export function DeviceSettingsPanel({ doc }: { doc: SocialProofDoc }) {
  const updateDoc = useApp((s) => s.updateDoc);
  const project = useApp((s) => s.projects[doc.projectId]);
  const updateProject = useApp((s) => s.updateProject);
  const toast = useApp((s) => s.toast);
  const d = doc.device;
  const set = (p: Partial<DeviceSettings>) => updateDoc((x) => void Object.assign(x.device, p), `device:${Object.keys(p).join(",")}`);
  return (
    <div>
      <Section title="Barra de status" icon={<Smartphone className="h-3.5 w-3.5" />}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Horário">
            <Input type="time" value={/^\d:/.test(d.time) ? `0${d.time}` : d.time} onChange={(e) => set({ time: e.target.value })} />
          </Field>
          <Field label="Formato">
            <Segmented
              size="sm"
              value={d.hour12 ? "12" : "24"}
              onChange={(v) => set({ hour12: v === "12" })}
              options={[
                { value: "24", label: "24 h" },
                { value: "12", label: "12 h" },
              ]}
            />
          </Field>
        </div>
        <Field label="Aparência da barra">
          <Segmented
            size="sm"
            value={d.appearance}
            onChange={(v) => set({ appearance: v })}
            options={[
              { value: "light", label: "Ícones escuros" },
              { value: "dark", label: "Ícones claros" },
            ]}
          />
        </Field>
        <Toggle label="Localização em uso" checked={d.showLocation} onChange={(v) => set({ showLocation: v })} />
        <Toggle label="Foco / Não perturbe" checked={d.showFocus} onChange={(v) => set({ showFocus: v })} />
        <Field label="Cor de fundo da barra">
          <ColorInput value={d.statusBarColor} onChange={(v) => set({ statusBarColor: v })} allowEmpty />
        </Field>
        <Field label="Cor dos ícones">
          <ColorInput value={d.iconColor} onChange={(v) => set({ iconColor: v })} allowEmpty />
        </Field>
      </Section>
      <Section title="Bateria" icon={<Battery className="h-3.5 w-3.5" />}>
        <Field label="Nível">
          <Slider value={d.battery} min={1} max={100} onChange={(v) => set({ battery: v })} suffix="%" />
        </Field>
        <Toggle label="Mostrar percentual" checked={d.showBatteryPercent} onChange={(v) => set({ showBatteryPercent: v })} />
        <Toggle label="Carregando" checked={d.charging} onChange={(v) => set({ charging: v, lowPower: v ? false : d.lowPower })} />
        <Toggle label="Modo pouca energia" checked={d.lowPower} onChange={(v) => set({ lowPower: v, charging: v ? false : d.charging })} />
      </Section>
      <Section title="Conexão" icon={<Wifi className="h-3.5 w-3.5" />}>
        <Field label="Tipo de conexão">
          <Segmented
            size="sm"
            value={d.connection}
            onChange={(v) => set({ connection: v as ConnectionType })}
            options={[
              { value: "wifi", label: "Wi‑Fi" },
              { value: "4G", label: "4G" },
              { value: "LTE", label: "LTE" },
              { value: "5G", label: "5G" },
            ]}
          />
        </Field>
        <Field label="Sinal celular">
          <Slider value={d.cellularBars} min={0} max={4} onChange={(v) => set({ cellularBars: v })} />
        </Field>
        {d.connection === "wifi" && (
          <Field label="Sinal Wi‑Fi">
            <Slider value={d.wifiBars} min={0} max={3} onChange={(v) => set({ wifiBars: v })} />
          </Field>
        )}
        <Toggle label="Modo avião" checked={d.airplaneMode} onChange={(v) => set({ airplaneMode: v })} />
        <div className="text-[11px] leading-snug text-dim">O ícone de Bluetooth não aparece na barra de status de iPhones com Dynamic Island (só na Central de Controle), por isso não é exibido.</div>
      </Section>
      <Section title="Aparelho" icon={<Palette className="h-3.5 w-3.5" />}>
        <Toggle label="Dynamic Island" checked={d.dynamicIsland} onChange={(v) => set({ dynamicIsland: v })} />
        <Toggle label="Barra inferior (home indicator)" checked={d.homeIndicator} onChange={(v) => set({ homeIndicator: v })} />
        <Toggle label="Margens de segurança" checked={d.safeArea} onChange={(v) => set({ safeArea: v })} />
        <Toggle label="Moldura externa na pré-visualização" checked={d.showFrame} onChange={(v) => set({ showFrame: v })} />
        <Field label="Cor da moldura">
          <ColorInput value={d.frameColor} onChange={(v) => set({ frameColor: v })} />
        </Field>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (!project) return;
            updateProject(project.id, { defaults: { ...project.defaults, device: { ...d } } });
            toast("Configuração do dispositivo salva como padrão do projeto.", "success");
          }}
        >
          Usar como padrão do projeto
        </Button>
      </Section>
    </div>
  );
}

export function ContactPanel({ doc }: { doc: SocialProofDoc }) {
  const updateDoc = useApp((s) => s.updateDoc);
  const c = doc.contact;
  const set = (p: Partial<Contact>) => updateDoc((x) => void Object.assign(x.contact, p), `contact:${Object.keys(p).join(",")}`);
  const ig = doc.platform !== "whatsapp";
  return (
    <Section title={doc.platform === "instagram-comments" ? "Perfil da publicação" : "Contato"} icon={<User className="h-3.5 w-3.5" />}>
      <Field label="Foto de perfil">
        <MediaField value={c.avatarMediaId} onChange={(id) => set({ avatarMediaId: id })} round kind="avatar" />
      </Field>
      <Field label="Nome">
        <Input value={c.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      {ig && (
        <Field label="Nome de utilizador">
          <Input value={c.username} onChange={(e) => set({ username: e.target.value.replace(/^@/, "") })} placeholder="usuario" />
        </Field>
      )}
      {doc.platform !== "instagram-comments" && (
        <Field label={ig ? "Subtítulo (status)" : "Status"} hint={ig ? "Vazio = nome de utilizador." : "Use “online” para tradução automática."}>
          <Input value={c.status} onChange={(e) => set({ status: e.target.value })} placeholder={ig ? "Ativo(a) agora" : "online, visto por último…"} />
        </Field>
      )}
      <Toggle label="Exibir nome" checked={c.showName} onChange={(v) => set({ showName: v })} />
      {ig && <Toggle label="Selo de verificado" checked={c.verified} onChange={(v) => set({ verified: v })} />}
    </Section>
  );
}

export function ConversationPanel({ doc }: { doc: SocialProofDoc }) {
  const updateDoc = useApp((s) => s.updateDoc);
  const c = doc.conversation;
  const set = (p: Partial<ConversationSettings>) => updateDoc((x) => void Object.assign(x.conversation, p), `conv:${Object.keys(p).join(",")}`);
  const isChat = doc.platform === "whatsapp" || doc.platform === "instagram-dm";
  return (
    <>
      <Section title="Idioma e tema" icon={<Languages className="h-3.5 w-3.5" />}>
        <Field label="Idioma da interface representada" hint="Afeta datas, horários, indicadores e mensagens de sistema.">
          <Select value={doc.locale} onChange={(e) => updateDoc((x) => void (x.locale = e.target.value as Locale))}>
            {(Object.keys(LOCALE_LABELS) as Locale[]).map((l) => (
              <option key={l} value={l}>
                {LOCALE_LABELS[l]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tema">
          <Segmented
            value={doc.theme}
            onChange={(v) =>
              updateDoc((x) => {
                x.theme = v;
                x.device.appearance = v;
              })
            }
            options={[
              { value: "light", label: "Claro" },
              { value: "dark", label: "Escuro" },
            ]}
          />
        </Field>
        <Field label="Tamanho do texto">
          <Slider value={c.fontScale} min={0.85} max={1.3} step={0.05} onChange={(v) => set({ fontScale: v })} />
        </Field>
      </Section>
      <Section title="Conversa" icon={<MessageSquare className="h-3.5 w-3.5" />}>
        {doc.platform === "whatsapp" && (
          <>
            <Field label="Papel de parede">
              <Segmented
                size="sm"
                value={c.wallpaper}
                onChange={(v) => set({ wallpaper: v })}
                options={[
                  { value: "default", label: "Padrão" },
                  { value: "solid", label: "Cor" },
                  { value: "image", label: "Imagem" },
                  { value: "none", label: "Nenhum" },
                ]}
              />
            </Field>
            {(c.wallpaper === "solid" || c.wallpaper === "default") && (
              <Field label="Cor do fundo">
                <ColorInput value={c.wallpaperColor} onChange={(v) => set({ wallpaperColor: v })} />
              </Field>
            )}
            {c.wallpaper === "image" && (
              <Field label="Imagem de fundo">
                <MediaField value={c.wallpaperMediaId} onChange={(id) => set({ wallpaperMediaId: id })} />
              </Field>
            )}
            <Field label="Mensagens não lidas (seta voltar)">
              <Input type="number" min={0} value={c.unreadCount} onChange={(e) => set({ unreadCount: parseInt(e.target.value || "0", 10) })} />
            </Field>
          </>
        )}
        {doc.platform === "instagram-dm" && (
          <Field label="Cor dos balões enviados">
            <Segmented
              size="sm"
              value={c.igBubbleColor}
              onChange={(v) => set({ igBubbleColor: v })}
              options={[
                { value: "gradient", label: "Gradiente" },
                { value: "blue", label: "Azul" },
                { value: "purple", label: "Roxo" },
                { value: "gray", label: "Cinza" },
              ]}
            />
          </Field>
        )}
        {doc.platform === "instagram-comments" && (
          <>
            <Field label="Layout">
              <Segmented
                size="sm"
                value={c.commentsLayout}
                onChange={(v) => set({ commentsLayout: v })}
                options={[
                  { value: "sheet", label: "Folha" },
                  { value: "single", label: "Individual" },
                  { value: "list", label: "Lista" },
                  { value: "cards", label: "Cards" },
                ]}
              />
            </Field>
            <Field label="Legenda da publicação">
              <Input value={c.postCaption} onChange={(e) => set({ postCaption: e.target.value })} />
            </Field>
            <Field label="Imagem da publicação (fundo)">
              <MediaField value={c.wallpaperMediaId} onChange={(id) => set({ wallpaperMediaId: id })} />
            </Field>
          </>
        )}
        {isChat && (
          <>
            <Toggle label="Barra superior" checked={c.showHeader} onChange={(v) => set({ showHeader: v })} />
            <Toggle label="Ícone de chamada" checked={c.showCallIcons} onChange={(v) => set({ showCallIcons: v })} />
            <Toggle label="Ícone de vídeo" checked={c.showVideoIcon} onChange={(v) => set({ showVideoIcon: v })} />
            <Toggle label="Separadores de data" checked={c.showDateSeparators} onChange={(v) => set({ showDateSeparators: v })} />
            {doc.platform === "instagram-dm" && <Toggle label="Indicador “Visto”" checked={c.showSeenIndicator} onChange={(v) => set({ showSeenIndicator: v })} />}
            <Field label="Espaçamento entre grupos">
              <Slider value={c.bubbleSpacing} min={2} max={24} onChange={(v) => set({ bubbleSpacing: v })} suffix="px" />
            </Field>
            <Field label="Conversas longas: mostrar">
              <Segmented
                size="sm"
                value={c.anchor}
                onChange={(v) => set({ anchor: v })}
                options={[
                  { value: "top", label: "Início" },
                  { value: "bottom", label: "Fim" },
                ]}
              />
            </Field>
          </>
        )}
        {doc.platform !== "review" && <Toggle label="Campo de digitação" checked={c.showComposer} onChange={(v) => set({ showComposer: v })} />}
      </Section>
      <TagsField doc={doc} />
    </>
  );
}

function TagsField({ doc }: { doc: SocialProofDoc }) {
  const updateDoc = useApp((s) => s.updateDoc);
  const [v, setV] = useState("");
  return (
    <Section title="Etiquetas" defaultOpen={false}>
      <div className="flex flex-wrap gap-1">
        {doc.tags.map((t) => (
          <button key={t} className="rounded bg-line px-1.5 py-0.5 text-[11px] text-muted hover:text-danger" onClick={() => updateDoc((d) => void (d.tags = d.tags.filter((x) => x !== t)))}>
            {t} ✕
          </button>
        ))}
      </div>
      <Input
        value={v}
        placeholder="Adicionar etiqueta e Enter"
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && v.trim()) {
            updateDoc((d) => void (d.tags = Array.from(new Set([...d.tags, v.trim()]))));
            setV("");
          }
        }}
      />
    </Section>
  );
}
