# Tutorial de Execucao e Logica do MVP Serena

Este documento explica como rodar o MVP localmente, como acessar pelo celular na mesma rede e qual e a logica por tras das principais features do projeto.

## 1. Visao geral

O Serena e um aplicativo mobile feito com Expo, React Native e Expo Router. Para a apresentacao do MVP, a versao principal e a versao web estatica gerada pelo Expo, acessada no navegador do celular pelo IP local da maquina.

Arquitetura atual:

- Frontend: Expo + React Native + Expo Router.
- Visualizacao no celular via web: build estatico servido em `http://SEU-IP:8083`.
- Backend: Node.js + Express + TypeScript.
- Banco: MySQL local com Prisma ORM.
- E-mails: Resend no backend.
- Autenticacao: cadastro, confirmacao por e-mail, login com codigo 2FA e deteccao simples de novo dispositivo.
- Dados do app: autenticacao usa backend real; humor e tarefas ainda ficam em armazenamento local no frontend, com endpoints de backend ja criados para a proxima integracao.

Pastas principais:

```text
.
├── app/                         # Rotas do Expo Router
├── src/mobile/                  # Componentes, telas, contexto e servicos do app
├── logo serena/                # Ativos vetoriais oficiais da marca
│   ├── Ativo 1.svg             # Assinatura Serena
│   └── Ativo 2.svg             # Símbolo isolado
├── server/                      # API Express, Prisma, MySQL e Resend
├── scripts/serve-web.mjs        # Servidor estatico da versao web exportada
└── TUTORIAL_EXECUCAO_E_LOGICA.md
```

## 2. Pre-requisitos

Instale antes:

- Node.js recente.
- npm.
- MySQL local.
- Opcional: conta no Resend para envio real de e-mails.

No macOS com Homebrew, um jeito simples de subir o MySQL e:

```bash
brew install mysql
brew services start mysql
```

Se o MySQL ja estiver instalado, confirme se ele esta rodando:

```bash
mysql --version
```

## 3. Instalacao inicial

Rode na raiz do projeto:

```bash
cd "/Users/nekobytes/Documents/serena/Plataforma de Suporte Emocional"
npm install
```

Instale tambem as dependencias do backend:

```bash
cd "/Users/nekobytes/Documents/serena/Plataforma de Suporte Emocional/server"
npm install
```

Depois volte para a raiz:

```bash
cd "/Users/nekobytes/Documents/serena/Plataforma de Suporte Emocional"
```

## 4. Configurar o backend

O backend fica na pasta `server/`. O arquivo de ambiente fica em `server/.env`.

Se ainda nao existir, crie a partir do exemplo:

```bash
cp server/.env.example server/.env
```

Exemplo de configuracao:

```env
DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/serena"
JWT_SECRET="troque-este-segredo-em-desenvolvimento"
APP_URL="http://SEU-IP-LOCAL:8083"
API_URL="http://SEU-IP-LOCAL:3333"
PORT=3333
RESEND_API_KEY=""
EMAIL_FROM="Serena <onboarding@resend.dev>"
EMAIL_DEV_CODE="123456"
```

Notas importantes:

- Troque `SUA_SENHA` pela senha do usuario `root` do MySQL.
- `APP_URL` deve apontar para o endereco do app no navegador.
- `API_URL` deve apontar para o backend.
- Para ver seu IP local no macOS:

```bash
ipconfig getifaddr en0
```

Se o IP for `192.168.0.55`, use:

```env
APP_URL="http://192.168.0.55:8083"
API_URL="http://192.168.0.55:3333"
```

## 5. Criar banco, migrar e popular dados

Rode estes comandos na raiz do projeto:

```bash
npm run server:db:create
npm run server:migrate
npm run server:seed
```

Esses scripts chamam os scripts de dentro de `server/`.

Equivalente rodando dentro de `server/`:

```bash
cd server
npm run db:create
npm run prisma:migrate
npm run prisma:seed
```

O seed cria um usuario de demonstracao:

```text
E-mail: demo@serena.app
Senha: 123456
```

Mesmo o usuario demo tendo e-mail verificado, o login ainda pede codigo 2FA. Sem `RESEND_API_KEY`, o codigo local e `123456`.

## 6. Rodar backend e app

Use dois terminais.

Terminal 1, na raiz do projeto:

```bash
npm run server:dev
```

Esse comando inicia a API em:

```text
http://SEU-IP-LOCAL:3333
```

Terminal 2, tambem na raiz:

```bash
npm run web
```

Esse comando:

1. Exporta a versao web estatica do Expo.
2. Gera a pasta `dist/`.
3. Serve o app na porta `8083`.

No final ele mostra algo assim:

```text
Serena MVP pronto: http://192.168.0.55:8083
```

Abra esse endereco no navegador do celular.

## 7. Acessar pelo celular

Para funcionar no celular:

1. Computador e celular precisam estar no mesmo Wi-Fi.
2. O backend deve estar rodando na porta `3333`.
3. O app web deve estar rodando na porta `8083`.
4. No celular, abra o IP local do computador, nao use `localhost`.

Exemplo:

```text
http://192.168.0.55:8083
```

Se o IP mudar, rode de novo:

```bash
ipconfig getifaddr en0
```

Depois reinicie:

```bash
npm run server:dev
npm run web
```

## 8. Rodar em modo apresentacao com tmux

Se quiser deixar o app rodando sem prender o terminal, use `tmux`.

Servidor web:

```bash
tmux new-session -d -s serena-web 'cd "/Users/nekobytes/Documents/serena/Plataforma de Suporte Emocional" && node scripts/serve-web.mjs 8083'
```

Verificar sessoes:

```bash
tmux ls
```

Parar o servidor web:

```bash
tmux kill-session -t serena-web
```

Se quiser fazer o mesmo com a API:

```bash
tmux new-session -d -s serena-api 'cd "/Users/nekobytes/Documents/serena/Plataforma de Suporte Emocional" && npm run server:dev'
```

Parar:

```bash
tmux kill-session -t serena-api
```

## 9. Validacao rapida

Checar TypeScript do app:

```bash
npm run typecheck
```

Checar build do backend:

```bash
npm --prefix server run build
```

Checar API:

```bash
curl http://SEU-IP-LOCAL:3333/health
```

Resposta esperada:

```json
{"ok":true,"service":"serena-api"}
```

Checar app:

```bash
curl -I http://SEU-IP-LOCAL:8083
```

Resposta esperada:

```text
HTTP/1.1 200 OK
```

## 10. Logica das rotas do app

As rotas ficam em `app/` e usam Expo Router.

Rotas principais:

```text
app/login.tsx              # Tela de login/cadastro/2FA
app/(tabs)/index.tsx       # Inicio / dashboard
app/(tabs)/humor.tsx       # Registro de humor
app/(tabs)/tarefas.tsx     # Tarefas e conquistas
app/(tabs)/crise.tsx       # Central SOS
app/(tabs)/bem-estar.tsx   # Respiracao e mindfulness
app/(tabs)/perfil.tsx      # Perfil, resumo e exportacoes
```

A protecao de rotas fica em `app/(tabs)/_layout.tsx`:

- Se o app ainda esta hidratando dados locais, mostra loading.
- Se nao existe sessao, redireciona para `/login`.
- Se existe sessao, mostra as tabs.

A tela de login fica fora das tabs para evitar que usuario nao autenticado navegue no app.

## 11. Logica da UI

Arquivos principais:

```text
src/mobile/theme.ts
src/mobile/components/ui.tsx
src/mobile/components/SerenaLogo.tsx
```

`theme.ts` centraliza:

- Cores.
- Fontes.
- Raios de borda.
- Sombras.
- Efeitos de glass/liquid nos botoes.

`components/ui.tsx` centraliza componentes reutilizaveis:

- `Logo`
- `AppHeader`
- `LoadingScreen`
- `ScreenScroll`
- `Card`
- `GradientButton`
- `SegmentedControl`
- `StatBox`
- `Chip`
- `MiniBars`

O app renderiza as duas variantes vetoriais oficiais:

```text
logo serena/Ativo 1.svg
logo serena/Ativo 2.svg
```

`SerenaLogo.tsx` preserva os paths, as proporções e os preenchimentos dos SVGs. A assinatura aparece em login, carregamento e perfil; o símbolo isolado aparece no header e nos ícones da aplicação.

### Animacoes de toque

A funcao `touchFeedback` aplica uma resposta visual nos componentes clicaveis:

- leve aumento de escala ao pressionar;
- pequena reducao de opacidade;
- sensacao parecida com respiracao.

Campos de texto nao usam liquid glass. Eles ficam solidos para leitura melhor e para evitar conflito visual durante digitacao.

## 12. Logica de autenticacao

Arquivos envolvidos:

```text
src/mobile/screens/LoginScreen.tsx
src/mobile/context/AppContext.tsx
src/mobile/services/api.ts
server/src/index.ts
server/prisma/schema.prisma
```

### Cadastro

Fluxo:

1. Usuario preenche nome, e-mail e senha.
2. Front chama `POST /auth/register`.
3. Backend valida os dados com Zod.
4. Backend normaliza o e-mail para minusculo.
5. Backend cria hash da senha com `bcrypt.hash(senha, 12)`.
6. Backend cria ou atualiza o usuario no MySQL.
7. Backend cria um codigo em `AuthCode`.
8. O codigo e salvo como hash SHA-256, nao em texto puro.
9. Backend envia e-mail pelo Resend com codigo e link de confirmacao.
10. Front mostra a tela de verificacao por codigo.

Endpoint:

```text
POST /auth/register
```

Tabela usada:

```text
User
AuthCode
```

### Confirmacao de e-mail

Existem dois jeitos:

1. Digitar o codigo de 6 digitos no app.
2. Clicar no link enviado por e-mail.

Codigo no app:

```text
POST /auth/verify-email
```

Link do e-mail:

```text
GET /auth/verify-email?email=...&token=...
```

Ao confirmar:

- `User.emailVerified` vira `true`.
- O codigo em `AuthCode` e marcado como consumido.
- O dispositivo atual e salvo em `UserDevice` como confiavel.
- O backend retorna um JWT para a sessao.

### Login

Fluxo:

1. Usuario informa e-mail e senha.
2. Front chama `POST /auth/login`.
3. Backend busca usuario por e-mail.
4. Backend compara a senha com `bcrypt.compare`.
5. Se a senha estiver errada, retorna `invalid_credentials`.
6. Se o e-mail nao estiver verificado, reenvia confirmacao.
7. Se estiver tudo certo, backend gera codigo de login.
8. Se o dispositivo for novo, o codigo tem finalidade `NEW_DEVICE`.
9. Se o dispositivo ja for confiavel, o codigo tem finalidade `LOGIN`.
10. Usuario digita o codigo no app.
11. Front chama `POST /auth/2fa/verify`.
12. Backend valida o codigo e retorna JWT.

Endpoints:

```text
POST /auth/login
POST /auth/2fa/verify
```

### Novo dispositivo

O frontend cria um identificador local simples:

```text
serena_mobile_device_key
```

Esse valor fica no armazenamento local do app. O backend recebe esse identificador, aplica hash e salva em:

```text
UserDevice
```

Se o login vier de um dispositivo ainda nao conhecido:

- o backend trata como `NEW_DEVICE`;
- envia codigo por e-mail;
- ao validar, o dispositivo passa a ser confiavel.

Isso e simples o bastante para o MVP e evita coletar dados sensiveis do aparelho.

### Recuperacao de senha

Endpoints ja existem no backend:

```text
POST /auth/forgot-password
POST /auth/reset-password
```

Fluxo:

- `forgot-password` gera um token temporario.
- O token e salvo como hash em `AuthCode`.
- O e-mail recebe um link.
- `reset-password` valida o token e salva uma nova senha com bcrypt.

Observacao: a tela visual de recuperacao ainda pode ser evoluida para consumir esse fluxo completo.

## 13. E-mails com Resend

O envio de e-mails acontece apenas no backend, nunca no frontend.

Arquivo:

```text
server/src/index.ts
```

Funcao principal:

```text
sendEmail(to, subject, html)
```

Se `RESEND_API_KEY` estiver preenchida:

- usa Resend para envio real;
- erros de entrega retornam `email_delivery_failed`.

Se `RESEND_API_KEY` estiver vazia:

- o backend nao envia e-mail real;
- usa `EMAIL_DEV_CODE`, por padrao `123456`;
- esse modo e bom para apresentacao local sem depender de dominio.

Para envio real para varios usuarios, o ideal e configurar um dominio no Resend e trocar:

```env
EMAIL_FROM="Serena <noreply@seudominio.com>"
```

Sem dominio proprio, use o modo de desenvolvimento ou limite os testes aos destinatarios permitidos pela sua conta do Resend.

## 14. Sessao e armazenamento local

Arquivo:

```text
src/mobile/storage.ts
```

O app usa `@react-native-async-storage/async-storage`, que funciona tanto no React Native quanto no Expo Web.

Chaves principais:

```text
serena_mobile_logged_in
serena_mobile_token
serena_mobile_user
serena_mobile_mood
serena_mobile_tasks
serena_mobile_device_key
```

O token JWT e salvo localmente para manter a sessao. Ao fazer logout, o app remove:

```text
serena_mobile_logged_in
serena_mobile_token
```

Atencao: para um app real publicado, seria melhor usar armazenamento seguro no mobile nativo, como SecureStore, mas para o MVP e apresentacao web o AsyncStorage atende bem.

## 15. Logica do banco de dados

Arquivo:

```text
server/prisma/schema.prisma
```

Modelos:

### User

Guarda dados principais do usuario:

- nome;
- e-mail unico;
- senha criptografada em `passwordHash`;
- e-mail verificado;
- pontos;
- streak;
- sessoes de respiracao.

### UserDevice

Guarda dispositivos conhecidos:

- usuario;
- chave do dispositivo em hash;
- label simples, como `Navegador local`;
- se e confiavel;
- ultimo acesso.

### AuthCode

Guarda codigos temporarios:

- confirmacao de e-mail;
- login;
- novo dispositivo;
- reset de senha.

O codigo nunca e salvo puro. O banco guarda apenas `codeHash`.

### MoodEntry

Guarda humor por dia:

- data;
- valor de humor de 1 a 5;
- nota opcional.

Existe uma regra unica por usuario e data, evitando duplicar o registro do mesmo dia.

### Task

Guarda tarefas:

- titulo;
- descricao;
- pontos;
- dificuldade;
- categoria;
- status de conclusao.

### Achievement

Guarda conquistas persistidas por usuario. No frontend, as conquistas atuais tambem sao calculadas a partir dos pontos.

### BreathingSession

Guarda sessoes de respiracao:

- padrao usado;
- duracao em segundos;
- data.

### ReportSummary

Modelo preparado para resumos consolidados:

- media de humor;
- quantidade de registros;
- tarefas concluidas;
- pontos no periodo.

## 16. Logica do dashboard

Arquivo:

```text
src/mobile/screens/DashboardScreen.tsx
```

O dashboard combina dados do usuario, humor, tarefas e conquistas.

Ele calcula:

- primeiro nome do usuario;
- humor do dia;
- tarefas pendentes;
- tarefas concluidas hoje;
- nivel atual;
- progresso ate o proximo nivel;
- conquistas desbloqueadas;
- barras de humor dos ultimos 7 dias.

Formula do nivel:

```text
nivel = floor(pontos / 500) + 1
```

Progresso:

```text
progresso = (pontos % 500) / 500
```

O botao `Registrar humor` leva para a rota:

```text
/humor
```

## 17. Logica do humor

Arquivo:

```text
src/mobile/screens/MoodScreen.tsx
```

O usuario escolhe um humor de 1 a 5:

```text
1 = Muito ruim
2 = Ruim
3 = Neutro
4 = Bom
5 = Otimo
```

Tambem pode escrever uma nota opcional.

Hoje, a tela salva no estado local do app por meio do `AppContext`:

```text
addMoodEntry
updateMoodEntry
deleteMoodEntry
```

O backend ja tem endpoints equivalentes:

```text
GET    /moods
POST   /moods
PATCH  /moods/:id
DELETE /moods/:id
```

Proxima evolucao natural:

- trocar as funcoes locais do `AppContext` por chamadas autenticadas para esses endpoints;
- carregar os registros do backend ao entrar no app.

## 18. Logica das tarefas e gamificacao

Arquivo:

```text
src/mobile/screens/TasksScreen.tsx
```

Cada tarefa possui:

- titulo;
- descricao opcional;
- dificuldade;
- pontos;
- categoria;
- status de concluida.

Dificuldades:

```text
easy   = 10 pontos
medium = 25 pontos
hard   = 50 pontos
```

Ao concluir uma tarefa:

1. O app marca a tarefa como concluida.
2. Define `completedAt`.
3. Soma os pontos da tarefa ao usuario.
4. Mostra uma mensagem positiva.
5. Permite escolher uma motivacao.

Hoje, essa logica roda localmente no frontend. O backend ja tem endpoints:

```text
GET    /tasks
POST   /tasks
PATCH  /tasks/:id
POST   /tasks/:id/complete
DELETE /tasks/:id
```

O endpoint `/tasks/:id/complete` tambem incrementa pontos do usuario no banco.

## 19. Logica das conquistas

Arquivo:

```text
src/mobile/context/AppContext.tsx
```

No frontend, as conquistas sao calculadas com base nos pontos do usuario.

Exemplo:

```text
Primeiro Passo      = 10 pontos
Em Ritmo            = 100 pontos
Produtiva           = 250 pontos
Focada              = 500 pontos
Equilibrada         = 1000 pontos
Mestre do Foco      = 2500 pontos
```

Regra:

```text
achievement.unlocked = user.points >= achievement.pointsRequired
```

Isso deixa o MVP simples e facil de apresentar.

## 20. Logica da Central SOS

Arquivo:

```text
src/mobile/screens/CrisisScreen.tsx
```

A Central SOS possui:

- mensagem de acolhimento;
- contatos de emergencia;
- botao para respiracao guiada;
- protocolos passo a passo.

Contatos:

```text
CVV       188
SAMU      192
Bombeiros 193
```

Ao tocar em um contato, o app usa:

```text
Linking.openURL("tel:NUMERO")
```

Protocolos incluidos:

- Tecnica 5-4-3-2-1;
- Respiracao Quadrada;
- Ataque de Panico;
- Reestruturacao Cognitiva.

Cada protocolo tem passos navegaveis com botoes `Anterior` e `Proximo`.

## 21. Logica da Central Zen

Arquivo:

```text
src/mobile/screens/WellbeingScreen.tsx
```

A Central Zen possui tecnicas de respiracao e praticas de mindfulness.

Padroes de respiracao:

```text
Respiracao Quadrada: 4 / 4 / 4 / 4
Tecnica 4-7-8:      4 / 7 / 8
Respiracao Calmante: 4 / 8
```

Cada padrao possui fases:

- `Inspire`
- `Segure`
- `Expire`
- `Segure`, quando aplicavel

A animacao usa `Animated.Value`:

```text
breathScale
haloScale
haloOpacity
```

Regra visual:

- em `Inspire`, o circulo aumenta;
- em `Expire`, o circulo diminui;
- em `Segure` depois de inspirar, ele se mantem expandido;
- em `Segure` depois de expirar, ele se mantem contraido;
- o halo acompanha a respiracao com opacidade suave.

Cada sessao completa possui 4 ciclos:

```text
targetCycles = 4
```

Quando termina:

- a sessao para;
- aparece estado de conclusao;
- incrementa o contador de sessoes de respiracao do usuario.

Hoje esse incremento e local no frontend. O backend ja possui:

```text
POST /wellbeing/sessions
```

## 22. Logica do perfil

Arquivo:

```text
src/mobile/screens/ProfileScreen.tsx
```

O perfil mostra:

- logo;
- iniciais do usuario;
- nome;
- e-mail;
- nivel;
- pontos;
- streak;
- tarefas concluidas;
- sessoes de respiracao;
- conquistas;
- resumo de humor.

Tambem possui links para exportacao:

```text
/exports/mood.csv
/exports/user-report.pdf
```

Esses links abrem via:

```text
Linking.openURL(url)
```

Atencao: esses endpoints exigem token JWT no header `Authorization`. No browser simples, abrir direto pode nao enviar token. Para a proxima versao, o ideal e criar uma funcao de download autenticado no frontend.

## 23. Relatorios, CSV, PDF e BI

Endpoints no backend:

```text
GET /reports/dashboard
GET /reports/mood-monthly
GET /exports/mood.csv
GET /exports/tasks.csv
GET /exports/user-report.pdf
GET /bi/user-summary.csv
```

### CSV

O backend usa:

```text
csv-stringify
```

Arquivos gerados:

- `serena-humor.csv`
- `serena-tarefas.csv`
- `serena-bi-summary.csv`

### PDF

O backend usa:

```text
pdfkit
```

O PDF inclui:

- nome;
- e-mail;
- data de geracao;
- quantidade de registros de humor;
- media de humor;
- tarefas concluidas;
- pontos;
- sessoes de respiracao;
- aviso de cuidado com dados sensiveis.

### BI

Para Power BI, Looker Studio ou Metabase, o MVP usa CSV/API simples:

```text
GET /bi/user-summary.csv
```

Isso evita complexidade de OAuth, workspace e publicacao dentro do Power BI no primeiro ciclo.

## 24. Endpoints principais

Saude:

```text
GET /health
```

Autenticacao:

```text
POST /auth/register
POST /auth/verify-email
GET  /auth/verify-email
POST /auth/verify-email/resend
POST /auth/login
POST /auth/2fa/verify
POST /auth/forgot-password
POST /auth/reset-password
GET  /me
```

Humor:

```text
GET    /moods
POST   /moods
PATCH  /moods/:id
DELETE /moods/:id
```

Tarefas:

```text
GET    /tasks
POST   /tasks
PATCH  /tasks/:id
POST   /tasks/:id/complete
DELETE /tasks/:id
```

Bem-estar:

```text
POST /wellbeing/sessions
```

Relatorios:

```text
GET /reports/dashboard
GET /reports/mood-monthly
GET /exports/mood.csv
GET /exports/tasks.csv
GET /exports/user-report.pdf
GET /bi/user-summary.csv
```

## 25. Teste manual recomendado

Antes da apresentacao:

1. Rodar MySQL.
2. Rodar backend.
3. Rodar app web.
4. Abrir `http://SEU-IP:8083` no celular.
5. Criar conta.
6. Confirmar codigo de e-mail.
7. Entrar no app.
8. Registrar humor.
9. Criar tarefa.
10. Concluir tarefa e ver pontos.
11. Abrir Central Zen.
12. Iniciar respiracao e observar ciclos.
13. Abrir Central SOS e testar protocolos.
14. Abrir Perfil.
15. Validar que o nome do usuario aparece.

## 26. Problemas comuns

### `cd backend` nao funciona

A pasta correta e:

```bash
cd server
```

### `npm run server:db:create` nao funciona dentro de `server`

Esse script existe na raiz. Dentro de `server`, use:

```bash
npm run db:create
npm run prisma:migrate
npm run prisma:seed
```

Na raiz, use:

```bash
npm run server:db:create
npm run server:migrate
npm run server:seed
```

### Celular nao abre o app

Verifique:

- celular e computador no mesmo Wi-Fi;
- use IP local, nao `localhost`;
- app rodando na porta `8083`;
- firewall liberando conexao local;
- IP nao mudou.

Comandos:

```bash
ipconfig getifaddr en0
curl -I http://SEU-IP:8083
```

### API nao responde

Verifique:

```bash
curl http://SEU-IP:3333/health
```

Se nao responder, rode:

```bash
npm run server:dev
```

### Porta ocupada

Para liberar a porta `8083`:

```bash
lsof -tiTCP:8083 -sTCP:LISTEN | xargs -r kill
```

Para liberar a porta `3333`:

```bash
lsof -tiTCP:3333 -sTCP:LISTEN | xargs -r kill
```

### E-mail nao chega

Verifique:

- `RESEND_API_KEY` esta correta;
- `EMAIL_FROM` esta autorizado no Resend;
- destinatario e permitido pela conta;
- caixa de spam;
- backend nao retornou `email_delivery_failed`.

Para apresentacao local sem depender de e-mail real:

```env
RESEND_API_KEY=""
EMAIL_DEV_CODE="123456"
```

Assim o app usa o codigo `123456`.

### MySQL da acesso negado

Revise:

```env
DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/serena"
```

Teste o login:

```bash
mysql -u root -p
```

## 27. O que ainda pode evoluir depois do MVP

Itens naturais para a proxima etapa:

- ligar humor do frontend aos endpoints `/moods`;
- ligar tarefas do frontend aos endpoints `/tasks`;
- ligar sessoes de respiracao ao endpoint `/wellbeing/sessions`;
- implementar download autenticado de CSV/PDF pelo frontend;
- criar tela completa de recuperacao de senha;
- usar SecureStore em builds nativos;
- melhorar regras de streak;
- criar painel administrativo ou BI com dados consolidados.

## 28. Resumo para apresentar

O Serena e um MVP mobile de suporte emocional com:

- cadastro e login com e-mail;
- senha criptografada no banco;
- 2FA por codigo;
- deteccao de novo dispositivo;
- dashboard personalizado;
- registro de humor;
- tarefas gamificadas;
- conquistas por pontos;
- Central SOS com protocolos;
- Central Zen com animacao de respiracao;
- perfil com resumo;
- backend com MySQL local;
- exportacao CSV/PDF preparada;
- compatibilidade futura com BI via CSV/API.

Para rodar no dia da apresentacao:

```bash
cd "/Users/nekobytes/Documents/serena/Plataforma de Suporte Emocional"
npm run server:dev
```

Em outro terminal:

```bash
cd "/Users/nekobytes/Documents/serena/Plataforma de Suporte Emocional"
npm run web
```

No celular:

```text
http://SEU-IP-LOCAL:8083
```

