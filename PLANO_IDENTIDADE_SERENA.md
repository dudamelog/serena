# Plano de Identidade Visual Serena

## Regra de prioridade

A única fonte de prioridade deste plano é **“Ata de Reunião - Projeto de Extensão III”**. Os documentos **“Modelo de Especificação de Novos Requisitos”** e **“Projeto Tecnologias para Front-End Avançado”** foram tratados apenas como contexto. O diretório `logo serena` fornece os novos ativos visuais, mas não cria prioridades por si só.

Os números abaixo indicam ordem de execução deduzida das dependências registradas na ata; não são classificações declaradas literalmente no documento.

## Inventário da nova marca

| Ativo | Função observada | Cor incorporada |
|---|---|---|
| `logo serena/Ativo 1.svg` | Símbolo com o nome “Serena” | `#81A0FB` |
| `logo serena/Ativo 2.svg` | Símbolo isolado | `#F2F5FE` |

Os dois SVGs devem ser consumidos como fontes oficiais, sem redesenho ou recoloração antes da consolidação no Figma.

## Prioridades rastreadas à ata

| Ordem | Prioridade | Resultado esperado | Rastreabilidade na ata |
|---:|---|---|---|
| 1 | Ajustar o backlog da migração visual | Um épico de identidade visual dividido em ativos de marca, tokens, componentes, telas e validação de acessibilidade, na ordem deste plano | **27/04/2026 — Pauta:** “Ajuste do Backlog”; **08/04/2026 — Pauta:** “Ajuste do backlog” |
| 2 | Consolidar a identidade e finalizar as interfaces no Figma | Arquivo de design aprovado com aplicação dos novos SVGs, paleta, tipografia, componentes e estados de interface; nenhuma migração de front-end começa antes dessa saída | **27/04/2026 — Pauta:** “Finalização do design no Figma do projeto”; **08/04/2026 — Encaminhamento:** “Finalização das interfaces no Figma, para começar o desenvolvimento front-end”; **17/03/2026 — Pauta:** criação da logo, escolha das cores e escolha das fontes |
| 3 | Formalizar os fundamentos visuais em tokens | Uma única definição de cores, tipografia e uso dos dois logotipos, eliminando decisões visuais dispersas durante a implementação | **17/03/2026 — Pauta:** primária `#D394FD`; secundárias `#FD80DC` e `#78CFFD`; neutras branca e preta; títulos em IBM Plex Sans Condensed; corpo em Sora |
| 4 | Aplicar a identidade consolidada no front-end | Componentes e telas existentes passam a usar os ativos e tokens aprovados, sem alterar fluxos ou requisitos funcionais | **27/04/2026 — Encaminhamento:** “Começar o desenvolvimento front-end”; **08/04/2026 — Encaminhamento:** finalizar as interfaces no Figma para então começar o front-end |
| 5 | Validar contraste, legibilidade e consistência | Evidências de contraste compatível com WCAG, legibilidade das fontes e uso consistente da marca nas telas aprovadas | **17/03/2026 — Pauta / Cores Neutras:** branco e preto para fundos, bordas e tipografia, “garantindo contraste e legibilidade (em conformidade com o padrão de acessibilidade WCAG)” |

## Sequência de execução

### Fase 1 — Backlog e contrato visual

1. Criar o épico de migração visual e os itens correspondentes às prioridades 2 a 5.
2. Registrar no Figma os usos dos ativos:
   - `Ativo 1.svg`: assinatura completa da marca;
   - `Ativo 2.svg`: símbolo para espaços compactos.
3. Registrar a paleta e a tipografia definidas na reunião de 17/03/2026.
4. Resolver no Figma a diferença entre as cores incorporadas aos SVGs (`#81A0FB` e `#F2F5FE`) e a paleta registrada na ata (`#D394FD`, `#FD80DC`, `#78CFFD`, branco e preto).
5. Aprovar componentes, estados e telas antes de abrir a etapa de implementação.

**Critério de saída:** backlog ordenado e identidade aprovada no Figma, incluindo uma decisão explícita sobre a relação entre as cores dos SVGs e os tokens da interface.

### Fase 2 — Fundação no front-end

1. Centralizar cores e tipografia em tokens; não espalhar valores literais pelos componentes.
2. Disponibilizar IBM Plex Sans Condensed para títulos e Sora para corpo de texto.
3. Criar uma única integração reutilizável para cada variante do logotipo, preservando os SVGs originais.
4. Aplicar os tokens aos componentes compartilhados antes de migrar telas individualmente.

**Critério de saída:** componentes compartilhados usam somente os ativos e tokens aprovados, sem mudança de comportamento funcional.

### Fase 3 — Migração das interfaces

1. Migrar as telas na mesma ordem aprovada no backlog.
2. Comparar cada tela implementada com sua versão final no Figma.
3. Remover estilos visuais substituídos após a migração de todos os consumidores; não manter dois sistemas de identidade em paralelo.

**Critério de saída:** todas as telas previstas no backlog usam a nova identidade, sem estilos antigos ativos.

### Fase 4 — Validação

1. Verificar contraste de texto, ícones, bordas e estados interativos conforme WCAG.
2. Verificar legibilidade de títulos e corpo nos tamanhos de tela suportados.
3. Conferir a variante correta do logotipo em cada superfície e a ausência de distorção ou recoloração não aprovada.
4. Registrar evidências visuais das telas finais para homologação.

**Critério de saída:** nenhuma falha de contraste ou legibilidade e comparação visual aprovada contra o Figma.

## Decisão visual aplicada

Os preenchimentos oficiais dos SVGs foram preservados: `#81A0FB` identifica a marca e `#F2F5FE` compõe o símbolo isolado. A paleta registrada na ata de 17/03/2026 continua como paleta funcional: `#D394FD` para ações primárias, `#FD80DC` e `#78CFFD` para acentos, com branco e preto nos neutros. Variantes mais escuras existem somente para texto, ícones, bordas e estados que exigem contraste; elas não recolorem os logotipos.

## Estado de implementação

- **Prioridade 2 — ativos oficiais:** `src/mobile/components/SerenaLogo.tsx` renderiza a assinatura e o símbolo sem distorção; login, carregamento, header, perfil, splash e ícones apontam para a variante apropriada.
- **Prioridade 3 — fundamentos:** `src/mobile/theme.ts` centraliza a paleta, os gradientes, IBM Plex Sans Condensed para títulos, Sora para corpo e os pares de cor acessíveis.
- **Prioridade 4 — componentes e telas:** os componentes compartilhados, as seis áreas da navegação, autenticação e estados interativos usam exclusivamente os tokens centralizados.
- **Prioridade 5 — validação:** o TypeScript compila sem erros, a exportação web conclui e login, dashboard e perfil foram inspecionados na interface real em larguras desktop e mobile, sem erros de página ou console.

Nos pares de texto e interface auditados, o menor contraste é `4,51:1` (`softMuted` sobre o fundo da aplicação). Texto escuro sobre os acentos oficiais varia de `6,79:1` a `9,86:1`; texto claro sobre estados escuros varia de `4,84:1` a `5,35:1`.

## Matriz de requisitos implementados

Esta matriz registra a solicitação posterior de implementar também os requisitos funcionais e não funcionais. Ela não altera a regra da ata como fonte de prioridade para a **identidade visual**.

### Requisitos funcionais

| ID | Fonte | Implementação e evidência |
|---|---|---|
| RF01 | Projeto Front-End Avançado | E-mail, senha, confirmação de e-mail e 2FA em `server/src/index.ts`, `LoginScreen.tsx` e `AppContext.tsx`; login com código verificado na aplicação. |
| RF02 | Projeto Front-End Avançado | Solicitação por e-mail e token descartável em `/auth/forgot-password` e `/auth/reset-password`; fluxo verificado pela API. |
| RF03 | Projeto Front-End Avançado | CRUD autenticado de humor e tarefas no backend e na interface; registros históricos de humor e tarefas pendentes/concluídas podem ser corrigidos, além de criados e excluídos. |
| RF04 | Projeto Front-End Avançado | CSV de humor e tarefas e relatório PDF autenticados; as três exportações estão disponíveis no Perfil e células iniciadas como fórmulas são neutralizadas. |
| RF05 | Projeto Front-End Avançado | Dashboard obtém dados em paralelo com `Promise.all`, e `/reports/dashboard` calcula métricas sem bloquear a interface. |
| RF06 | Projeto Front-End Avançado | Registro diário com cinco ícones, nota opcional e persistência no backend; registro validado na interface. |
| RF07 | Projeto Front-End Avançado | Histórico, média e relatório do mês-calendário em `MoodScreen.tsx`, alimentados por `/reports/mood-monthly`. |
| RF08 | Projeto Front-End Avançado | Criação, edição, conclusão e exclusão de tarefas persistidas e acessíveis pela interface. |
| RF09 | Projeto Front-End Avançado | Pontos por tarefa e loja virtual da planta; troca por água reduziu os pontos e aumentou o crescimento na interface. |
| RF10 | Projeto Front-End Avançado | `CrisisScreen.tsx` mantém contatos 188/192/193 e protocolos passo a passo disponíveis localmente. |
| RF11 | Projeto Front-End Avançado | Cronômetro animado, três técnicas e persistência de sessões em `WellbeingScreen.tsx`; contagem regressiva e API verificadas. |
| RF12 | Novos Requisitos | Cartão de boas-vindas seguido por oito coachmarks sobre alvos reais; cada etapa avança pelo toque direto no item indicado, com retorno, saída, conclusão e retomada pelo perfil. |
| RF13 | Novos Requisitos | Planta Serena, água, adubo, florescimento e adesivos em `TasksScreen.tsx` e `/rewards/plant/purchase`. |
| RF14 | Novos Requisitos | Preferência explícita controla a presença de notas nos relatórios CSV, PDF e mensal; alternância verificada. |
| RF15 | Novos Requisitos | Mensagem motivacional e pergunta reflexiva variam com cada nível de humor em `MoodScreen.tsx`. |
| RF16 | Novos Requisitos | Três faixas instrumentais com reprodução controlada na aba Zen; requer conexão para acessar os arquivos externos. |

### Requisitos não funcionais

| ID | Fonte | Implementação e evidência |
|---|---|---|
| RNF01 | Projeto Front-End Avançado | Notas de humor usam AES-256-GCM em repouso; inspeção do banco confirmou que a nota não fica em texto simples. |
| RNF02 | Projeto Front-End Avançado | Componentes responsivos e navegação adaptativa; largura de 390 px validada sem rolagem horizontal. |
| RNF03 | Projeto Front-End Avançado | `/health/ready` verifica API e banco para monitoramento. O SLA de 99% depende da infraestrutura de produção. |
| RNF04 | Projeto Front-End Avançado | Hierarquia direta, alertas não intrusivos, rótulos, papéis e estados acessíveis nos controles compartilhados e fluxos principais. |
| RNF05 | Projeto Front-End Avançado | Protocolos e telefones de crise são conteúdo local e não aguardam resposta da API. |
| RNF06 | Novos Requisitos | Layout web/mobile validado em 1365 px e 390 px, inclusive com alto contraste e texto ampliado ativos. |
| RNF07 | Novos Requisitos | JWT versionado, bcrypt, 2FA, autorização por proprietário, rate limit de autenticação, CORS de produção, criptografia e consentimento LGPD; redefinir a senha invalida sessões e dispositivos, e o perfil permite excluir a conta e seus dados relacionados. |
| RNF08 | Novos Requisitos | Alto contraste, texto ampliado e modos para deuteranopia, protanopia e tritanopia persistidos no perfil e aplicados ao app. |
| RNF09 | Novos Requisitos | A planta Serena conduz o tutorial geral com escurecimento seletivo, anel de foco e demonstração de humor sem criar dados reais. |
| RNF10 | Novos Requisitos | Termos acessíveis no cadastro e perfil; criação de conta exige consentimento registrado. |

### Diretrizes de interação do guia

- **Boas-vindas simples:** o primeiro contato preserva o cartão central com mascote, mensagem curta, `Pular` e `Próximo`.
- **Foco espacial:** após `Próximo`, quatro áreas escurecidas formam uma abertura sobre o alvo real; o anel é reposicionado quando tela, rolagem ou etapa mudam.
- **Interação direta:** coachmarks não exibem botão de confirmação; tocar no alvo destacado é a única ação que avança a etapa.
- **Aprender no contexto:** Humor exige tocar no emoji “Bom”, no campo de nota e no botão `Salvar Registro`, nesta ordem.
- **Prevenção de erro:** valores demonstrativos vivem apenas no estado da tela, não chamam a API e o campo de nota não abre o teclado durante o guia.
- **Tutorial geral:** toques reais nas abas Tarefas, Zen, SOS e Perfil abrem a rota e avançam o conteúdo contextual.
- **Controle e acessibilidade:** voltar e sair permanecem disponíveis, com papéis, rótulos, estados e erros anunciados.

### Verificação executada

- `npm run typecheck`;
- `npm run build` em `server/`;
- `prisma migrate deploy`, geração do cliente e seed;
- exportação web de produção;
- saúde da API e banco em `/health/ready`;
- autenticação, redefinição de senha, CRUD, relatórios, exportações e sessão de respiração pela API;
- login, 2FA, tutorial, humor, tarefas, planta, Zen, SOS, termos, privacidade e acessibilidade no navegador real;
- testes automatizados da API para invalidação de sessão, exclusão da conta, isolamento entre usuários, criptografia, consentimento de relatório, neutralização de fórmulas CSV e concorrência de pontos/compras;
- conclusão concorrente de uma tarefa concede pontos uma única vez, e compras concorrentes não deixam saldo negativo;
- viewport mobile de 390 × 844 sem largura excedente.

## Fora das prioridades visuais originais

- RF12–RF16 e RNF06–RNF10 do documento “Modelo de Especificação de Novos Requisitos”.
- Itens existentes somente no documento “Projeto Tecnologias para Front-End Avançado”.
- Discussão sobre Power BI citada em 17/03/2026, pois a ata não a conecta à execução da identidade visual.
- Mudanças funcionais, de dados, APIs ou regras de negócio.

Esses itens não foram convertidos em prioridade para preservar a regra de usar exclusivamente a ata como origem das alterações prioritárias de identidade visual.
