# Serena - Plataforma de Suporte Emocional

Aplicativo mobile em React Native/Expo para apoio a autogestao emocional, tarefas gamificadas, protocolos de crise e bem-estar. O app tambem roda no navegador pelo Expo Web, permitindo visualizar o mobile pelo PC sem manter a antiga moldura de prototipo.

## App mobile

```bash
npm install
npm run web
```

Scripts disponiveis:

- `npm run start`: abre o Expo.
- `npm run web`: exporta a versao estatica do MVP e serve no navegador/rede local para acessar pelo celular.
- `npm run android`: abre no Android.
- `npm run ios`: abre no iOS.

O app usa o backend local para cadastro/login. Humor e tarefas ainda mantem armazenamento local temporario enquanto a integracao completa da API evolui.

## Acessar Pelo Celular Na Mesma Rede

Com o computador e o celular no mesmo Wi-Fi, rode dois terminais na raiz do projeto:

```bash
npm run server:dev
```

```bash
npm run web
```

Depois abra no navegador do celular o endereco exibido pelo Expo, normalmente:

```text
http://SEU-IP-LOCAL:8083
```

No Mac atual, o IP local pode ser visto com:

```bash
ipconfig getifaddr en0
```

## Backend sem Docker

O backend fica em `server/` e usa Express, Prisma, MySQL local e Resend.

```bash
cd server
cp .env.example .env
npm install
npm run db:create
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

Configure `DATABASE_URL` no `.env` apontando para um MySQL local com a senha correta. Configure `RESEND_API_KEY` para envio real de e-mails; sem essa chave, a API roda normalmente, pula o envio e usa `EMAIL_DEV_CODE=123456` no ambiente local.

Endpoints principais:

- `POST /auth/register`
- `GET /auth/verify-email`
- `POST /auth/verify-email`
- `POST /auth/verify-email/resend`
- `POST /auth/login`
- `POST /auth/2fa/verify`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /me`
- `GET/POST/PATCH/DELETE /moods`
- `GET/POST/PATCH/DELETE /tasks`
- `POST /tasks/:id/complete`
- `GET /exports/mood.csv`
- `GET /exports/tasks.csv`
- `GET /exports/user-report.pdf`
- `GET /bi/user-summary.csv`

## Relatorios e BI

O primeiro ciclo entrega CSV e PDF pelo backend. Power BI, Looker Studio ou Metabase podem consumir o CSV/API de resumo sem exigir integracao complexa por workspace ou OAuth.
