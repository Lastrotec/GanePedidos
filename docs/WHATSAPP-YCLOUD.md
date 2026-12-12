# WhatsApp automático pela YCloud (mesmo número no aplicativo)

A YCloud é parceira oficial da Meta e usa a API oficial do WhatsApp. Com ela, o **(71) 98207-5647 continua no aplicativo WhatsApp Business**: a equipe segue respondendo clientes pelo celular, e os avisos dos pedidos saem sozinhos pelo sistema. Isso se chama coexistência.

**Custo:** o sistema manda **uma mensagem por pedido**, só quando fica pronto. O plano grátis não tem mensalidade. Paga-se só a tarifa da Meta por mensagem enviada pelo sistema, que é de poucos centavos. Mensagens enviadas pelo aplicativo continuam grátis.

> As telas da YCloud e da Meta mudam com frequência. Se algum botão estiver com outro nome, procure o parecido. Se travar, mande um print.

**Nunca mande no chat:** senha, código de SMS ou chave da API.

---

## Passo 1. Criar a conta grátis

1. Acesse **ycloud.com** e clique em **Sign up** (Cadastrar).
2. Use o e-mail da Ganê e confirme o e-mail que chegar.
3. Se perguntar o plano, fique no **Free**.

## Passo 2. Conectar o WhatsApp Business da Ganê

Antes de começar:
- atualize o **WhatsApp Business** no celular do 98207-5647 (App Store ou Play Store);
- deixe esse celular na mão, porque vai precisar ler um QR Code.

Depois:
1. No painel da YCloud, abra **WhatsApp** e clique em **Connect** (ou **Conectar conta**). Abre uma janela da Meta.
2. Entre com o seu Facebook e escolha o portfólio **Ganê**.
3. Quando perguntar qual número usar, escolha a opção de **conectar o WhatsApp Business app existente** (pode aparecer como "Connect your existing WhatsApp Business app"). **Não escolha "adicionar número novo"**: essa opção tira o número do aplicativo.
4. Informe o **(71) 98207-5647**.
5. Aparece um **QR Code**. No celular, o WhatsApp Business mostra um aviso para conectar à plataforma, ou indica onde ler o QR. Leia o QR Code e confirme.
6. Se perguntar se quer **compartilhar o histórico de conversas**, tanto faz para os avisos. Escolha o que preferir.

**Para não desconectar:** abra o WhatsApp Business nesse celular pelo menos uma vez a cada 13 dias. Se ficar muito tempo sem abrir, a conexão cai.

## Passo 3. Criar os modelos de mensagem

No painel da YCloud, abra **WhatsApp → Templates → Create**. Pode ser também no Gerenciador do WhatsApp da Meta: os dois mostram os mesmos modelos.

Para cada modelo:
- **Categoria:** **Utility** (Utilidade);
- **Idioma:** **Portuguese (BR)**;
- **Nome:** exatamente como abaixo;
- **Corpo:** o texto, com as variáveis `{{1}}`, `{{2}}`, `{{3}}`. Se pedir o tipo, escolha **Number** (Número);
- sem cabeçalho, sem rodapé e sem botões.

**`pedido_pronto`**
```
Olá, *{{1}}*!
Seu pedido de *{{2}}* está pronto para retirada.
Código do pedido: *{{3}}*. Apresente no balcão da Ganê.
```
Exemplos: {{1}} = `Marina`, {{2}} = `Copinho de frutas (Morango e Uva)`, {{3}} = `VWQ`

Não use "álcool" nem nome de drink nos exemplos: a Meta enquadra como venda de bebida alcoólica (política de comércio) e recusa. Não use a palavra "carrinho": a Meta lê como carrinho de compras e recusa como propaganda (INCORRECT_CATEGORY). O negrito sai dos asteriscos: selecione a variável e toque no **B** do editor (ou digite os `*` em volta).

**`pedido_na_mesa`** (só se for usar a opção "Garçom leva na mesa")
```
Olá, *{{1}}*! Seu pedido de *{{2}}* está pronto e o garçom vai levar até a mesa {{3}}.
```
Exemplos: {{1}} = `Marina`, {{2}} = `Copinho de frutas (Morango e Uva)`, {{3}} = `4`

**Versão em inglês** (para quem escolhe EN na página de pedidos): no mesmo modelo, use **+ Adicionar idioma**, escolha **Inglês** (English) e cole. Não use "Tradução com IA", que gasta créditos.

`pedido_pronto` em inglês:
```
Hi *{{1}}*!
Your order of *{{2}}* is ready for pickup.
Order code: *{{3}}*. Show it at the Ganê counter.
```
Examples: {{1}} = `Marina`, {{2}} = `Fruit cup (Strawberry and Grape)`, {{3}} = `VWQ`

`pedido_na_mesa` em inglês (se usar a mesa):
```
Hi *{{1}}*! Your order of *{{2}}* is ready and a waiter will bring it to table {{3}}.
```

Sem a versão em inglês aprovada, o convidado que pediu em inglês recebe a mensagem em português. Se o painel só oferecer "Inglês (EUA)", escolha esse e coloque na Vercel a variável `WHATSAPP_IDIOMA_EN` = `en_US`.

Espere aparecerem como **Approved** (Aprovado). Leva de minutos a algumas horas.

## Passo 4. Forma de pagamento das mensagens

As tarifas da Meta passam a ser cobradas pela YCloud. Se o painel pedir, cadastre o cartão ou coloque saldo, em **Billing** ou **Wallet**. Comece com pouco: cada aviso custa centavos.

## Passo 5. Pegar a chave da API

1. No painel da YCloud, abra **Developers** e depois **API Keys**.
2. Copie a chave. Ela é o `YCLOUD_API_KEY`.

## Passo 6. Colocar na Vercel

1. Acesse **vercel.com**, abra o projeto **gane**, depois **Settings** e **Environment Variables**.
2. Adicione a primeira:
   - **Key:** `YCLOUD_API_KEY`
   - **Value:** a chave do passo 5
   - marque **Sensitive**
   - **Environments:** Production e Preview
3. Adicione a segunda:
   - **Key:** `WHATSAPP_NUMERO`
   - **Value:** `5571982075647`
4. **Save** e me avise. Eu publico de novo para ativar.

## Passo 7. Testar

1. Abra **pedidos.ganeeventos.com.br/admin**, aba **Sistema**.
2. O quadro **WhatsApp automático** deve mostrar **Configurado**.
3. Coloque o seu número e toque em **Enviar teste**, uma vez para cada modelo (há a opção "Pedido pronto (inglês)" para testar a versão em inglês).
4. Se der erro, o quadro mostra em português o que aconteceu.

O app "Gane Pedidos" criado no painel de desenvolvedores da Meta não é usado neste caminho. Pode ficar lá, sem problema.
