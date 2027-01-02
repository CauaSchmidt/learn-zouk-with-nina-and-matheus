# Learn Zouk with Nina & Matheus

Novo site do **learnzouk.com** (prévia).

Site estático: HTML, CSS e JavaScript puros, sem build. Funciona em qualquer hospedagem (GitHub Pages, Netlify, Cloudflare Pages).

## Arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | Estrutura e textos do site |
| `styles.css` | Visual: cores, fontes, animações |
| `main.js` | Interações: troca de cor ao rolar, menu, calendário, vídeos, troca de idioma |
| `data.js` | **Conteúdo editável**: agenda, cursos, vídeos, contatos e links |
| `i18n.js` | Traduções em português e espanhol (o inglês fica no `index.html`) |

## Atualizar agenda, cursos, vídeos ou contatos

Cursos, vídeos e contatos: edite só o `data.js`. As instruções estão no começo do arquivo.

**Agenda: pelo painel, em learnzouk.com/painel/** (funciona no celular). Assim que alguém salva lá, vale a agenda do painel, e a do `data.js` vira só reserva, usada se o servidor falhar.

- **Calendário:** cada evento entra no fim de semana em que acontece. Fim de semana sem evento aparece como livre, com botão de convite pelo WhatsApp.
- **Meses que acabaram:** saem sozinhos da agenda no dia 1º do mês seguinte (hora do aparelho de quem visita). Não precisa apagar nada.
- **Próxima parada e "Estamos aqui":** o cartão de destaque e o ponto vermelho no mapa mudam sozinhos pela data. O ponto vermelho aparece da segunda-feira da semana do evento até o último dia dele. Para ver como vai ficar numa data, abra o site com `?today=2026-12-04` no final do endereço.
- **Cursos:** ficam na lista `products`, com o link de compra no Lab.
- **WhatsApp:** todos os contatos do site vão para o número da Nina (`whatsapp`, no `data.js`). Ao trocar, mude também o número escrito na seção de contato do `index.html`.
- **Idiomas e Google:** o site tem três endereços, um por idioma: `/` (inglês), `/pt/` e `/es/`. É o mesmo `index.html`, copiado para as pastas `pt/` e `es/` na hora de publicar, e o idioma vem do endereço. O `sitemap.xml` lista os três para o Google. Ao mudar o conteúdo, atualize o `lastmod` do sitemap.
- **Nina's Team:** as audições fecharam em 27/12/2026, então o cartão mostra o aviso de encerrado e o botão abre o Instagram da Nina. Se um dia reabrirem, os textos e o botão da audição estão no commit `fed62dd`.

## Painel, convite, material e calendário

- **Painel (`painel/`):** lê e salva pela `/api/`, que fica no `_worker.js`. As versões antigas da agenda ficam guardadas no banco. Precisa, no projeto da Cloudflare (Settings), do banco D1 ligado com o nome `DB` e do segredo `PAINEL_SENHA` (12 caracteres ou mais). Trocar a senha desconecta todo mundo.
- **Convite:** os botões "Invite us" abrem um formulário que monta a mensagem e abre o WhatsApp ou o e-mail. Nada fica guardado no site.
- **Material para eventos (`press/`):** textos e lista de fotos em `press/textos.js`. O zip do "Baixar tudo" é montado na hora, no navegador de quem clica. Link em português: `/press/?lang=pt`.
- **Calendário para assinar:** `/calendar.ics`, gerado da mesma agenda.
- **`_routes.json`:** só `/agenda.js`, `/calendar.ics` e `/api/*` passam pelo servidor; o resto do site é arquivo parado.

## Montar o pacote para publicar

```
node montar.mjs 20270102-1
```

Troca o `?v=` em todas as páginas, copia as fotos em alta do material, cria `pt/` e `es/` e gera o `publicar.zip` na pasta de cima. É esse zip que vai para a Cloudflare. Os passos manuais abaixo ficam como explicação.

## Ao publicar uma mudança

No `index.html`, os arquivos `styles.css`, `data.js`, `i18n.js` e `main.js` são carregados com `?v=...` no final. **Troque esse número a cada publicação** (por exemplo, `?v=20261128-1`). Sem isso, quem já abriu o site pode ver a página nova misturada com arquivos antigos guardados no navegador, e o visual quebra.

## Idiomas

O site abre em inglês e tem botões EN / PT / ES no topo. A escolha fica salva no navegador da pessoa. Para mudar uma tradução, edite o `i18n.js`.

## Ver no computador

Abra o `index.html` no navegador, ou rode um servidor local na pasta:

```
node ../serve.js
```

## Antes de publicar no learnzouk.com

- (feito) o site já está liberado para o Google
- Baixar as fotos do Imgur para dentro do projeto
- Preencher o calendário de 2027 (com site e Instagram de cada evento) e trocar fotos e vídeos

## Onde o site está publicado

- **learnzouk.com** e **www.learnzouk.com**: Cloudflare Pages, projeto `learnzouk`, na conta Cloudflare da Nina (envio direto dos arquivos).
- Domínio registrado na Spaceship (conta da Nina). DNS e encaminhamento de e-mail na Cloudflare dela: tudo que chega em @learnzouk.com vai para ninaandmatheus@gmail.com.
- Para publicar uma mudança: na Cloudflare, Workers & Pages → learnzouk → Create deployment, e enviar os arquivos `index.html`, `styles.css`, `main.js`, `data.js`, `i18n.js` e `sw.js` (lembrando de trocar o `?v=`).
- O `sw.js` desinstala o service worker do site antigo nos navegadores de quem já visitou. Não apagar.
- `_redirects`: leva os endereços do site antigo (`/about`, `/performances`, `/contact`, `/courses`, `/school`) para as seções certas. `404.html` é a página de "não encontrado".
- `school.learnzouk.com` redireciona para os cursos no Lab (regra de redirecionamento na Cloudflare).
- Estatísticas de visitas: Cloudflare Web Analytics, ligado no projeto `learnzouk` (Workers & Pages → learnzouk → Metrics).
- E-mail: registro DMARC `p=quarantine` contra e-mails falsos em nome do @learnzouk.com.
- A cópia no GitHub Pages foi desligada; o endereço oficial é só o learnzouk.com.
- Fotos: ficam em `img/` em WebP (480, 800 e 1280 px). As originais estão em `img/originais` e não precisam ser publicadas. Foto nova: gerar os 3 tamanhos e usar `srcset` como nas outras.
- Fontes: em `fonts/` (Anybody e Newsreader), carregadas pelo `styles.css`. O site não usa mais o Google Fonts.
- `_headers`: cabeçalhos de segurança (CSP) e cache. Se o pequeno script do `<head>` mudar, recalcular o hash sha256 que está lá.
- Ao montar o zip para a Cloudflare no Windows, usar `tar -a -cf site.zip ...` (o Compress-Archive grava as pastas com barra invertida e quebra os caminhos).
- Antes de zipar, copie o `index.html` para `pt/index.html` e `es/index.html` dentro da pasta que vai para a Cloudflare (são as páginas em português e espanhol) e inclua `pt` e `es` no zip.
