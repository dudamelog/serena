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
- **Prioridades 4 e 5 — componentes e telas:** os componentes compartilhados, as seis áreas da navegação, autenticação e estados interativos usam exclusivamente os tokens centralizados.
- **Prioridade 6 — validação:** o TypeScript compila sem erros, a exportação web conclui e login, dashboard e perfil foram inspecionados na interface real em larguras desktop e mobile, sem erros de página ou console.

Nos pares de texto e interface auditados, o menor contraste é `4,51:1` (`softMuted` sobre o fundo da aplicação). Texto escuro sobre os acentos oficiais varia de `6,79:1` a `9,86:1`; texto claro sobre estados escuros varia de `4,84:1` a `5,35:1`.

## Fora das prioridades deste plano

- RF12–RF16 e RNF06–RNF10 do documento “Modelo de Especificação de Novos Requisitos”.
- Itens existentes somente no documento “Projeto Tecnologias para Front-End Avançado”.
- Discussão sobre Power BI citada em 17/03/2026, pois a ata não a conecta à execução da identidade visual.
- Mudanças funcionais, de dados, APIs ou regras de negócio.

Esses itens não foram convertidos em prioridade para preservar a regra de usar exclusivamente a ata como origem das alterações prioritárias de identidade visual.
