# Monitor de preços (Windows)

Este script roda no seu computador, sem IA e sem custo. Ele busca os preços e grava a "Sugestão do dia" na aba Compras do app. Quando há algo para comprar ou alguma promoção, ele manda uma notificação pelo próprio app. O horário e os dias da busca se ajustam no app, em **Ajustes › Monitor de preços**.

## 1. Instalar (uma vez)
1. Instale o Python 3.11 ou mais novo pelo site python.org. Na instalação, marque **"Add python.exe to PATH"**.
2. No PowerShell, dentro da pasta `monitor`, rode: `pip install -r requirements.txt`

## 2. Configurar
1. Copie o `config.example.json` para `config.json` e preencha:
   - o ID da despensa (aparece em Ajustes no app);
   - o e-mail e a senha da conta do agente;
   - o endereço onde o app está publicado.
2. Esse arquivo fica só no seu computador. O `.gitignore` impede que ele suba para o GitHub.

## 3. Notificações no celular
1. No Console do Firebase, vá em **Project settings › Cloud Messaging**:
   - em **Web Push certificates**, clique em **Generate key pair**;
   - copie a chave pública e cole em `VAPID_KEY`, no topo do `app.js`.
2. Ainda no Console, vá em **Project settings › Service accounts**:
   - clique em **Generate new private key**;
   - salve o arquivo na pasta `monitor` com o nome `conta-servico-fcm.json`.

   Esse arquivo é um segredo. Ele não sobe para o GitHub, mas não envie para ninguém.
3. No celular, abra o app e toque em **Ajustes › Ativar notificações neste aparelho**.
   - **iPhone:** primeiro adicione o app à Tela de Início (Compartilhar › Adicionar à Tela de Início) e abra por lá. O iPhone só aceita notificações nesse modo.
   - **Android/Chrome:** funciona direto.

## 4. Testar e agendar
1. Teste: `python monitor_precos.py --forcar`. Confira a aba Compras do app e o arquivo `monitor.log`.
2. Agende: `powershell -ExecutionPolicy Bypass -File agendar.ps1`

O Windows passa a chamar o script a cada hora. Ele só busca nos dias e no horário escolhidos no app. Se o computador estiver desligado no horário, a busca roda assim que ele ligar, no mesmo dia.

## Lojas
As lojas ficam no `config.json`.
- **Lojas que usam a plataforma VTEX:** entram com `"tipo": "vtex"` e o endereço do site. O Carrefour já vem configurado. Para testar outra, adicione uma linha e veja no `monitor.log` se ela respondeu. Se aparecer "Não consegui ler", desligue a loja com `"ativa": false`.
- **Amazon, Petz e Petlove:** ainda não entram. Elas bloqueiam esse tipo de consulta, e para a Amazon o caminho é a API de afiliados.

## Sites que bloqueiam
Os tipos `vtex-navegador` e `mercadolivre-navegador` usam o **Edge do próprio Windows**, sem janela, para abrir as lojas como uma pessoa normal. Não precisa baixar outro navegador.
- Se ainda aparecer erro de bloqueio, mude `"navegador_visivel"` para `true`. O Edge abre uma janela durante a busca, e alguns sites só aceitam assim.
- Se algum dia a busca no Mercado Livre vier vazia, é porque o site mudou o layout da página e o script precisa de ajuste.
