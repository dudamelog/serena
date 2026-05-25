

|  | UNIESP – CENTRO UNIVERSITÁRIO |  |  |
| :---- | ----- | :---- | :---- |
|  | **CURSO:** Bacharelado em Sistemas de Informação |  | **TURNO:** Tarde |
|  | **UNIDADE CURRICULAR:** Tecnologias para *Front-End* Avançado |  |  |
|  | **PERÍODO:** 4º | **CH:** 60 h/aula | **SEMESTRE:** 2026.1 |
|  | **PROFESSOR:** Leandro Melo |  |  |
|  | Beatriz Gadioli, Diego Xavier, Letícia Moura, Maria Eduarda Melo e Natalia Clavijo. |  |  |

**DOCUMENTO DE ESPECIFICAÇÕES**  
**17/03/2026**

**Pauta:**

● Considerações do Prof.º. Leandro  
● Escolha dos integrantes do grupo.  
● Criação de um grupo no *WhatsApp* para agendar futuras reuniões e discutir possíveis assuntos a respeito do trabalho.  
● Agendar reunião para definir a área, o tema e outras possíveis ideias à respeito do trabalho.  
● Concepção de possíveis ideias à serem discutidas.

**Encaminhamento:**

● Escolha do tema.  
● Criação da ata de reuniões para os futuros registros.  
● Escolha as funções de cada membro do grupo.  
● **Líder:** Natalia  
**● Designer:** Maria Eduarda / Letícia  
**● Desenvolvedor:** Diego  
**● Levantamento de requisitos:** Natalia / Beatriz | é algo que deveria ser discutido entre todos os membros do grupo levando em consideração que será desenvolvido no projeto.  
● **Tema:** SPA \-  Sistema de Apoio à Saúde Mental e Neurodiversidade (*Serena*)

## **1\. Introdução**

### **1.1 Propósito**

O objetivo deste documento é fornecer uma descrição detalhada dos requisitos funcionais e não funcionais para um sistema de apoio para pessoas neurodivergentes (TDAH, TDA, Depressão, Ansiedade, dentre outros). Ele servirá como guia para desenvolvedores, testadores e *stakeholders* durante todo o ciclo de vida do projeto.

### **1.2 Escopo do Projeto**

Este projeto tem por objetivo resolver dificuldades de organização, regulação emocional e suporte em crises para pessoas neurodivergentes. O sistema permitirá que os usuários realizem um registro diário de humor, sua gestão de tarefas com gamificação e acesso a protocolos de emergência para crises de ansiedade, visando otimizar a autogestão emocional e  produtividade diária.

### **1.3 Definições, Acrônimos e Abreviações**

* **ERS:** Especificação de Requisitos de *Software*.

* **RF:** Requisito Funcional.

* **RNF:** Requisito Não Funcional.

* ***Stakeholder*****:** Pessoa interessada ou afetada pelo projeto.

## **2\. Descrição Geral**

### **2.1 Perspectiva do Produto**

O sistema será uma plataforma *web* responsiva (*Web App*), desenvolvida com foco em dispositivos móveis. A arquitetura será baseada em um *front-end* moderno que consome um conjunto de *API’s* modulares para persistência de dados, com o objetivo futuro de conversão para aplicação nativa (*Mobile*).

### **2.2 Funções do Produto (Resumo)**

* **Gestão de usuários e permissões**: Controle de acesso e perfis para administradores e usuários finais.

* **Processamento de dados**: Executado de forma assíncrona (em paralelo à aplicação) para consolidar registros diários de humor e tarefas, sem impactar a *performance* da interface. Este módulo é responsável por tratar as informações que alimentam o sistema de relatórios.

* **Geração de relatórios analíticos**: Visualização de métricas e gráficos gerados a partir da comunicação direta com os dados previamente processados.

* **Integração com sistemas externos**: Comunicação via *Webhooks* e *API’s* para envio de *e-mails*, notificações e integração com plataformas de *BI*.

* **Regulador de Humor**: Interface para registro diário de sentimentos com geração de histórico para análise de bem-estar.

* **Gerenciador de Tarefas Gamificado**: Lista de afazeres com atribuição de pontos e recompensas virtuais para incentivar a produtividade.

* **Central de Crise**: Acesso rápido a protocolos e instruções de emergência para episódios de pânico ou ansiedade.

* **Módulo de Bem-estar**: Guia prático com cronômetro para exercícios de respiração e práticas de mindfulness.

* 

### **2.3 Características dos Usuários**

* **Administrador:** Acesso total às configurações e *logs* do sistema | Responsável pela manutenção dos conteúdos informativos e suporte técnico.

* **Usuário Final:** Pessoas neurodivergentes que buscam suporte na organização e saúde mental.

### **2.4 Restrições Gerais**

* O sistema deve operar em conformidade com a LGPD (Lei Geral de Proteção de Dados).

* A persistência de dados deve ser realizada obrigatoriamente em bancos de dados relacionais. 

## **3\. Requisitos Funcionais (RF)**

Estes requisitos definem o que o sistema deve fazer.

| ID | Nome do Requisito | Descrição | Prioridade |
| :---: | ----- | ----- | ----- |
| **RF01** | Autenticação de Usuário | O sistema deve permitir login via e-mail e senha com validação de dois fatores (2FA). | Essencial |
| **RF02** | Recuperação de Senha | O sistema deve enviar um *link* de redefinição para o *e-mail* cadastrado caso solicitado. | Importante |
| **RF03** | Cadastro de Registros | O usuário deve ser capaz de criar, ler, atualizar e deletar (CRUD) registros de \[ENTIDADE\]. | Essencial |
| **RF04** | Exportação de Dados | O sistema deve permitir a exportação de tabelas de dados nos formatos CSV e PDF. | Desejável |
| **RF05** | Painel de Controle | Exibição de gráficos sobre o *status* das operações, utilizando processamento assíncrono para garantir a performance e atualização dos dados, sem bloquear a interface. | Importante |
| **RF06** | Registro de Humor | O sistema deve permitir que o usuário registre seu humor diariamente com notas e ícones. | Essencial |
| **RF07** | Métrica Mensal | O sistema deve gerar um gráfico/relatório ao final do mês mostrando a oscilação do humor. | Importante |
| **RF08** | Gestão de Tarefas | O usuário deve poder criar listas de tarefas. | Essencial |
| **RF09** | Sistema de Recompensas | O sistema deve atribuir pontos ao usuário ao completar tarefas, permitindo a "troca" por conquistas virtuais. | Importante |
| **RF10** | Menu de Crise | Botão de acesso rápido com instruções passo a passo para ataques de pânico e ansiedade. | Essencial |
| **RF11** | Exercícios | Cronômetro visual e guia para exercícios de *mindfulness* e respiração. | Importante |

## **4\. Requisitos Não Funcionais (RNF)**

Estes requisitos definem as propriedades e restrições de qualidade do sistema.

| ID | Nome do Requisito | Descrição | Prioridade |
| :---: | :---: | ----- | ----- |
| **RNF01** | Segurança (*LGPD*) | Criptografia de dados de saúde e humor. Essencial por se tratar de informações sensíveis. | Essencial |
| **RNF02** | Responsividade | A interface deve ser adaptável a qualquer tamanho de tela. | Importante |
| **RNF03** | Disponibilidade | O sistema deve estar disponível 99% do tempo para acesso em momentos de crise. | Importante |
| **RNF04** | Acessibilidade (*UX*) | O *design* deve seguir princípios de acessibilidade para neurodiversidade (fontes legíveis, cores suaves). | Essencial |
| **RNF05** | *Performance* | O carregamento das instruções de crise deve ser instantâneo. | Essencial |

## **5\. Requisitos de Interface**

### **5.1 Interfaces de Usuário**

O sistema contará com uma interface baseada em *web*, responsiva, utilizando o *framework React.js* (ou similar) e focada em uma experiência de usuário (*UX*) intuitiva, evitando notificações intrusivas que possam gerar ansiedade.

### **5.2 Interfaces de Software**

Integração com as seguintes *API’s*:

* **API de envio de *e-mails:*** (**ex:** *SendGrid*).

* **Banco de Dados:** Relacional (*MySQL*) para histórico de humor e tarefas.

* **API de Notificações:** Para lembretes de tarefas e registro de humor.

## **6\. Matriz de Rastreabilidade (Resumo)**

| Requisito | ID | Caso de Teste Relacionado | Status de Validação |
| :---: | :---: | ----- | :---: |
| RF01 | CT01 | Validar *Login* com Sucesso | Pendente |
| RF02 | CT02 | Testar Inserção de Dados Inválidos | Pendente |
| RF06 | CT03 |  Testar registro diário de humor e exibição no histórico | Pendente |
| RF08/RF09 | CT04 | Validar criação de tarefas e atribuição de pontos (recompensas) | Pendente |
| RF10 | CT05 | Verificar abertura do menu de crise e leitura de instruções | Pendente |
| RF07 | CT06 |  Processar os registros de humor e gerar um gráfico/relatório analítico baseado em um período selecionado (ex: últimos 30 dias), permitindo a visualização da oscilação de sentimentos. | Pendente |

## **7\. Requisitos de Design e Interface (UI/UX)**

**7.1 Identidade visual (Paleta de cores)**  
 

* **Cor Primária:** Lavanda (\#D394FD).   
* **Cores Secundárias:** Rosa (\#FD80DC), azul claro (\#78CFFD).  
* **Cores de Status (Semântica):**  
- **Sucesso:** Verde (ex.: \#28A745) para confirmações.  
- **Erro:** Vermelho (ex.: \#DC3545) para validações com falha ou alertas.  
- **Aviso:** Amarelo escuro para mensagens de aviso.  
* **Cores Neutras:** Tons branco e preto para fundos, bordas e tipografia, garantindo contraste e legibilidade (em conformidade com o padrão de acessibilidade WCAG).

**7.2. Tipografia** 

* **Fonte dos títulos:** IBM Plex Sans Condensed.  
* **Fonte do corpo dos textos:** Sora.  
    
  


**7.3. *Layout* e Componentes**

* **Grade Responsiva:** O design deve ser baseado em um sistema de colunas (por exemplo, *CSS Grid* ou Flexbox) que reorganiza os elementos em dispositivos móveis, tablets e desktops.  
* **Consistência de Componentes**: Todos os botões, campos de entrada e cards devem manter raios de borda e sombras consistentes.

