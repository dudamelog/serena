# Plano de testes automatizados — ISTQB CTFL

## 1. Base e método

Este plano aplica o processo da skill [`qa-manual-istqb`](https://skills.sh/fugazi/test-automation-skills-agents/qa-manual-istqb): análise de risco, condições de teste, técnica adequada, implementação, execução e rastreabilidade. Na seleção, a skill tinha 234 instalações, 273 estrelas no GitHub e aprovação nas auditorias Agent Trust Hub, Socket e Snyk.

A autoridade conceitual é o material oficial da ISTQB:

- [Certified Tester Foundation Level v4.0](https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/)
- [CTFL Syllabus v4.0.1](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf), especialmente Particionamento de Equivalência (4.2.1), Análise de Valor Limite (4.2.2), Tabelas de Decisão (4.2.3), Transição de Estados (4.2.4) e Testes Baseados em Risco (5.2).

Base funcional local:

- `PLANO_IDENTIDADE_SERENA.md`;
- contratos públicos implementados em `server/src/index.ts`;
- defeitos e roteiros registrados em `DOCUMENTACAO_TESTES.md`;
- histórico de falhas de autenticação, pontos, privacidade e concorrência.

## 2. Objetivo e escopo

Objetivo: reduzir primeiro os riscos de maior impacto para autenticação, integridade dos dados pessoais, isolamento entre usuários, pontuação, relatórios e regras da planta.

Em escopo nesta rodada:

- testes de integração HTTP com banco MySQL real;
- partições válidas e inválidas dos contratos da API;
- limites de cadastro, humor, tarefa e respiração;
- transições de verificação de e-mail e conclusão de tarefa;
- regras combinadas de florescimento;
- autorização por proprietário;
- recorte mensal e métricas do dashboard;
- regressões dos dois defeitos encontrados pela nova suíte.

Fora do escopo automatizado atual:

- renderização e interação E2E do app React Native Web;
- acessibilidade com leitor de tela;
- compatibilidade em aparelhos e navegadores reais;
- carga, estresse e desempenho;
- entrega real por provedor de e-mail;
- inspeção visual e estrutural do PDF exportado.

Esses itens permanecem nos roteiros manuais de `DOCUMENTACAO_TESTES.md`.

## 3. Registro de riscos

Escala: probabilidade e impacto de 1 a 5; pontuação = probabilidade × impacto. `20–25` crítica, `13–19` alta, `6–12` média, `1–5` baixa.

| ID | Risco de produto | Prob. | Impacto | Pontos | Nível | Mitigação automatizada |
|---|---|---:|---:|---:|---|---|
| R-AUTH-01 | código reutilizável ou entrada inválida criar sessão | 3 | 5 | 15 | Alta | EP, BVA e transição de estados |
| R-PRIV-01 | usuário alterar ou concluir tarefa alheia | 3 | 5 | 15 | Alta | caso de uso com dois proprietários |
| R-POINTS-01 | tarefa ser reaberta para creditar pontos novamente | 4 | 5 | 20 | Crítica | transições válidas e inválidas |
| R-DATE-01 | data civil inexistente entrar no histórico e relatório | 4 | 4 | 16 | Alta | partição inválida e oráculo HTTP `400` |
| R-PLANT-01 | compra ignorar saldo, maturidade ou teto de crescimento | 3 | 4 | 12 | Média | tabela de decisão |
| R-REPORT-01 | relatório misturar meses ou calcular métricas erradas | 3 | 4 | 12 | Média | limites de mês e cenário integrado |
| R-VALID-01 | limites de campos causarem erro interno ou dados inválidos | 3 | 3 | 9 | Média | EP e BVA nos contratos públicos |
| R-WELL-01 | sessão inválida incrementar estatística de respiração | 2 | 3 | 6 | Média | EP e BVA de duração e padrão |

## 4. Técnicas e condições

| Condição | Técnica | Partições, limites ou regras | Oráculo observável |
|---|---|---|---|
| Cadastro | EP + BVA | nome `1/2`, senha `5/6`, e-mail inválido/válido, consentimento ausente/falso/verdadeiro | `400 validation_error` ou `201` |
| Verificação de e-mail | BVA + transição | código com `5/6/7` dígitos; incorreto; correto; reutilizado | sessão somente na primeira transição válida |
| Humor | EP + BVA | humor `0/1/5/6` e decimal; nota `5000/5001`; formato e data civil | rejeição em `400`; um registro por dia |
| Tarefa | EP + BVA | título `0/1/180/181`; categoria `0/1/60/61`; pontos e dificuldade fora do domínio | rejeição em `400`; limites válidos criam tarefa |
| Conclusão | transição de estados | edição comum tenta concluir/reabrir; endpoint próprio conclui; repetição | somente `/complete` muda estado e pontua uma vez |
| Florescimento | tabela de decisão | saldo suficiente? crescimento suficiente? | erro específico ou compra com estado final correto |
| Propriedade | caso de uso | proprietário versus outro usuário em editar/concluir/excluir | usuário alheio recebe `404`; dado permanece intacto |
| Relatórios | caso de uso + BVA | último dia do mês anterior e primeiro do atual | relatório mensal contém somente o mês atual |
| Respiração | EP + BVA | duração `0/1/1,5`; padrão vazio/válido | apenas sessão válida retorna `201` e incrementa contador |

## 5. Tabela de decisão — florescimento

| Regra | Pontos ≥ 100 | Crescimento ≥ 60 | Resultado esperado |
|---|:---:|:---:|---|
| R1 | Não | Sim | `400 insufficient_points`; estado inalterado |
| R2 | Sim | Não | `400 plant_not_ready`; estado inalterado |
| R3 | Sim | Sim | `200`; debita 100 pontos, crescimento 100, florescida |

A regra “pontos insuficientes e planta imatura” compartilha a mesma ação prioritária de R1 no contrato atual; não duplica cobertura sem aumentar poder de detecção.

## 6. Modelos de estado

### Verificação de e-mail

```mermaid
stateDiagram-v2
    [*] --> Pendente: cadastro
    Pendente --> Pendente: código inválido ou fora do limite
    Pendente --> Verificada: código válido e não consumido
    Verificada --> Verificada: reutilização rejeitada
```

### Tarefa

```mermaid
stateDiagram-v2
    [*] --> Pendente: criação
    Pendente --> Pendente: edição de conteúdo
    Pendente --> Concluída: POST /complete e crédito único
    Concluída --> Concluída: POST /complete idempotente
    Pendente --> Pendente: PATCH completed rejeitado
    Concluída --> Concluída: PATCH completed rejeitado
```

## 7. Matriz de rastreabilidade automatizada

| Risco/requisito | Caso | Arquivo e nome automatizado | Técnica | Situação |
|---|---|---|---|---|
| R-AUTH-01, R-VALID-01 | TC-AUTH-EPBVA-001 | `server/src/istqb.test.ts` — valida limites de cadastro e consentimento | EP + BVA | Automatizado |
| R-AUTH-01 | TC-AUTH-ST-001 | `server/src/istqb.test.ts` — código só confirma uma vez e respeita tamanho | Estado + BVA | Automatizado |
| R-DATE-01, R-VALID-01 | TC-MOOD-EPBVA-001 | `server/src/istqb.test.ts` — valida humor, data, nota e unicidade diária | EP + BVA | Automatizado |
| R-POINTS-01, R-VALID-01 | TC-TASK-EPBVA-ST-001 | `server/src/istqb.test.ts` — valida tarefa e impede atalhos de conclusão | EP + BVA + Estado | Automatizado |
| R-PLANT-01 | TC-PLANT-DT-001 | `server/src/istqb.test.ts` — aplica saldo e crescimento no florescimento | Tabela de decisão | Automatizado |
| R-PRIV-01 | TC-AUTHZ-USE-001 | `server/src/istqb.test.ts` — bloqueia alterações de tarefa alheia | Caso de uso | Automatizado |
| R-REPORT-01, R-WELL-01 | TC-REPORT-USE-BVA-001 | `server/src/istqb.test.ts` — respeita mês, métricas e limites de respiração | Caso de uso + BVA | Automatizado |
| R-AUTH-01 | sessão e redefinição | `server/src/index.test.ts` — revoga sessão após reset | Estado | Automatizado |
| R-PRIV-01, R-REPORT-01 | isolamento e relatórios | `server/src/index.test.ts` — propriedade, cifra, consentimento e CSV | Caso de uso + erro presumido | Automatizado |
| R-POINTS-01, R-PLANT-01 | concorrência | `server/src/index.test.ts` — conclusão e compras simultâneas | Concorrência | Automatizado |

## 8. Defeitos detectados e resolvidos nesta rodada

| ID | Caso detector | Resultado antes da correção | Causa | Resolução |
|---|---|---|---|---|
| BUG-DATE-001 | TC-MOOD-EPBVA-001 | `2026-02-30` retornava `201` | validação conferia somente o formato `YYYY-MM-DD`; JavaScript normalizava a data inexistente | validação agora exige data civil reversível e ano compatível com MySQL |
| BUG-TASK-STATE-001 | TC-TASK-EPBVA-ST-001 | `PATCH /tasks/:id` aceitava `completed` | schema de edição expunha o estado controlado pelo endpoint de conclusão | edição usa schema estrito sem `completed`; tentativa retorna `400` e não permite reabrir para pontuar novamente |

## 9. Execução e critérios

Comando único da regressão de API:

```bash
npm --prefix server test
```
Execução observada após as correções:

| Verificação | Resultado |
|---|---|
| `npm --prefix server test` | 11 casos executados, 11 aprovados, 0 falhas, 0 ignorados |
| `npm --prefix server run build` | compilação TypeScript concluída sem diagnóstico |


Pré-condições:

- MySQL acessível pela `DATABASE_URL`;
- migrações aplicadas;
- ambiente de teste sem dependência de envio real (`RESEND_API_KEY=` no script).

Critérios de saída:

- todos os casos TAP com `fail 0`;
- limpeza dos usuários com prefixos de teste;
- nenhum defeito crítico ou alto aberto nos fluxos cobertos;
- rastreabilidade e riscos residuais atualizados quando o contrato mudar.

Seleção de regressão:

- **Smoke:** autenticação, propriedade, pontuação e compra atômica;
- **Sanidade:** smoke mais validações e relatórios afetados pela mudança;
- **Regressão de API:** todos os arquivos `server/src/*.test.ts`, antes de commit ou apresentação;
- novos testes entram quando houver defeito escapado, regra crítica nova ou alteração de contrato; testes duplicados ou obsoletos devem ser removidos.
