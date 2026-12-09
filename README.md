# Social Proof Studio

Editor visual para gerir, personalizar e exportar provas sociais (WhatsApp, Instagram Direct, comentários do Instagram e avaliações) com pré-visualização em tempo real num iPhone, para páginas de vendas, advertoriais, criativos e VSLs.

Tudo funciona **no navegador, sem servidor, sem APIs externas e sem IA**. Os dados ficam no IndexedDB do navegador.

## Funcionalidades

| Módulo | O que faz |
|---|---|
| **DeviceRenderer** | iPhone 16 Pro Max (padrão, exporta 1320 × 2868), 16 Pro e 16. Horário 12/24 h, bateria (nível, %, carregando, pouca energia), sinal celular, Wi-Fi, 4G/LTE/5G, modo avião, localização, Foco, Dynamic Island, home indicator, margens de segurança, cores da barra e dos ícones, moldura. Ícones em SVG. |
| **WhatsApp (iOS)** | Contato (nome, foto, status, iniciais), papel de parede (padrão, cor, imagem), claro/escuro, separadores de data, cabeçalho, campo de digitação, ícones de chamada e vídeo. Mensagens: texto, imagem, áudio, vídeo, documento, link com prévia, resposta, reações, encaminhada, editada, aviso do sistema. Ticks de entrega e leitura, balões agrupados com cauda. |
| **Instagram Direct** | Perfil, utilizador, verificado, claro/escuro, cor dos balões (gradiente, azul, roxo, cinza), “Visto”. Texto, imagem, vídeo, áudio, reações, respostas, resposta a story, publicação e reel compartilhados. |
| **Comentários do Instagram** | Layouts folha (com a interface), individual, lista e cards. Respostas, curtidas, verificado, “curtido pelo autor”, destaque. Exportação “apenas comentários”. |
| **Avaliações** | Card, longo e citação; estrelas (meias estrelas), foto, produto, localização. |
| **Editor de mensagens** | Adicionar, editar, excluir, duplicar, arrastar para reordenar, mudar tipo, mídia, emojis, horário/data, separadores, seleção múltipla, desfazer/refazer e atalhos. |
| **Autenticidade** | Dois modos no modelo de dados (`mode: "authentic" \| "demo"`). Veja abaixo. |
| **Privacidade** | Anonimização de nomes (iniciais ou alias), desfoque de fotos, ocultação automática de telefones e e-mails, ocultação de termos. Aplicada só na imagem: os dados originais ficam guardados. |
| **Biblioteca de mídia** | Upload PNG/JPG/WebP (arrastar e soltar), pastas, pesquisa, exclusão, reutilização entre projetos. Editor local: recorte, redimensionamento, desfoque e anonimização por regiões (pixelizar, desfocar, tarja), sempre gerando cópia. |
| **Templates** | 10 templates iniciais (só conteúdo “Exemplo”). Criar a partir de uma prova, duplicar, renomear, excluir, favoritar (global e por projeto), importar/exportar JSON, usar num projeto. |
| **Projetos** | Nome, marca, produto, país, idioma, cor e logo; padrões de aparelho; favoritos; histórico de exportações; duplicação; pesquisa. Idiomas da interface representada: pt-BR, pt-PT, inglês e espanhol. |
| **Exportação** | PNG, JPG, WebP; resolução original do aparelho, 1080, 1440, personalizada ou 1x/2x/3x; tela completa, apenas conversa, mensagens selecionadas ou apenas comentários; com/sem moldura; fundo transparente ou sólido; cantos arredondados; margem; recorte; lote em ZIP. Renderiza só o componente da imagem final, fora da tela, nunca a interface do editor. |
| **Persistência** | Salvamento automático no IndexedDB, backup completo em JSON (inclui imagens) e restauração (mesclar ou substituir). |

### Depoimento autêntico × simulação

- **Autêntico:** importe a conversa exportada do WhatsApp (`.txt`) ou anexe a captura original e transcreva. Ao concluir a importação o conteúdo original é **congelado** (cópia imutável). A partir daí não é possível adicionar conteúdo novo; correções de texto, ocultações, reordenação e privacidade ficam no **histórico de alterações** (antes/depois), com opção de restaurar o original. A exportação exige **origem** e **autorização de uso** registradas.
- **Simulação:** personalização total, mas toda exportação leva o selo **“Simulação · Conteúdo demonstrativo”**, que não pode ser removido. Uma simulação nunca pode ser convertida em autêntica (o contrário é permitido). “Compra verificada” só aparece em avaliações autênticas. Templates são sempre demonstrativos, e salvar um depoimento autêntico como template não copia o seu conteúdo.

## Requisitos

- Node.js 20 ou superior (testado com Node 22)
- Navegador moderno (Chrome, Edge, Safari ou Firefox). Exportação WebP requer Chrome/Edge/Firefox.

## Instalação e execução local

```bash
npm install
npm run dev        # http://localhost:3000
```

Build de produção:

```bash
npm run build
npm start
```

Testes e verificação de tipos:

```bash
npm test
npm run typecheck
```

Não há variáveis de ambiente: a primeira versão não usa serviços externos, por isso não existe `.env.example`.

## Deploy na Vercel

1. Envie esta pasta para um repositório no GitHub.
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório. A Vercel detecta Next.js automaticamente (build `next build`, sem configuração extra).
3. Clique em **Deploy**.

Alternativa por linha de comando: `npx vercel` dentro da pasta.

> Os dados ficam no navegador de quem usa. Para usar noutro computador, exporte um backup em **Configurações → Backup completo** e restaure lá.

## Como usar

1. **Projetos** → preencha marca, produto, país e idioma.
2. **Nova prova** → escolha a plataforma, o tipo (autêntico ou simulação) e um template.
3. No editor: **Conteúdo** (contato e mensagens), **Visual** (tema, papel de parede, idioma, layout), **Aparelho** (barra de status, bateria, conexão, moldura), **Origem/Dados** (importação, autorização, privacidade, histórico) e **Exportar**.
4. Clique nas mensagens da pré-visualização para selecionar; Shift/Ctrl+clique para várias.
5. **Exportar** (Ctrl/⌘+E) → escolha formato, área e resolução. **Lote em ZIP** exporta várias provas do projeto.

### Atalhos

| Atalho | Ação |
|---|---|
| Ctrl/⌘ + Z · Ctrl/⌘ + Shift + Z (ou Ctrl + Y) | Desfazer · Refazer |
| Ctrl/⌘ + S | Salvar |
| Ctrl/⌘ + E | Exportar |
| Ctrl/⌘ + Enter | Nova mensagem |
| Ctrl/⌘ + D | Duplicar mensagens selecionadas |
| Ctrl/⌘ + A | Selecionar todas |
| Delete / Backspace | Excluir selecionadas |
| Alt + ↑ / ↓ | Mover mensagem |
| Esc | Limpar seleção / sair da tela cheia |

## Arquitetura

```
src/
  app/                    layout e página (carregada só no cliente)
  components/
    device/               DeviceRenderer, IOSStatusBar, DynamicIsland, HomeIndicator, ícones SVG
    whatsapp/             WhatsAppHeader, WhatsAppMessageBubble, composer, lista
    instagram/            InstagramHeader, InstagramMessageBubble, composer
    comments/             InstagramComment(s), CommentsEditor
    reviews/              ReviewCard, ReviewEditor
    messages/             MessageEditor (lista arrastável + detalhe)
    preview/              PreviewCanvas, Composition, contexto de renderização
    export/               ExportDialog, ExportStage (renderização isolada), motor de exportação
    editor/               Studio, TopBar, Sidebar, Inspector, painéis de configuração
    ui/                   componentes de interface
  features/
    projects/             ProjectManager, SettingsView (backup)
    templates/            TemplateManager, templates iniciais
    media/                MediaLibrary, MediaPicker, MediaEditor, processamento local
    authenticity/         AuthenticityPanel, PrivacyEditor, HistoryManager
  hooks/                  atalhos de teclado
  stores/                 Zustand (estado, salvamento automático) e pilha de desfazer
  types/                  modelo de dados
  schemas/                schemas Zod versionados + migração
  lib/                    IndexedDB, i18n, privacidade, importação WhatsApp, autenticidade, aparelhos, cálculos de exportação
tests/                    testes Vitest
```

- A **edição** (store + painéis) é separada da **renderização** (`Composition` recebe o documento e desenha; não altera dados).
- O mesmo documento é renderizado em qualquer tamanho: as dimensões são em pontos iOS e a exportação aplica o `pixelRatio`.
- `SCHEMA_VERSION` + `migrateDoc` permitem evoluir o modelo sem perder dados.

### Decisões técnicas

- Componentes de interface próprios (no estilo shadcn/ui, com Tailwind) em vez do CLI do shadcn, para manter poucas dependências.
- Fonte: a pilha de fontes do sistema (`-apple-system`, SF Pro no Mac/iPhone). Não é embutida nenhuma fonte da Apple por questões de licença; em Windows/Linux a renderização usa a fonte equivalente do sistema.
- Exportação com `html-to-image` sobre um nó isolado fora da tela, com pós-processamento em canvas (recorte, margem, fundo, cantos).
- A biblioteca aceita imagens (PNG/JPG/WebP). Mensagens de “documento” usam nome, páginas e tamanho, sem armazenar o arquivo.

## Testes

`npm test` cobre: privacidade (telefones, e-mails, termos, anonimização, emojis e acentos), importação de conversas do WhatsApp (Android e iOS, multilinha, anexos, mensagens editadas), regras de autenticidade (congelamento, bloqueio de exportação, histórico, restauração, conversão de modo), desfazer/refazer, cálculos de resolução e recorte, idiomas, persistência IndexedDB, backup/restauração, validação de templates e o fluxo do editor no store.
