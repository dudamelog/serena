# Documentação de testes da Serena

## 1. Objetivo

Este documento define como preparar o ambiente, executar a suíte automatizada, validar os fluxos manualmente e apresentar bugs com causa, correção e evidência de regressão.

A referência funcional continua sendo `PLANO_IDENTIDADE_SERENA.md`. A estratégia baseada em risco, técnicas e rastreabilidade está em `PLANO_TESTES_ISTQB.md`. Este documento trata da preparação, reprodução e validação operacional.

## 2. Ambiente de referência

| Componente | Referência validada |
|---|---|
| Sistema | macOS arm64 |
| Node.js | 22.23.2 |
| npm | 10.9.8 |
| Banco | MySQL local |
| App | Expo 55 / React Native Web |
| API | Express 5 / Prisma 6 |
| Web | porta `8083` |
| API | porta `3333` |

O computador e o celular precisam estar no mesmo Wi-Fi para testes pela rede local.

## 3. Inicialização limpa

### 3.1. Instalar dependências

Na raiz do projeto:

```bash
npm install
npm --prefix server install
```

### 3.2. Configurar o backend

```bash
cp server/.env.example server/.env
```

No `server/.env`, configure pelo menos:

```dotenv
DATABASE_URL="mysql://USUARIO:SENHA@localhost:3306/serena"
JWT_SECRET="uma-chave-local-longa-e-exclusiva"
EMAIL_DEV_CODE="123456"
```

`RESEND_API_KEY` pode ficar vazio em desenvolvimento. Nesse caso, os fluxos de e-mail exibem o código ou token local na própria aplicação.

### 3.3. Criar e preparar o banco

Com o MySQL iniciado:

```bash
npm run server:db:create
npm run server:migrate
npm run server:seed
```

O seed restaura a conta de apresentação e é idempotente: executá-lo novamente não duplica as tarefas padrão.

Credenciais locais de apresentação:

```text
E-mail: demo@serena.app
Senha: 123456
Código local de 2FA: 123456
```

### 3.4. Iniciar API e aplicativo

Terminal 1, na raiz:

```bash
npm run server:dev
```

Terminal 2, na raiz:

```bash
npm run web
```

No computador:

```text
http://localhost:8083
```

No celular, descubra o IP Wi-Fi:

```bash
ipconfig getifaddr en0
```

Abra no celular:

```text
http://SEU-IP:8083
```

A API deve responder em:

```text
http://SEU-IP:3333/health/ready
```

Resposta saudável esperada:

```json
{"ok":true,"service":"serena-api","database":"ready"}
```

Se o app abrir no celular mas não autenticar, confirme que o bundle foi gerado pelo `npm run web` depois de conectar ao Wi-Fi atual. O IP da API é incorporado ao bundle durante a exportação.

## 4. Testes automatizados

### 4.1. Gate mínimo antes de apresentação ou commit

Execute na raiz:

```bash
npm run typecheck
npm --prefix server run build
npm --prefix server test
```

Critério de aprovação:

- TypeScript termina sem diagnóstico;
- o backend compila sem erro;
- todos os testes TAP terminam com `fail 0`;
- nenhuma conta de teste com prefixo `serena-test-` ou `serena-istqb-` permanece no banco.

### 4.2. Cobertura atual da API

Arquivos: `server/src/index.test.ts` e `server/src/istqb.test.ts`.

| Caso automatizado | Risco coberto | Asserções principais |
|---|---|---|
| Sessão e redefinição | JWT antigo continuar válido | redefinir a senha invalida o token anterior; novo login funciona; exclusão remove a conta |
| Isolamento e privacidade | usuário acessar dados de outro usuário | operações de outro proprietário retornam `404`; nota fica cifrada no banco |
| Consentimento de relatório | comentário privado vazar | relatório mensal e CSV omitem notas sem consentimento e incluem após autorização |
| CSV seguro | fórmula ser executada pela planilha | valores iniciados por `=`, `+`, `-`, `@`, tabulação ou retorno recebem prefixo seguro |
| Concorrência | pontos duplicados ou saldo negativo | 20 conclusões simultâneas creditam uma vez; duas compras simultâneas não deixam saldo negativo |
| Seed idempotente | tarefas demo duplicarem | duas execuções consecutivas deixam exatamente as três tarefas padrão |
| Cadastro e verificação | entradas inválidas ou código reutilizado criarem sessão | EP/BVA dos campos e transições pendente, verificada e código consumido |
| Humor | limite inválido, data inexistente ou duplicidade diária | humor `1..5`, nota até 5000, data civil real e atualização do registro do dia |
| Tarefas | contrato inválido ou reabertura gerar pontos extras | limites dos campos; somente `/complete` muda o estado; repetição não repontua |
| Planta | saldo ou maturidade serem ignorados | regras da tabela de decisão e teto de crescimento |
| Autorização de tarefas | edição, conclusão ou exclusão alheia | três operações retornam `404` e preservam estado e saldo |
| Relatórios e respiração | mês ou métricas incorretos; sessão inválida contabilizada | limite entre meses, dashboard, CSV e duração/padrão válidos |

Os testes de integração exigem MySQL disponível e migrações aplicadas. Eles criam usuários exclusivos e removem esses usuários ao final. `PLANO_TESTES_ISTQB.md` contém riscos, técnicas, estados, tabela de decisão e matriz de rastreabilidade.

### 4.3. Exportação web de produção

Para validar o bundle sem iniciar o servidor estático:

```bash
IP=$(ipconfig getifaddr en0)
EXPO_PUBLIC_API_URL=http://$IP:3333 npx expo export --platform web --clear
```

Critério de aprovação: o comando conclui a geração em `dist/` sem erro de bundling.

## 5. Roteiro de testes manuais

Registre cada execução como `Aprovado`, `Reprovado` ou `Bloqueado`, incluindo navegador/dispositivo, data, commit e evidência.

### TM-AUTH-001 — Login pelo teclado

**Pré-condição:** API e app ativos; usuário na tela de login.

1. Preencha `demo@serena.app`.
2. Preencha `123456` no campo de senha.
3. Mantenha o foco no campo de senha.
4. Pressione `Enter`, sem clicar em `Entrar`.

**Esperado:** a tela muda uma única vez para “Verificação por e-mail” e exibe a confirmação de envio do código.

**Regressão relacionada:** `BUG-LOGIN-001`.

### TM-AUTH-002 — Código 2FA pelo teclado

1. Na tela de verificação, informe `123456`.
2. Pressione `Enter`.

**Esperado:** o dashboard é aberto uma única vez.

### TM-AUTH-003 — Redefinição e revogação

Use uma conta descartável, não a conta demo.

1. Entre e preserve o token atual em um cliente HTTP.
2. Solicite e conclua a redefinição de senha.
3. Chame `GET /me` com o token antigo.
4. Entre com a senha nova e o segundo fator.

**Esperado:** token antigo retorna `401`; nova autenticação funciona.

### TM-ONB-001 — Tutorial contextual

1. No Perfil, escolha `Rever tutorial`.
2. Confirme o cartão de boas-vindas.
3. Toque diretamente nos alvos Humor, emoji Bom, nota, Salvar, Tarefas, Zen, SOS e Perfil.
4. Alterne entre viewport desktop e mobile durante o roteiro.

**Esperado:** o foco acompanha o alvo sem cobri-lo; não há botão intermediário de confirmação; a demonstração de humor não cria registro.

### TM-MOOD-001 — CRUD de humor

1. Registre um humor com comentário.
2. Abra `Editar registro` e altere humor e comentário.
3. Confira Histórico e Relatório.
4. Exclua o registro temporário.

**Esperado:** edição aparece nas três visualizações; exclusão remove o item; relatório mostra somente o mês-calendário atual.

### TM-TASK-001 — CRUD e pontuação

1. Crie uma tarefa média.
2. Edite título, descrição, dificuldade e categoria.
3. Conclua a tarefa uma vez.
4. Tente concluir novamente por cliente HTTP.
5. Exclua a tarefa temporária.

**Esperado:** dados editados persistem; pontos entram uma única vez; respostas repetidas mantêm usuário e saldo consistentes.

### TM-PLANT-001 — Compra concorrente

1. Use uma conta com exatamente 25 pontos.
2. Dispare duas requisições simultâneas de compra de água.

**Esperado:** uma requisição retorna `200`, outra `400`; saldo final `0`; água e crescimento aumentam uma vez.

### TM-REPORT-001 — Privacidade dos relatórios

1. Crie humor com uma nota identificável.
2. Desative `Comentários nos relatórios`.
3. Baixe CSV/PDF e abra o relatório mensal.
4. Ative a preferência e repita.

**Esperado:** a nota não aparece desautorizada e aparece autorizada; dados pertencem somente ao usuário autenticado.

### TM-EXPORT-001 — Arquivos

1. No Perfil, baixe Humor CSV, Tarefas CSV e Relatório PDF.
2. Abra os três arquivos.
3. Repita com títulos/notas iniciados por `=` e `@`.

**Esperado:** nomes e conteúdo estão corretos; planilha trata os valores como texto, não como fórmula.

### TM-CRISIS-001 — Conteúdo sem API

1. Carregue o app e abra SOS.
2. Interrompa API e internet.
3. Expanda os protocolos e avance/volte etapas.
4. Confira os números 188, 192 e 193.

**Esperado:** conteúdo e controles continuam disponíveis; links de telefone usam os números corretos.

### TM-A11Y-001 — Teclado e leitor de tela

1. Percorra login, tabs, modais, humor, tarefas e Perfil somente com teclado.
2. Verifique nome, papel, foco, seleção e estado desabilitado.
3. Repita com VoiceOver ou TalkBack.
4. No web, aplique zoom de 200%.

**Esperado:** nenhuma ação depende só de cor; foco é visível; rádios anunciam o selecionado; controles continuam alcançáveis sem sobreposição.

### TM-RESP-001 — Responsividade

Teste `320`, `360`, `390`, `768`, `1024` e `1365` px, em retrato e paisagem.

**Esperado:** `scrollWidth` não excede a largura da viewport; modais mantêm ação principal visível; menu inferior não cobre o conteúdo.

### TM-LGPD-001 — Exclusão da conta

Use apenas uma conta descartável.

1. Crie humor, tarefa e sessão de respiração.
2. No Perfil, confirme `Excluir conta e dados`.
3. Tente acessar `GET /me` com o token anterior.
4. Confira no banco as relações do usuário.

**Esperado:** retorno `401`; usuário e dados relacionados não existem mais.

### Resultado da execução manual no navegador — 1º de dezembro de 2026

Ambiente: Chromium controlado, aplicação web em `localhost:8083`, API em `localhost:3333`, viewports `320×568`, `360×800`, `390×844`, `768×1024`, `1024×768` e `1365×768`.

| Caso | Situação final | Evidência observada |
|---|---|---|
| TM-AUTH-001/002 | Aprovado | `Enter` enviou login e código uma vez; dashboard abriu com a conta demo |
| TM-ONB-001 | Aprovado após correção | oito alvos avançaram pelo controle indicado; nota e salvar não gravaram humor; desktop e mobile sem alvo coberto |
| TM-MOOD-001 | Aprovado | humor criado, alterado de Ótimo para Neutro, refletido no Histórico/Relatório e excluído |
| TM-TASK-001 | Aprovado | tarefa média criada, editada para difícil/organização, concluída com 50 pontos e excluída |
| Zen/respiração | Aprovado | quatro ciclos concluídos; perfil contabilizou uma sessão |
| TM-REPORT-001 | Aprovado após correção | comentário autorizado apareceu no relatório, CSV e PDF; sem autorização permanece omitido pela API |
| TM-EXPORT-001 | Aprovado após correção | `serena-humor.csv`, `serena-tarefas.csv` e `relatorio-serena.pdf` abriram com conteúdo esperado |
| TM-CRISIS-001 | Aprovado | protocolo avançou e voltou em modo offline; contatos 188, 192 e 193 permaneceram disponíveis |
| TM-A11Y-001 | Parcial | teclado, nomes, papéis, seleção e estados foram inspecionados; VoiceOver/TalkBack não executados nesta rodada |
| TM-RESP-001 | Aprovado após correção | `scrollWidth` igual à viewport nas seis dimensões; barra inferior coube em 320 px |
| TM-LGPD-001 | Aprovado | conta descartável excluída pela interface; token anterior retornou `401 invalid_token` |

Defeitos reproduzidos foram corrigidos no código e reexecutados no mesmo navegador. A conta descartável, seu humor, tarefa e sessão foram removidos ao final; a sessão demo foi restaurada.

## 6. Registro de bugs e resoluções

| ID | Severidade | Sintoma | Causa | Resolução | Regressão |
|---|---|---|---|---|---|
| BUG-LOGIN-001 | Alta | `Enter` no campo de senha não iniciava o login | `PasswordInput` não encaminhava `onSubmitEditing` | senha agora chama o mesmo `startAuth('login')` do botão, usa `returnKeyType="go"` e bloqueia submissão enquanto `loading` | TM-AUTH-001 |
| BUG-SEED-001 | Média | tarefas demo eram duplicadas após novos seeds | `createMany` gerava IDs aleatórios e `skipDuplicates` não tinha chave única aplicável | seed remove somente os títulos padrão da conta demo e recria IDs determinísticos; teste executa o seed duas vezes | teste de seed idempotente |
| BUG-ONB-001 | Alta | foco do tutorial ficava deslocado ou cobria controles após rolagem | medida do alvo era reutilizada entre etapas | alvo é medido novamente após etapa, rolagem e mudança de viewport | TM-ONB-001 |
| BUG-ONB-002 | Média | tutorial exigia confirmar em vez de tocar no item indicado | coachmark controlava avanço por botão próprio | avanço passou a ocorrer pelo toque no alvo real | TM-ONB-001 |
| BUG-POINTS-001 | Crítica | requisições simultâneas podiam creditar a mesma tarefa mais de uma vez | leitura de `completed` ocorria antes da transação | atualização condicional `completed=false` e crédito dentro da mesma transação | teste de concorrência |
| BUG-PLANT-001 | Crítica | compras simultâneas podiam produzir saldo negativo ou perder crescimento | validação e atualização usavam estado lido anteriormente | `UPDATE` condicional e atômico verifica saldo e atualiza inventário/crescimento | teste de concorrência |
| BUG-AUTH-001 | Alta | redefinir senha não encerrava sessões existentes | JWT não tinha versão de sessão | `sessionVersion` entra no JWT, é conferida em cada acesso e incrementa no reset | teste de sessão |
| BUG-CSV-001 | Alta | texto iniciado por fórmula podia ser interpretado pela planilha | exportação enviava texto do usuário diretamente | células perigosas recebem apóstrofo antes da serialização | teste de privacidade/CSV |
| BUG-DATE-001 | Alta | data civil inexistente, como `2026-02-30`, era aceita no humor | regex validava formato, mas não existência do dia | schema compara a data UTC normalizada com a entrada e rejeita anos fora da faixa do MySQL | TC-MOOD-EPBVA-001 |
| BUG-TASK-STATE-001 | Crítica | cliente podia concluir ou reabrir tarefa por `PATCH` e tentar pontuar novamente | schema de edição aceitava o campo controlado `completed` | edição usa schema estrito sem esse campo; somente `/complete` controla a transição | TC-TASK-EPBVA-ST-001 |
| BUG-ONB-003 | Alta | após rolagem web, o círculo apontava para uma posição antiga e o cartão cobria o campo indicado | `measureInWindow` incluía deslocamento incorreto do `ScrollView` e não acompanhava contêineres roláveis | web usa `getBoundingClientRect`, mede novamente nos ancestrais roláveis e posiciona o cartão acima de alvos baixos | TM-ONB-001 |
| BUG-REPORT-001 | Alta | comentário autorizado chegava da API, mas não aparecia no relatório mensal | tela renderizava apenas média, gráfico e distribuição | relatório mostra cartão “Comentários autorizados” e recarrega quando o consentimento muda | TM-REPORT-001 |
| BUG-EXPORT-001 | Média | navegador baixava `serena-export.csv/pdf` em vez dos nomes definidos pela API | CORS não expunha `Content-Disposition` ao `fetch` web | API expõe o cabeçalho e teste de integração preserva o contrato | TM-EXPORT-001 e TC-REPORT-USE-BVA-001 |
| BUG-RESP-001 | Alta | barra inferior produzia `scrollWidth` 337 em viewport de 320 px e cortava Perfil | cada item impunha largura mínima incompatível com seis tabs | itens podem encolher igualmente; regressão manual cobre seis viewports | TM-RESP-001 |
| BUG-A11Y-001 | Alta | ações de autenticação, perfil, respiração, SOS e celebração eram anunciadas como elementos genéricos | `Pressable` não declarava papel, nome ou estado | controles agora expõem `button`, `radio` ou `link`, além de seleção, expansão e desabilitado | TM-A11Y-001 |

## 7. Modelo para novos bugs

Copie este bloco para cada ocorrência:

```markdown
### BUG-AREA-NNN — Título curto

- Severidade: Crítica | Alta | Média | Baixa
- Estado: Aberto | Em correção | Resolvido | Reaberto
- Commit/versão:
- Ambiente: dispositivo, sistema, navegador e viewport
- Pré-condições:
- Passos para reproduzir:
  1.
  2.
  3.
- Resultado esperado:
- Resultado observado:
- Frequência: sempre | intermitente | uma vez
- Evidência: captura, vídeo, console, requisição ou log
- Causa raiz:
- Arquivos/símbolos alterados:
- Resolução:
- Teste de regressão:
- Resultado após correção:
```

Não use apenas “não funciona”. Registre a ação exata, o estado anterior, a resposta observada e o impacto para o usuário.

## 8. Roteiro de apresentação de uma correção

1. Identifique o bug pelo ID e impacto.
2. Mostre os passos mínimos e a evidência anterior à correção.
3. Explique a causa em uma frase, apontando arquivo e símbolo.
4. Mostre a mudança de comportamento, não somente o código.
5. Execute o teste de regressão relacionado.
6. Mostre o resultado automatizado ou manual e o estado final.
7. Informe riscos residuais e plataformas ainda não verificadas.

Para `BUG-LOGIN-001`, a demonstração deve preencher a senha, pressionar `Enter` e chegar à tela de 2FA sem clicar no botão.

## 9. Evidências que devem acompanhar a entrega

- hash do commit testado;
- saída do typecheck, build e testes da API;
- navegador/dispositivo e viewport usados;
- captura ou vídeo do fluxo manual;
- status de `/health/ready`;
- confirmação de que dados temporários foram removidos;
- limitações não verificadas, especialmente Android/iOS físicos e infraestrutura de produção.

## 10. Critério de encerramento

Um bug só pode ser marcado como resolvido quando:

- a causa raiz foi corrigida, não apenas ocultada;
- o cenário original passa;
- fluxos adjacentes relevantes foram verificados;
- existe teste automatizado ou roteiro manual de regressão;
- nenhum dado temporário permanece;
- documentação e evidências foram atualizadas.
