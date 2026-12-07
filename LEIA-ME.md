# Como colocar no ar

Arquivos: `index.html`, `styles.css`, `app.js` e `catalogo.js` (o app), `firestore.rules` (segurança) e `agente-prompt.md` (o comando do agente).

1. **Regras:** no Console do Firebase › Firestore › Rules, cole o `firestore.rules` e publique. Sem isso, os dados ficam expostos.
2. **Login:** em Authentication › Sign-in method, ative Google e E-mail/senha. Em Settings › Authorized domains, adicione o domínio onde o app vai ficar.
3. **Hospedagem:** publique os 4 arquivos juntos, por exemplo no Firebase Hosting (`firebase deploy`). Abrir o `index.html` direto do computador não funciona, porque o app usa módulos JavaScript.
4. **Casa:** crie a despensa, escolha os itens do catálogo e, em Ajustes, gere um convite para o Bruno (link de uso único, vale 7 dias).
5. **Agente:** em Authentication › Users, crie uma conta só para o agente e copie o UID dela. Cole esse UID em Ajustes › Agente de preços. No claude.ai, em Settings › Capabilities, libere `firestore.googleapis.com` e `identitytoolkit.googleapis.com`. Depois me peça para agendar o comando, com o ID da despensa e o login do agente preenchidos.

Os dados da versão antiga (`despensas/casa-bia-bruno/inventario`) não são migrados: a estrutura mudou. Recadastre pelo catálogo.
Se o navegador bloquear algo, o console mostra "Content-Security-Policy". Nesse caso, ajuste a tag CSP no `index.html`.
