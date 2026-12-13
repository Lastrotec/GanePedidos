# Ganê — Landing page de pré-lançamento

Site (Vite + React + TypeScript + GSAP) da Ganê, experiências gastronômicas para eventos em Salvador, BA, com o sistema de **pedidos por QR Code** para eventos.

## Rodar localmente

Requer Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (normalmente http://localhost:5173).

Para gerar a versão final e conferir antes de publicar:

```bash
npm run build
npm run preview
```

O resultado fica na pasta `dist/`.

> A abertura animada (logo Ganê. coberta por uma onda de chocolate) aparece uma vez por aba. Para vê-la de novo, abra uma nova aba ou limpe o `sessionStorage` do site. Com "reduzir movimento" ativado no sistema, ela é pulada automaticamente.

## Alterar contatos, textos e imagens

Tudo que é editável fica em **`src/config/site.ts`**.

- **Instagram / WhatsApp:** preencha `contacts.instagram` (ex.: `'https://instagram.com/seuperfil'`) e/ou `contacts.whatsapp` (ex.: `'https://wa.me/5571999999999'`). Enquanto estiverem vazios (`''`), os botões e links **não aparecem** no site. Apenas links `https://` são aceitos.
- **Fotos:** o hero e o card de carrinhos já usam as fotos da Ganê (`public/images/carrinho-*.webp`); as demais ainda são fotos ilustrativas do Unsplash (licença livre). Para usar as fotos da Ganê, coloque os arquivos em `public/images/` e troque o `src` de cada foto em `site.ts` por um caminho local, ex.: `'/images/hero.jpg'`. Atualize também o `alt` com uma descrição da foto. Prefira `.jpg`/`.webp` com cerca de 1400 px de largura (900 px nas fotos das experiências).
- **Textos:** títulos e parágrafos de cada seção também estão nesse arquivo.

Não invente preços, telefones, depoimentos ou perfis: só preencha dados reais.

## Publicar na Vercel

1. Envie o projeto para um repositório no GitHub (ou GitLab/Bitbucket).
2. Em [vercel.com](https://vercel.com), clique em **Add New → Project** e importe o repositório.
3. A Vercel detecta Vite automaticamente. Confira:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Clique em **Deploy**. Cada novo commit publica uma nova versão.

Alternativa pela linha de comando: `npx vercel` (e `npx vercel --prod` para produção).

### Depois de publicar

Algumas redes sociais exigem URL absoluta para a imagem de compartilhamento. Em `index.html`, troque:

```html
<meta property="og:image" content="/og-image.png" />
```

pelo endereço final, por exemplo `https://gane.com.br/og-image.png`, e adicione também `<meta property="og:url" content="https://gane.com.br/" />`.

## Estrutura

- `src/config/site.ts`: conteúdo e contatos editáveis
- `src/components/`: `LiquidIntro` (abertura), `Hero`, `Header`, `Logo` e `Sections` (Sobre, Experiências, Eventos, Salvador, Chamada final, Rodapé)
- `src/styles/`: `global.css` (cores e fontes da marca) e `site.css` (layout)
- `src/motion/`: GSAP, preferências de movimento e animações de entrada
- `public/`: favicon, ícone Apple, imagem de compartilhamento (`og-image.png`)

## Sistema de pedidos por QR Code

O convidado lê o QR Code da mesa, monta o pedido e recebe um número. O garçom vê a fila
num celular/tablet, toca em **Pronto** e a tela do convidado toca, vibra e fica verde.
O convidado só vai ao carrinho buscar quando está pronto.

| Página | Quem usa | O que faz |
|---|---|---|
| `/pedido?mesa=12` | Convidado | Cardápio, nome e número do pedido; acompanha o status |
| `/garcom` | Garçom | Fila "Preparar" → "Aguardando retirada" → "Entregue"; pausar pedidos; zerar numeração |
| `/qrcodes` | Equipe | Gera e imprime os QR Codes das mesas |

- **Cardápio, limites e sabores:** `src/pedidos/cardapio.ts`
  (máximo de itens por pedido e de pedidos em preparo antes de pausar sozinho).
- **API:** funções da Vercel em `api/` (`/api/pedidos` e `/api/fila`).
- **Banco:** Supabase. Rode `supabase/schema.sql` uma vez no *SQL Editor* do Supabase e
  configure na Vercel `SUPABASE_URL` e `SUPABASE_SECRET_KEY` (a chave secreta fica só no servidor).
- **PIN do garçom:** variável de ambiente `GARCOM_PIN` no projeto da Vercel.

Em desenvolvimento (`npm run dev`) a API roda junto com o Vite, guarda tudo em memória
e o PIN é `1234`. Para usar o Supabase de verdade localmente, crie `.env.local` com
`SUPABASE_URL` e `SUPABASE_SECRET_KEY` e rode `npm run dev:banco`.

- **Cardápio do evento:** no painel do garçom, aba *Cardápio do evento*, ligue/desligue
  frutas, bases, adicionais e produtos. As frutas ficam em `public/frutas/*.png`
  (ilustrações próprias; o fonte em SVG e o gerador estão em `design/frutas/`).
