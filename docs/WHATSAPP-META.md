# WhatsApp automático da Ganê: passo a passo na Meta

Com isso pronto, o convidado recebe sozinho uma mensagem no WhatsApp quando o pedido fica pronto. Ninguém da equipe precisa tocar em nada.

Leva cerca de 1 hora de cliques, mais a espera de aprovação da Meta (de minutos a alguns dias).

**Antes de começar:**
- um computador (pelo celular é bem mais difícil);
- o Facebook pessoal de quem administra a Ganê;
- **um número de celular só para isso** (um chip novo serve). Ele não pode estar em uso no aplicativo do WhatsApp. Se estiver, a Meta não aceita, ou ele sai do aplicativo;
- um cartão de crédito, porque a Meta cobra alguns centavos por mensagem enviada;
- o CNPJ da Ganê (opcional, mas libera mais mensagens por dia).

### E se o chip já tem WhatsApp Business?

Um número que vai para a API **deixa de funcionar no aplicativo**: as conversas daquele número só chegam ao sistema, e ninguém consegue responder pelo celular. Por isso:

- **(71) 98207-5647, o número de contato da Ganê** (botão do site), deve **continuar no aplicativo WhatsApp Business**, para a equipe conversar com os clientes.
- **Para os avisos automáticos, use outro chip**, só para isso. Um chip pré-pago simples basta. Ninguém responde por ele; ele só manda os avisos dos pedidos.

Existe também a "coexistência", que usa o mesmo número no aplicativo e na API ao mesmo tempo. Ela só é liberada por empresas parceiras da Meta (por exemplo, Twilio e 360dialog), que cobram mensalidade, e exige uma integração diferente da atual. Para começar, o segundo chip é o caminho mais simples e mais barato.

> Os sites da Meta mudam de nome e de lugar com frequência. Se algum botão não estiver exatamente onde está escrito, procure pelo nome parecido. Se travar, me mande um print da tela.

---

## Passo 1. Criar o portfólio empresarial da Ganê

1. Acesse **business.facebook.com** e entre com o seu Facebook.
2. Se pedir, clique em **Criar conta** (ou **Criar portfólio empresarial**).
3. Preencha:
   - **Nome:** Ganê
   - **Seu nome**
   - **E-mail comercial** da Ganê
4. Confirme o e-mail que a Meta mandar.

Se a Ganê já tem uma página no Facebook ou um Instagram comercial, provavelmente esse portfólio já existe. Nesse caso, use o que já existe.

## Passo 2. Criar o app no painel de desenvolvedores

1. Acesse **developers.facebook.com**. Se pedir, clique em **Começar** para virar desenvolvedor. É grátis, basta confirmar o celular.
2. Clique em **Meus apps** e depois em **Criar app**.
3. **Nome do app:** `Gane Pedidos`. **E-mail:** o da Ganê.
4. Em **Casos de uso**, escolha **Conectar-se com clientes pelo WhatsApp**.
5. Em **Empresa**, escolha o portfólio **Ganê** do passo 1.
6. Clique em **Criar app** e confirme a sua senha.

## Passo 3. Colocar o número da Ganê

1. Dentro do app, no menu da esquerda, abra **WhatsApp** e depois **Configuração da API**.
2. A Meta mostra um "número de teste". Ignore e desça até **Adicionar número de telefone**.
3. Preencha o perfil:
   - **Nome de exibição:** `Ganê` (é o nome que o convidado vê no WhatsApp)
   - **Categoria:** Comida e bebida
   - **Descrição:** opcional
4. Coloque o **número do chip novo** e confirme com o código que chega por SMS ou ligação.
5. Se pedir um **PIN de 6 dígitos** (verificação em duas etapas), crie um e **guarde**.
6. De volta em **Configuração da API**, escolha o número da Ganê na lista **De**. Logo abaixo aparece o **Identificação do número de telefone** (Phone number ID), uma sequência de uns 15 números. **Anote: ele é o `WHATSAPP_PHONE_ID`.**

O nome "Ganê" passa por uma análise da Meta, que pode levar alguns dias. As mensagens já funcionam enquanto isso.

## Passo 4. Cadastrar o cartão

1. Acesse **business.facebook.com/wa/manage** (o Gerenciador do WhatsApp).
2. Abra **Configurações da conta** (ou o ícone de engrenagem), depois **Pagamentos** ou **Forma de pagamento**.
3. Adicione o cartão.

**Custo:** a Meta cobra por mensagem enviada. Os nossos avisos são da categoria **Utilidade**, que é a mais barata: alguns centavos cada. A tabela oficial fica em developers.facebook.com/docs/whatsapp/pricing.

## Passo 5. Criar os modelos de mensagem

O WhatsApp só deixa uma empresa mandar a primeira mensagem usando **modelos aprovados**. Crie os modelos abaixo, um de cada vez.

1. No Gerenciador do WhatsApp (business.facebook.com/wa/manage), abra **Modelos de mensagem** e clique em **Criar modelo**.
2. **Categoria:** **Utilidade**. Não escolha Marketing: é mais cara e pode ser bloqueada.
3. **Nome:** exatamente como está abaixo (minúsculo, com _).
4. **Idioma:** **Português (BR)**.
5. Em **Corpo**, cole o texto. Para criar cada `{{1}}`, `{{2}}`, `{{3}}`, use o botão **Adicionar variável**. Se perguntar o tipo, escolha **Número** (não "Nome").
6. Em **Amostras**, preencha os exemplos indicados.
7. Deixe sem cabeçalho, sem rodapé e sem botões. Clique em **Enviar para análise**.

**Modelo 1: `pedido_pronto`**
```
Olá, *{{1}}*!
Seu pedido de *{{2}}* está pronto para retirada.
Código do pedido: *{{3}}*. Apresente no balcão da Ganê.
```
Amostras: {{1}} = `Marina`, {{2}} = `Copinho de frutas (Morango e Uva)`, {{3}} = `VWQ`

Não use "álcool" nem nome de drink nos exemplos: a Meta enquadra como venda de bebida alcoólica (política de comércio) e recusa. Não use a palavra "carrinho": a Meta lê como carrinho de compras e recusa como propaganda (INCORRECT_CATEGORY). O negrito sai dos asteriscos: selecione a variável e toque no **B** do editor (ou digite os `*` em volta).

**Modelo 2: `pedido_na_mesa`** (usado quando a opção "Garçom leva na mesa" está ligada no evento)
```
Olá, *{{1}}*! Seu pedido de *{{2}}* está pronto e o garçom vai levar até a mesa {{3}}.
```
Amostras: {{1}} = `Marina`, {{2}} = `Copinho de frutas (Morango e Uva)`, {{3}} = `4`

Cada modelo fica **Aprovado** (verde) em minutos ou em algumas horas.

**Não altere:**
- o texto: o sistema manda o nome no {{1}}, o que foi pedido no {{2}} e, no {{3}}, o código (balcão) ou a mesa;
- os nomes `pedido_pronto` e `pedido_na_mesa`.

## Passo 6. Gerar o token permanente

O token é a "senha" que deixa o sistema da Ganê mandar mensagens. O token que aparece na tela "Configuração da API" **vence em 24 horas: não use esse**. Gere um permanente assim:

1. Acesse **business.facebook.com/settings** (Configurações do negócio).
2. Abra **Usuários** e depois **Usuários do sistema**. Clique em **Adicionar**.
3. **Nome:** `gane-sistema`. **Função:** **Administrador**. Clique em **Criar usuário do sistema**.
4. Com ele selecionado, clique em **Atribuir ativos**:
   - **Apps:** `Gane Pedidos`, com **Controle total**;
   - **Contas do WhatsApp:** a conta da Ganê, com **Controle total**.

   Salve.
5. Clique em **Gerar novo token**:
   - **App:** `Gane Pedidos`;
   - **Validade:** **Nunca**;
   - **Permissões:** marque **whatsapp_business_messaging** e **whatsapp_business_management**.
6. Clique em **Gerar token** e **copie** o texto longo que aparece (começa com `EAA...`). **Ele é o `WHATSAPP_TOKEN`.**

**Cuidado com o token:** ele dá acesso ao WhatsApp da Ganê. **Não mande por WhatsApp, e-mail nem no chat comigo.** Cole direto na Vercel (passo 7). Se ele vazar, gere outro no mesmo lugar e apague o antigo.

## Passo 7. Colocar as duas chaves na Vercel

1. Acesse **vercel.com**, abra o projeto **gane**, depois **Settings** e **Environment Variables**.
2. Adicione a primeira:
   - **Key:** `WHATSAPP_TOKEN`
   - **Value:** o token do passo 6
   - marque **Sensitive**, se aparecer
   - **Environments:** Production e Preview
3. Clique em **Save**.
4. Adicione a segunda do mesmo jeito:
   - **Key:** `WHATSAPP_PHONE_ID`
   - **Value:** o número do passo 3
5. Me avise que salvou. Eu publico de novo o site, e a Vercel só passa a usar as chaves depois disso.

## Passo 8. Testar

1. Abra **pedidos.ganeeventos.com.br/admin**, aba **Sistema**.
2. O quadro **WhatsApp automático** deve mostrar **Configurado**.
3. Coloque o seu WhatsApp, escolha **Pedido pronto (balcão)** e toque em **Enviar teste**. Repita com o outro modelo.
4. Se der certo, a mensagem chega em segundos. Se der erro, o quadro mostra em português o que a Meta respondeu. A tabela abaixo diz o que fazer.

| O quadro diz | O que fazer |
| --- | --- |
| Token inválido ou vencido | Gere o token de novo (passo 6), com validade **Nunca**, e troque na Vercel. |
| Modelo não encontrado ou ainda não aprovado | Espere a aprovação ou confira o nome e o idioma Português (BR) do modelo. |
| Número diferente de variáveis | O texto do modelo na Meta não tem as variáveis do passo 5. Corrija o modelo. |
| Número não está na lista de teste | Você está usando o número de teste da Meta. Escolha o número da Ganê (passo 3). |
| Número ainda não foi registrado | O número não terminou o cadastro (passo 3). Me avise que eu registro. |
| Problema de pagamento | Confira o cartão (passo 4). |

## Depois: liberar mais mensagens

Contas novas podem mandar mensagens para **cerca de 250 pessoas diferentes por dia**. Em evento grande isso acaba rápido. Para aumentar:

1. Faça a **verificação da empresa** com o CNPJ: business.facebook.com/settings, depois **Central de segurança** e **Verificação da empresa**.
2. Depois de aprovada, o limite sobe aos poucos conforme a Ganê usa o WhatsApp sem bloqueios.

Enquanto o automático não estiver pronto, nada para: o painel do garçom mostra o botão **Avisar no WhatsApp**, que abre a conversa com a mensagem já escrita.
