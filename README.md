# Mentor de Esportes (Fase 1)

Perfil, triagem de saúde, equipamentos por local e catálogo de exercícios com imagens.

## Publicar
1. Envie o conteúdo desta pasta para um repositório no GitHub.
2. Firebase: crie um projeto **novo**; ative Authentication > Google; crie o Firestore.
3. Cole `firestore.rules` em Firestore > Regras, trocando `SEU_EMAIL@gmail.com`.
4. Vercel: importe o repositório (framework Vite) e cadastre as variáveis de `.env.example`.
5. Firebase > Authentication > Configurações > Domínios autorizados: adicione o domínio da Vercel.
6. No Android, abra o site no Chrome > menu > Instalar app.

A chave do Gemini é criada no Google AI Studio. Sem Firebase, o app roda em modo local
(dados só no aparelho, sem tradução).

## Rodar no computador
`npm install` e `npm run dev` (a tradução só funciona na Vercel ou com `vercel dev`).

## Fonte dos exercícios
[free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense), em versão fixa.
