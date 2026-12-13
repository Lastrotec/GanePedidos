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

Já criados pela API da YCloud (dezembro de 2026). Ficam em **WhatsApp > Templates**. Categoria **Utility**, sem cabeçalho, rodapé ou botões.

**`pedido_pronto_balcao`** (retirada no balcão)
```
Atualização do pedido {{1}}: {{2}}, seu pedido de {{3}} já está pronto para retirada. Apresente o código no balcão da Ganê.
```
Em inglês (mesmo modelo, idioma `en`):
```
Order update {{1}}: {{2}}, your order of {{3}} is now ready for pickup. Show the code at the Ganê counter.
```
{{1}} código · {{2}} nome · {{3}} o que pediu. Exemplos: `VWQ`, `Marina`, `Copinho de frutas (Morango e Uva)`.

**`pedido_mesa_garcom`** (quando o garçom leva na mesa)
```
Atualização do pedido {{1}}: {{2}}, seu pedido de {{3}} está pronto e o garçom vai levar até a mesa {{4}}. Não precisa ir ao balcão.
```
Em inglês:
```
Order update {{1}}: {{2}}, your order of {{3}} is ready and a waiter will bring it to table {{4}}. No need to go to the counter.
```

O que a Meta recusou nos testes (para não repetir):
- **negrito** (`*{{1}}*`): toda versão com negrito foi recusada na hora como propaganda (INCORRECT_CATEGORY);
- começar com "Olá, {{1}}! Seu pedido de {{2}}...": recusado como propaganda;
- "álcool" ou nome de drink nos exemplos: recusado pela política de comércio (bebida alcoólica);
- "carrinho": lido como carrinho de compras;
- variável no começo ou no fim do texto (nem antes do ponto final): erro de formato;
- texto igual ao de outro modelo da conta: recusado como duplicado.

Sem a versão em inglês aprovada, o convidado que pediu em inglês recebe em português. Para usar outros nomes de modelo, coloque na Vercel `WHATSAPP_TEMPLATE` e `WHATSAPP_TEMPLATE_MESA`.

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
   - **Value:** `557182075647` (exatamente como a YCloud mostra o número: sem o 9)
4. **Save** e me avise. Eu publico de novo para ativar.

## Passo 7. Testar

1. Abra **pedidos.ganeeventos.com.br/admin**, aba **Sistema**.
2. O quadro **WhatsApp automático** deve mostrar **Configurado**.
3. Coloque o seu número e toque em **Enviar teste**, uma vez para cada modelo (há a opção "Pedido pronto (inglês)" para testar a versão em inglês).
4. Se der erro, o quadro mostra em português o que aconteceu.

O app "Gane Pedidos" criado no painel de desenvolvedores da Meta não é usado neste caminho. Pode ficar lá, sem problema.
