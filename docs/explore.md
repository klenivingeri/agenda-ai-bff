# `explore.md` — Sistema de Agendamento para Barbearia

> Documento de exploração de arquitetura, regras de negócio, UX e modelagem de dados para amadurecimento do produto antes da implementação.
>
> Legenda: **[Decidido]** fechado em conversa · **[Assumido]** padrão provisório adotado para não travar, vale revisar · **[Em aberto]** ainda precisa de decisão.

---

## 1. Visão Geral & Stack Técnica

**A ideia do produto:** o cliente agenda sozinho pelo app, escolhendo os serviços que quer fazer. O sistema soma o tempo desses serviços e mostra apenas os horários em que tudo cabe. O dono e os barbeiros controlam catálogo, horários e forma de confirmação pelo painel.

### Stack alvo
* **Frontend:** SPA em **Vite + React + TypeScript + Tailwind CSS** (PWA-ready com `manifest.json` e `Service Worker`).
* **Backend (BFF):** API em TypeScript (`/api/*`) servida por um processo Node numa VM (`server/producao.ts`, com o Caddy na frente cuidando do HTTPS; ver `docs/vm.md`), isolando regras de cálculo de agenda, autenticação, validações anti-flood e disparos de push.
* **Banco de Dados:** **PostgreSQL** gerenciado na Magalu Cloud (só IP privado), estruturado para leitura rápida da grade semanal e consultas históricas de frequência.
* **Notificações:** **Web Push API + VAPID (`web-push`)** com suporte a múltiplos dispositivos por usuário e limpeza automática de inscrições expiradas (`410 Gone`).

### Fases **[Decidido]**
* **[Decidido] O projeto começa já conectado ao PostgreSQL**, através do BFF. A decisão anterior de começar em `localStorage` (Fase 1) foi **substituída**. O front fala com o BFF por funções em `/src/services/`; o `StorageService` fica para o que é local do navegador (ver abaixo).
* Com banco e backend desde o início, a **agenda passa a ser compartilhada** entre cliente, barbeiro e admin, e ficam possíveis o login real, o rate limit e o Web Push.
* **Primeiro corte [Decidido]:**
  * **Entra:** catálogo (categorias e serviços com questionário), equipe e horários dos barbeiros, motor de disponibilidade (com atendimento seguido), fluxo do cliente em etapas com "+ pessoas", confirmação de contato, login da equipe (e-mail e senha), **login Google do cliente**, agenda e configurações no painel, multi-tenant e branding.
  * **Fica fora por enquanto:** gamificação (2.11), análises (2.9), **Web Push**, **heatmap do perfil do barbeiro** (2.10), **atendimento simultâneo "Ao mesmo tempo"** (2.2.1) e o anti-flood completo (2.6, adiado). Não há pagamento online.
  * Plano de construção: `docs/proposta.md`.
* **`localStorage` [Decidido]:** serve só para o **cliente sem cadastro**. Guarda o **ID do navegador** (que identifica o cliente e a confirmação de contato, 2.6), sempre via `StorageService`. O **rascunho** do agendamento **não** é guardado: fica só na memória da página, e recarregar (F5) recomeça do zero.
* **Pagamento [Decidido]:** o cliente paga no estabelecimento. Não há pagamento online.
* **Segredos:** a string de conexão do banco fica em variável de ambiente (`.env` local e `/etc/agenda-ai.env` na VM, fora do git) e nunca no código nem no bundle do front (`GUIDELINES.md`).

---

## 2. Regras de Negócio (Core)

### 2.1. Serviços **[Decidido]**
Não existe um conjunto fixo de serviços. O catálogo é cadastrado no painel, e cada serviço tem:

* **Categoria** (obrigatória, ex.: Cabelo, Barba, Química), **subcategoria** opcional, **nome**, descrição, **preço**, **duração base**, ordem de exibição e ativo/inativo, no mesmo padrão "categoria + produto" do GlobMenu (ver 6.1) (ex.: Cabelo = 30 min, Barba = 15 min, Luzes = 60 min, Sobrancelha = 5 min). Esses valores são só exemplos.
* **Atributo de restrição de combinação:** campo reservado para impedir que certos serviços sejam combinados (ex.: luzes + outro serviço longo). **Por enquanto sem restrição:** o atributo existe no modelo, mas nenhuma regra o usa.
* **Questionário opcional** para serviços cuja duração (e/ou preço) depende da pessoa:
  * Cada pergunta tem opções fechadas (tipo *select*), e cada opção altera a duração e, se necessário, o preço.
  * Exemplo, **Luzes** com a pergunta *"Tamanho do cabelo"*: curto = 60 min · médio = 90 min · grande = 120 min.
  * O cliente responde logo ao escolher o serviço, **antes** de ver os horários, porque a duração total só fica definida depois das respostas.

### 2.2. Vitrine do Cliente (Página Principal) **[Decidido]**
Fluxo do agendamento:

1. O cliente escolhe **um ou mais serviços** do catálogo (e responde aos questionários, quando houver).
2. Se a barbearia permitir (ver 2.4), o cliente escolhe o **barbeiro**.
3. O sistema **soma as durações** (ex.: Cabelo 30 + Barba 15 + Sobrancelha 5 = **50 min**).
4. A tela mostra **somente os horários em que existe uma janela contínua livre de pelo menos 50 min**.

* **Navegação por semana:** 7 abas representando os dias (ex.: Hoje + próximos 6 dias, com data e dia da semana claros). O total de dias é configurável (`diasParaAgendar`, de 1 a 60, contando hoje; padrão 7), em Configurações > Agenda.
* **Horários sem janela suficiente não aparecem.** O cliente nunca chega ao checkout com um horário que não comporta o que escolheu.
* **Snapshot no agendamento:** o agendamento grava uma cópia dos serviços, das respostas, da duração total e do preço no momento da reserva. Mudanças posteriores no catálogo não alteram agendamentos já feitos.
* **Após finalizar:** se o número do cliente ainda não está verificado, a tela de confirmação oferece um botão para falar com a barbearia no WhatsApp (ver 2.6). O horário já fica reservado na agenda com status "aguardando confirmação" até o barbeiro confirmar o contato.

#### 2.2.1. Agendar para mais de uma pessoa **[Decidido: existe / Em aberto: detalhes]**
Na etapa de finalizar, o cliente pode tocar em **"+ pessoas"** e escolher **outros serviços para outra pessoa**. Exemplo: o cliente escolhe barba e cabelo para si, vai para o final e adiciona um cabelo para o filho dele.

* **"+ pessoas" é só um jeito de adicionar mais serviços ao mesmo pedido**, escolhendo-os (e respondendo aos questionários) para quem vai recebê-los.
* O agendamento é **um só**, feito e confirmado de uma vez, com preço total único. Por dentro, os serviços ficam **agrupados por pessoa** (ex.: "eu" e "filho"), porque o modo simultâneo precisa saber quem recebe o quê.
* **Duas formas de atendimento [Decidido]:** ao escolher o horário, se há mais de uma pessoa, o cliente vê **duas abas**, **"Sequência"** e **"Ao mesmo tempo"**, cada uma só com os horários que realmente encaixam. **[Em aberto]** O nome "Sequência" também é o do modo da agenda (`SEQUENTIAL`, 2.3.5), o que confunde. Sugestão: renomear a aba para **"Um após o outro"** (ou o modo da agenda).
  * **Seguido:** as pessoas são atendidas **uma depois da outra, pelo mesmo barbeiro**, numa janela contínua. `D` é a soma das durações de todas as pessoas (motor 2.3.1). Exemplo: pai com 45 min + filho com 30 min = janela de 75 min.
  * **Barbeiros diferentes (ao mesmo tempo):** cada pessoa é atendida por **um barbeiro diferente**, começando no mesmo horário. O horário só aparece se houver barbeiros distintos livres, cada um com janela contínua para a duração daquela pessoa. O atendimento termina quando acaba a pessoa mais demorada. Exemplo: pai com 45 min com um barbeiro e filho com 30 min com outro, ambos às 10:00.
  * Com uma pessoa só não há escolha e as abas não aparecem. Se uma aba não tiver horários, mostra estado vazio ou fica oculta. **Primeiro corte:** só existe o atendimento seguido, então as abas não aparecem; "Ao mesmo tempo" fica para depois.
* **Anti-flood e cancelamento [Decidido por consequência]:** como é um agendamento só, conta como **um** no limite de agendamentos ativos e é **cancelado inteiro**.
* **[Em aberto]** Limite por agendamento (número de serviços ou duração total máxima), para ninguém segurar a agenda com um pedido enorme.
* **[Em aberto]** Quem recebe os pontos da gamificação (sugestão: só quem agendou, se for cadastrado).
* **Reflexo na modelagem:** o agendamento guarda `blocos[]`, um por pessoa, com barbeiro (opcional até alguém puxar), início, fim, serviços e respostas. No **Seguido** os blocos ficam colados, com o mesmo barbeiro; no **Simultâneo** começam juntos, com barbeiros diferentes. Continua sendo um agendamento só.
* **[Em aberto]** Como o Simultâneo funciona com os estilos e modos já definidos: Compacto (horários colados nos vizinhos), Sequência (janela de N horas) e escolha de barbeiro ligada ou desligada (desligada, dois barbeiros precisam "puxar" o mesmo agendamento).
* **[Em aberto]** Com a escolha de barbeiro ligada, no Simultâneo o cliente escolhe os dois barbeiros ou o sistema escolhe quais barbeiros livres usar?
* **[Em aberto]** O intervalo entre atendimentos (2.3.3) e o vão mínimo (2.3.4) valem por barbeiro, em cada bloco. Confirmar.

### 2.3. Motor de Disponibilidade

#### 2.3.1. Pergunta central **[Decidido]**
Para um horário de início `T` e uma duração total `D`:

* **Barbeiro definido:** existe janela contínua livre de `D` minutos a partir de `T` na agenda **dele**, dentro do expediente, sem tocar almoço ou outro agendamento?
* **Sem barbeiro definido (ver 2.4):** existe **pelo menos um** barbeiro que atende essa condição? Se sim, o horário aparece.

A capacidade simultânea vem da soma dos barbeiros em expediente. Exemplo: um barbeiro começa às 8h e outro às 9h. Das 8h às 9h cabe 1 agendamento por vez; a partir das 9h cabem 2 ao mesmo tempo.

#### 2.3.2. Estilo de horários **[Decidido]**
> **Atualização:** o estilo **Compacto** e a grade de **45 min** foram removidos. O sistema usa só a grade (**15, 30 ou 60 min**). Configurações antigas em Compacto ou 45 min são lidas como grade de 60 min. Nova opção no painel, `ultrapassaGrade` (padrão desligado): com ela ligada, o atendimento ocupa só o horário da grade em que começa, mesmo que a duração passe dele (grade de 60 min, 8h com 1h30: o horário das 9h segue livre). O agendamento feito pela equipe continua sem permitir sobreposição do mesmo barbeiro. O texto abaixo sobre o Compacto fica como histórico.

Uma escolha só no painel, com dois estilos:

**Redondo (padrão)** — os agendamentos só começam em múltiplos de um intervalo: **15, 30, 45 ou 60 min** (**padrão 15**).
* Os inícios são contados **a partir da abertura de cada barbeiro**, não do relógio. Isso só faz diferença na grade de 45 min (abertura às 9h → 9:00, 9:45, 10:30...). Em 15, 30 e 60 coincide com o relógio.
* Vantagem: tela do cliente limpa, com horários redondos. Custo: pequenos buracos perdidos entre agendamentos (no máximo `intervalo − 1` minutos).

**Compacto** — os horários são **colados nos agendamentos vizinhos**, sem horários redondos. Para cada vão livre da agenda do barbeiro o sistema oferece:
* o início **logo depois do agendamento anterior** (somado o intervalo, ver 2.3.3), e
* o início que termina **exatamente quando o próximo agendamento começa** (descontado o intervalo).

Exemplo (serviço de 50 min, agendamento já existente às 17:00):
* O cliente pode escolher **16:10** (termina às 17:00, colado).
* O seguinte vê **15:20**, depois **14:30**, depois **13:40**, e assim por diante.
* Os minutos que sobram não se espalham: acumulam-se **num só bloco** ao lado do primeiro agendamento do dia, onde ainda pode caber outro serviço.
* **Limite inevitável:** em algum momento sobra uma lacuna que não comporta mais nenhum serviço. O objetivo é **reduzir** as lacunas, não zerá-las.
* Em troca, os horários mostrados são "quebrados" (16:10, 15:20) e mudam conforme a agenda vai enchendo.

**Mudança de estilo/configuração:** trocar o estilo ou o intervalo **não invalida** agendamentos já existentes; vale só para os horários oferecidos daí em diante.

#### 2.3.3. Intervalo entre atendimentos **[Decidido]**
Tempo de descanso/preparo **obrigatório** depois de cada atendimento, em minutos (**0 = sem intervalo**). Vale nos dois estilos.

* É somado **depois do fim** do agendamento. O próximo início só pode acontecer quando `fim + intervalo` já passou.
* **Exemplo:** agendamento às **9:00** com 50 min termina às 9:50; com intervalo de 15 min o barbeiro só fica livre às 10:05.
  * **Compacto:** o próximo horário é **10:05**.
  * **Redondo (grade 15 min):** o próximo é o primeiro múltiplo da grade **≥ 10:05**, ou seja, **10:15**.
  * **Redondo com intervalo 0:** o próximo é o primeiro múltiplo da grade **≥ 9:50**, ou seja, **10:00**. Para quem quer só a folga natural da grade, basta deixar 0.
* O intervalo bloqueia a agenda do barbeiro. Não é cobrado nem aparece para o cliente.
* **[Assumido]** É global da barbearia, e o **fim do serviço** (sem o intervalo) é que precisa caber no expediente, para o último cliente do dia não ser recusado só porque o intervalo passaria do fechamento.

#### 2.3.4. Vão mínimo (configuração avançada) **[Removido]**
**Removido do produto:** o campo saiu da configuração, da API e do banco; os estilos Redondo e Compacto e o intervalo entre atendimentos já evitam os vãos inúteis. O texto abaixo fica só como histórico.

Trava para evitar **vãos inúteis**: um agendamento só é oferecido se o espaço livre que sobra antes e depois dele (limitado por outro agendamento, almoço, abertura ou fechamento) for **zero ou maior ou igual ao vão mínimo**.

* Em minutos, **padrão 0 (desligado)**, escondido como opção avançada. Faz mais diferença no estilo Redondo; no Compacto o próprio estilo já reduz os vãos pequenos.
* Diferença para o intervalo: o intervalo é tempo **obrigatório de preparo**; o vão mínimo é tempo **livre** que não pode ficar pequeno demais para ser aproveitado. A conta é feita depois de descontar o intervalo.
* **[Assumido]** Fora do MVP: só entra se o problema aparecer na prática.

#### 2.3.5. Modo "Livre" vs. Modo "Sequência" **[Decidido]**
O dono escolhe como a agenda abre os horários, para evitar "buracos mortos" no dia:

1. **Modo Livre (`FREE`):** o cliente pode escolher **qualquer horário dentro do expediente** (descontando almoço, ocupados e as regras do estilo). Acarreta lacunas por natureza; o estilo Compacto ajuda a reduzi-las.

2. **Modo Sequência (`SEQUENTIAL`, com janela configurável $N$):** o cliente só pode marcar até um certo tempo à frente do que já está ocupado. Isso preenche o dia em ordem e gera menos lacunas.
   * Se não há nenhum agendamento no dia: libera o horário inicial de abertura (ou a janela inicial configurada, ex.: primeiras 3h do turno).
   * Com agendamentos no dia: cada atendimento projeta uma janela de **$N$ horas (ou $N$ slots) à frente**, e o cálculo faz a **união** dos intervalos, respeitando o fechamento e descontando o almoço.
   * **Exemplo:** com a agenda preenchida até as 13h e janela de 3 slots, o cliente só vê **14h, 15h e 16h**. A quantidade é configurável.
   * **Exemplo da janela de 3h:** agendamento às `08:00` libera `09:00`, `10:00`, `11:00`. Cliente marca às `09:00`: a união libera `10:00`, `11:00` e `12:00`. Cliente marca às `11:00`: libera `10:00` (lacuna interna), `12:00` e `13:00`.
   * O Sequência só define **quais inícios são oferecidos**; cada início ainda precisa da janela contínua de `D` minutos (2.3.1) e segue o estilo escolhido (2.3.2).
   * **[Assumido]** A janela é contada a partir do **término** do atendimento (os exemplos apontam para isso) e é calculada **por barbeiro**.
   * **[Decidido]** No estilo Compacto, o Compacto gera os inícios colados nos vizinhos e o Sequência os filtra pela janela contada a partir do término do último atendimento do barbeiro.

### 2.4. Barbeiros & Escolha do Profissional **[Decidido]**
* **Cada barbeiro tem horário próprio**, por dia da semana: expediente, pausa de almoço e folgas. Quem edita é o admin (ver 2.7).
* **Configuração "Permitir que o cliente escolha o barbeiro"** (liga/desliga, no painel):
  * **Ligada:** o cliente escolhe o barbeiro e o agendamento já nasce com `barbeiroId`.
  * **Desligada:** o cliente **não escolhe**. O agendamento nasce **sem barbeiro** e **o barbeiro "puxa" o cliente**, isto é, assume o agendamento.
* Com a opção desligada, a disponibilidade segue o "sem barbeiro definido" da 2.3.1 (aparece se algum barbeiro tem a janela).
* **[Em aberto]** Com a opção desligada:
  * Um agendamento sem barbeiro **ocupa** a agenda de quem? É preciso garantir que o número de agendamentos sem dono, naquele horário, nunca supere os barbeiros livres.
  * Quem pode puxar (qualquer barbeiro, só em expediente)? Existe prazo para alguém puxar? O que acontece se ninguém puxar?
* **[Em aberto]** Com a opção ligada, também existe "Qualquer um" ou o cliente é obrigado a escolher um barbeiro?

### 2.5. Fluxo de Confirmação & Web Push Direcionado

> **[Removido em 29/11/2026]** A confirmação de contato pelo WhatsApp (status `AWAITING_CONTACT`, ação `CONFIRMAR_CONTATO`, permissão `confirmaContato`, prazo de liberação e a opção de avisos "só quando precisa confirmar") saiu: o login com Google a substituiu. O agendamento nasce `CONFIRMED` (modo automático) ou `PENDING_APPROVAL` (manual); a equipe sempre é avisada. O selo de verificado continua, só para quem entrou com a conta Google. O texto abaixo que fala de confirmar contato é histórico.

O dono configura o modo de confirmação da barbearia:
* **Confirmação Automática (`AUTO`):** Ao agendar, o status já nasce como `CONFIRMED` e o horário é bloqueado imediatamente. **Exceção [Decidido]:** se o cliente **não tem o número confirmado** (2.6), mesmo no `AUTO` o agendamento nasce **aguardando confirmação** (`AWAITING_CONTACT`) e o cliente vê que está aguardando. O horário já fica reservado na agenda. Quando o barbeiro clica em **"Confirmar contato"**, o agendamento passa a `CONFIRMED`. Clientes com número já confirmado seguem o `AUTO` normal.
* **Aprovação Manual (`MANUAL`):**
  1. Cliente solicita o agendamento → status nasce como `PENDING_APPROVAL` (com trava temporária no horário para evitar duplicidade simultânea).
  2. O barbeiro responsável recebe alerta no painel e clica em **"Aceitar"** (ou "Recusar"). **[Assumido]** Admin e gerente também podem aceitar/recusar qualquer agendamento. **[Decidido]** Se o número do cliente ainda não está confirmado, **"Aceitar" também confirma o contato**: é um passo só, sem botão separado. Só quem tem a permissão **"pode confirmar contato"** (2.6) pode aceitar esse tipo de agendamento.
  3. Ao clicar em **"Aceitar"**, o status vira `CONFIRMED` e é disparada uma **Web Push Notification exclusivamente para o `userId` daquele agendamento** (todos os dispositivos inscritos daquele cliente).
  4. Ao tocar na notificação no celular, o PWA abre direto na tela de status do agendamento.
* **Web Push [Decidido]:** entra em etapas, sem servidor fixo (a função do BFF chama o serviço de push do navegador no momento do evento, com `await` antes de responder, no runtime Node).
  * **Feito:** chaves VAPID (um par por barbearia; o painel de barbearias gera e mostra ao criar, `npm run vapid:gerar` gera à mão), `sw.js` com `push` e `notificationclick`, coleção `inscricoesPush`, `POST /push/inscricoes` e o aviso "Ativar notificações" na tela do agendamento do cliente (só com agendamento ativo e `VITE_VAPID_PUBLIC_KEY` configurada; em desenvolvimento o service worker não é registrado, então o aviso só aparece no build de produção).
  * **Feito também:** `web-push` instalado e o envio no BFF (`api/_lib/services/push`), sempre com `await` antes de responder e sem nunca derrubar a operação que o disparou. **Cliente:** ao aceitar (o agendamento vira `CONFIRMED`), o aviso vai aos aparelhos do ID do navegador dele e abre `/agendamento/:codigo`. **Equipe:** ao criar o pedido, conforme a configuração "Avisos de agendamento para a equipe" (`TODOS`: sempre; `PRECISA_CONFIRMAR_CONTATO`: só se o contato do cliente ainda não foi confirmado, a mesma regra da pendência), para os aparelhos de quem recebe avisos (admin e gerente; barbeiro só com a permissão). Cada pessoa inscreve o próprio aparelho no convite "Ativar notificações" no topo da Agenda (`POST /painel/push/inscricoes`). Inscrição recusada com `410`/`404` é apagada.
  * **Chaves no envio:** o par VAPID da barbearia (privada cifrada no banco); na falta dele, `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` do ambiente. `VAPID_SUBJECT` (`mailto:...`) é obrigatório: sem ele nenhum push sai.
  * **Falta:** avisar o cliente de recusa/cancelamento pela equipe e lembretes antes do horário.
  * Enquanto isso o cliente acompanha o status na tela de consulta e pela conversa no WhatsApp.

### 2.6. Autenticação & Proteção Anti-Flood
Para impedir que alguém lote a agenda falsa ou trave horários de propósito:
* **Identidade Obrigatória:** o cliente pode se identificar de duas formas **[Decidido]**:
  * **Cadastrado:** cria um **perfil** com **Google OAuth**. Participa da gamificação (2.11), se estiver ativa.
  * **Direto, só com o número de WhatsApp:** agenda informando o número, **sem criar perfil**. **Não participa da gamificação.**
  * **Telefone obrigatório [Decidido]:** vale para quem agenda direto e para o cliente com Google. O número **não é verificado por código** (sem OTP); a verificação é a confirmação manual de contato, abaixo.
  * **[Assumido]** Não existe cadastro por telefone com código: o login do cliente é só o Google.
  * **Verificar o número de WhatsApp sem custo:** não há caminho gratuito garantido. O que se sabe:
    * **Google OAuth é gratuito** e dá uma identidade real (e-mail verificado), mas **não prova um número de telefone**.
    * **Enviar o código pelo WhatsApp** (API oficial da Meta, ou serviços como Twilio Verify e Telnyx) é **cobrado por mensagem**, e os preços mudam por país e por época. Conferir a tabela de preços atual da Meta antes de orçar.
    * **Verificação reversa (ideia, não confirmada):** o cliente **envia** um código ao WhatsApp da barbearia e o sistema confere quem enviou. Receber mensagens do cliente tende a não ser cobrado e o remetente já vem autenticado pelo WhatsApp, mas isso exige a API oficial com webhook (backend) e checar as políticas da Meta antes de construir.
    * **Verificação manual:** no modo `MANUAL` o barbeiro já aprova cada agendamento e pode confirmar o contato pelo próprio WhatsApp. Custo zero, mas não escala.
    * **Sem verificação, mitigando:** limite de agendamentos ativos por número, rate limit por IP e aprovação manual cobrem grande parte do risco de agenda falsa.
  * **Não há verificação automática do número.** A confirmação é manual, feita por quem fala com o cliente pelo WhatsApp (abaixo).
  * **Confirmação de contato [Decidido]:** na **agenda**, todo agendamento de um cliente cujo **contato ainda não foi confirmado** mostra um botão **"Confirmar contato"**.
    * **O agendamento já existe na agenda desde o fim do fluxo**, em paralelo à confirmação. O horário fica reservado, com status **aguardando confirmação** (`AWAITING_CONTACT`, ver 2.5), inclusive no modo `AUTO`.
    * **Ao finalizar o agendamento**, se o número ainda não está verificado, a tela mostra o status **"Aguardando confirmação do agendamento"** e o aviso: *"Primeira vez por aqui, pra agilizar a confirmação do seu agendamento, por favor enviar a msg no WhatsApp."* Junto, um botão leva o cliente ao **WhatsApp da barbearia**, com uma mensagem já preenchida (nome, data e hora, serviços e um código curto do agendamento). É um botão, não um redirecionamento automático. O cliente pode ignorá-lo, mas o agendamento segue aguardando até o contato ser confirmado.
    * Quando a mensagem chega, o barbeiro (ou gerente/admin) confere que o **número que enviou é o mesmo informado no agendamento** e clica em **"Confirmar contato"**. O número passa a constar como **verificado** na base.
    * Se o cliente não mandar a mensagem, o barbeiro pode iniciar a conversa por conta própria e confirmar da mesma forma.
    * Depois disso, **os próximos agendamentos desse cliente (ID do navegador ou conta) não mostram mais o botão** e a agenda exibe um selo de contato verificado.
    * **Selo para o cliente [Decidido]:** o cliente com número confirmado passa a ter um **selo de verificado no perfil dele**. É assim que ele sabe que foi confirmado.
    * **Cliente sem login [Decidido]:** guarda só um **cadastro simples** (nome e número de WhatsApp). É reconhecido por um **ID que o próprio app gera e guarda no aparelho** (navegador). Um site não tem acesso a um ID único de hardware confiável, então esse ID some se o cliente limpar os dados, trocar de navegador ou aparelho, ou perder o telefone.
    * **Login sempre oferecido [Decidido]:** a conta (Google) guarda o cadastro e o **estado de número confirmado** e funciona em qualquer aparelho. Quem não faz login perde isso ao trocar de aparelho e precisa confirmar o número de novo.
    * **Login obrigatório [Decidido]:** quem decide é o **admin**, em Configuração > Agenda > "Exigir login para agendar" (`exigeLoginParaAgendar`, desligado por padrão). Ligado, o cliente escolhe serviço e horário e preenche nome e WhatsApp normalmente; na tela de finalizar aparece o botão do Google acima do "Confirmar", e confirmar sem vincular a conta mostra o aviso de que o vínculo é necessário. O servidor responde **401 `LOGIN_OBRIGATORIO`** a quem tenta agendar sem a conta Google. A exigência só vale se a barbearia tem login Google configurado (`googleClientId`); sem ele, ninguém conseguiria entrar e a barbearia ficaria sem agendar. O botão "Entrar com Google" aparece na Home nos dois casos.
    * **Cliente verificado [Decidido]:** só quem tem **e-mail no banco**, isto é, conta Google (o e-mail é o ID do cliente). É o único que ganha o selo de verificado e, no modo de confirmação Automático, tem o agendamento criado já **Confirmado**. A confirmação manual pela barbearia (WhatsApp) continua liberando o agendamento, mas **não dá o selo**. As regras ficam em `clienteVerificado` (selo) e `contatoDispensaConfirmacao` (status e ações), em `api/_lib/services/cliente/verificacao.ts`.
    * **Consulta de status:** o cliente com o ID no aparelho vê o status do agendamento e o selo. Sem ele, o **código curto** do agendamento e a conversa no WhatsApp servem de apoio.
    * **Onde a confirmação fica guardada [Decidido]:** ela está ligada ao **ID gerado no navegador** do cliente, **não ao número**. Existe porque o gerente ou o admin falou com a pessoa pelo número e ela confirmou que é válido. Quando o cliente cria o cadastro (Google), **o ID vira o e-mail**: o cadastro herda a confirmação e funciona em qualquer aparelho. Em outro navegador, sem login, o agendamento volta a "aguardando confirmação". Digitar um número já confirmado em outro navegador **não** pula a confirmação.
    * Registrar **quem confirmou e quando**.
    * Custo zero: o direcionamento é um link `wa.me` para o número da barbearia (configurado no painel, ver 2.8), e a confirmação é só uma marcação.
    * **Por que funciona melhor:** quem manda a mensagem **inicia** a conversa, então o WhatsApp mostra ao barbeiro o número real de quem escreveu. Falsificar o número de outra pessoa passa a ser difícil. É a "verificação reversa" feita manualmente, sem API e sem custo.
    * **Limite honesto:** depende de o barbeiro conferir o número com atenção, e não escala bem se o volume crescer muito. Para o objetivo (impedir agenda falsa) basta no início.
    * **Quem pode confirmar o contato [Decidido: configurável]:** confirmar só faz sentido para quem **vê as mensagens que chegam no WhatsApp da barbearia**. Cada barbeiro tem o próprio celular e número pessoal, e **não enxerga** a conversa do número da barbearia. Se qualquer conta de barbeiro pudesse clicar, confirmaria **sem ver** quem escreveu, e a verificação perderia o sentido.
      * O padrão é **por cargo: admin e gerente podem confirmar**. Todos veem que o contato precisa ser confirmado, mas o barbeiro não confirma.
      * **Exceção individual:** o admin pode conceder a permissão **"pode confirmar contato"** a um barbeiro específico, e pode retirá-la depois.
      * **Cenário previsto:** o admin sai do sistema, o barbeiro entra com a **própria conta** no celular da barbearia e usa o mesmo WhatsApp do aparelho para confirmar. Para isso o admin concede a permissão ao barbeiro.
      * **Risco aceito:** a permissão é da conta, não do aparelho. Enquanto estiver ligada, esse barbeiro também poderia confirmar de outro celular, sem ver a conversa da barbearia. Por isso a permissão deve ser retirada quando ele deixar de cuidar do WhatsApp. **[Decidido]** Sem permissão temporária: a permissão fica ligada até o admin retirá-la.
      * A conta do admin não depende de aparelho: pode estar no celular ou no computador dele, e continua sendo **um número só** da barbearia. O que importa é quem acessa o WhatsApp da barbearia.
      * Quem não tem a permissão **vê** o agendamento aguardando contato, mas **não** o confirma (nem por "Aceitar" no modo `MANUAL`).
    * **[Em aberto]** Se o cliente **nunca manda a mensagem** ou o número é falso: o barbeiro cancela o agendamento e marca o número como suspeito/bloqueado? (O prazo para liberar horários sem contato é configuração da barbearia, ver o item seguinte.)
    * **Horário reservado sem contato confirmado [Decidido: fica por conta do estabelecimento]:** um agendamento aguardando contato **segura o horário** (inclusive no `AUTO`), então alguém poderia segurar horários com números falsos e nunca responder. O tratamento é da barbearia, com duas ferramentas:
      * **Notificação** ao barbeiro/admin quando surge um agendamento que pede atenção (abaixo).
      * **Prazo opcional de liberação automática:** sem contato confirmado nesse tempo, o horário é liberado e o agendamento vira `CANCELLED`. **0 = nunca libera sozinho** (**[Assumido]** padrão); então só o barbeiro cancela.
      * **Limite:** a notificação só ajuda se alguém olhar. Sem prazo e sem atenção, horários podem ficar presos. O limite de agendamentos ativos por número continua como proteção base.
    * **Notificações para a barbearia [Decidido]:** a barbearia escolhe quando ser avisada de um agendamento:
      * **Todos os agendamentos.**
      * **Só quando precisa confirmar contato** (número ainda não verificado). **[Assumido]** padrão.
      * Não existe opção "só novos clientes": na prática é o mesmo caso de "precisa confirmar contato", porque todo cliente novo chega com número não verificado. A única diferença seria um cliente antigo cujo número nunca foi confirmado, e esse também deve ser avisado.
      * **Aviso:** um **indicador dentro do painel** (contador e destaque na agenda), atualizado por consulta ao BFF, e o **push** para os aparelhos inscritos da equipe (2.5).
      * **Quem recebe [Decidido: configurável]:** o padrão é **por cargo: admin e gerente recebem**; o barbeiro **vê** a pendência na agenda (contador e destaque), mas não recebe aviso. O admin pode ligar a permissão **"recebe avisos de agendamento"** para um usuário específico, como exceção. Funciona também sem barbeiro definido (2.4).
    * **WhatsApp da barbearia [Decidido]:** um **número único**, configurado no painel. Todas as mensagens de confirmação chegam nele, independente do barbeiro.
    * **Cliente com Google [Decidido]:** informa o WhatsApp (telefone obrigatório). **[Assumido]** O Google não verifica telefone, então o contato dele também é confirmado manualmente na primeira vez, como no acesso direto.
    * **Cadastro depois [Decidido]:** como o ID do navegador **vira o e-mail** no cadastro, o histórico do cliente (e os pontos, quando a gamificação entrar) acompanha o cadastro. Não é preciso casar por número.
* **Travas Anti-Flood no BFF:**
  * **Limite de Agendamentos Ativos por Usuário:** Ex.: máximo de `1` (ou `2`, configurável) agendamento ativo (`AWAITING_CONTACT`, `PENDING_APPROVAL` ou `CONFIRMED`) futuro por conta/telefone simultaneamente. Para marcar outro, precisa concluir ou cancelar o atual.
  * **Cooldown / Rate Limit:** Bloqueio de múltiplas requisições em curto espaço de tempo por IP e por `userId`.
  * **Regra de Cancelamento / No-Show:** Se o cliente cancelar em cima da hora ou faltar (`NO_SHOW` marcado pelo barbeiro), o sistema pode exigir aprovação manual obrigatória para aquele cliente nos próximos cortes ou aplicar cooldown temporário.
* **[Adiado]** O anti-flood completo fica para depois, para pensarmos melhor. Furos já identificados: o ID do navegador some ao limpar os dados e o número não é verificado, então um limite por eles é fácil de driblar; `AWAITING_CONTACT` precisa contar como agendamento ativo; e o cliente com Google hoje ficaria sem limite.
* **Limite de agendamentos ativos [Adiado, ideia anterior]:** vale para quem **não tem cadastro** (sem login), contado por número/aparelho. **[Assumido]** É por quantidade de agendamentos ativos (não por tempo reservado) e independe do barbeiro.

### 2.7. Perfis de Acesso **[Decidido]**

| Perfil | O que faz |
|---|---|
| **Cliente** | Agenda, acompanha e cancela os próprios agendamentos. Pode ter **perfil** (cadastro com Google) ou agendar direto pelo WhatsApp, sem perfil (2.6). |
| **Barbeiro** | Opera a agenda: **vê todos os agendamentos [Decidido]**, mas só age nos seus (aceita/recusa no modo manual, **puxa clientes** (ver 2.4), marca `NO_SHOW`, conclui atendimentos) e, **se tiver a permissão** (2.6), confirma o contato de clientes com número ainda não verificado. Tem **perfil próprio** com o heatmap do mês (2.10). **Não configura nada**, com uma exceção: pode cadastrar **recompensas** da gamificação, que está fora do primeiro corte (2.11). |
| **Gerente** | Perfil concedido pelo admin a um barbeiro. **Por enquanto só aceita confirmações**: aceita ou recusa agendamentos, recebe avisos e confirma contato (2.6). **Não configura nada** e não acessa as análises (2.9). Poderá ganhar mais poderes depois. |
| **Admin (dono)** | Tem tudo que o barbeiro tem **e** altera qualquer configuração. Acessa a **página de análises** (2.9) e decide quem mais pode vê-la. Pode promover outros barbeiros a **gerente** ou **admin**. |

### 2.8. Painel & Configurações
Quem configura: só o **admin** (ver 2.7). Configurações da barbearia **[Decidido]**:

* **Grade de horários:** 15 / 30 / 60 min, padrão 15, e a opção de o atendimento ultrapassar a grade (ver 2.3.2).
* **Intervalo entre atendimentos:** em minutos, 0 = sem intervalo (ver 2.3.3).
* **Modo da agenda:** `FREE` ou `SEQUENTIAL` com janela $N$ (ver 2.3.5).
* **Modo de confirmação:** `AUTO` ou `MANUAL` (ver 2.5).
* **Permitir que o cliente escolha o barbeiro:** liga/desliga (ver 2.4).
* **Limite de agendamentos ativos por cliente** (ver 2.6).
* **Gamificação:** liga/desliga (ver 2.11), **fora do primeiro corte**.
* **Número de WhatsApp da barbearia:** destino do botão que leva o cliente ao WhatsApp após agendar (ver 2.6).
* **Notificações de agendamento:** todos / só quando precisa confirmar contato (ver 2.6).
* **Prazo para liberar horário sem contato confirmado:** 0 = nunca libera sozinho (ver 2.6).
* **Permissões por usuário (exceções ao padrão por cargo):** "recebe avisos de agendamento" e "pode confirmar contato" (ver 2.6).
* **Catálogo de serviços** com questionários (ver 2.1).
* **Barbeiros**, horários de cada um e **perfis de acesso** (ver 2.4 e 2.7).
* ~~**Avançado:** vão mínimo (ver 2.3.4).~~ Removido.

**[Assumido]** Todas essas configurações são **globais** da barbearia, e só o horário é por barbeiro.

### 2.9. Análises (admin; gerente só com permissão) **[Decidido: acesso e escopo / Adiado: detalhes]**
Página de métricas, visível para o **admin**. O **gerente** só acessa com permissão concedida pelo admin; o **barbeiro** não acessa (vê só o próprio perfil, 2.10). Conteúdo desejado:
* **Lista de clientes** e os **mais frequentes**.
* **Quanto cada barbeiro atendeu** (quantidade e tempo).
* **Tempo entre cortes** (intervalo entre visitas de um mesmo cliente).
* Visão de movimento por dia estilo **heatmap "GitHub Contributions"**, geral e por barbeiro. O heatmap individual também aparece no **perfil de cada barbeiro** (2.10), visível para ele mesmo.

**[Adiado]** Período exibido, métricas exatas (agendamentos, horas, receita), filtros e como cada métrica é calculada ficam para depois, quando já houver dados reais.

### 2.10. Perfil do Barbeiro **[Decidido; heatmap fora do primeiro corte]**
Cada barbeiro tem um perfil próprio, que mostra o **heatmap do mês** (estilo "GitHub Contributions").
* **Navegação:** o barbeiro pode **voltar para ver os meses anteriores** (e retornar ao mês atual).
* O barbeiro vê o **próprio** perfil. O admin vê o de todos (2.9).
* **[Assumido]** Cada célula do heatmap é um dia, e a intensidade é a **quantidade de atendimentos concluídos** no dia.
* **[Em aberto]** O barbeiro enxerga o perfil e o heatmap de outros barbeiros, ou só o dele? Há outros dados no perfil além do heatmap (conquistas, nível, metas, ver 2.11)?

### 2.11. Gamificação **[Fora do primeiro corte: ideia guardada para depois]**
Gamificar **o atendente (barbeiro) e o cliente**.

* **Liga/desliga no painel** (configuração global da barbearia, ver 2.8). Desligada, nenhuma tela de gamificação aparece.
* **Quem participa:**
  * **Barbeiros:** todos.
  * **Clientes:** **somente os cadastrados** (perfil com Google). Quem agenda direto pelo WhatsApp, sem perfil, **não participa**, mesmo com a gamificação ligada.
* **Pontos [Decidido]:** só **atendimento concluído** gera pontos. Falta (`NO_SHOW`), cancelamento e agendamento pendente não pontuam, para ninguém ganhar agendando e faltando.
* **Ranking [Decidido]:** existe e é **visível somente para o admin**. Barbeiros e clientes não veem ranking.
* **Recompensas [Decidido]:** o **barbeiro pode cadastrar serviços** que o cliente "compra" com pontos (ex.: um corte pago com X pontos). É uma **exceção** ao "barbeiro não configura" (2.7).
* **[Adiado]** A mecânica restante (valores, níveis, conquistas), para quando já houver dados reais. Ideias candidatas, **nenhuma decidida**:
  * *Barbeiro:* pontos por atendimento concluído, nível, metas do mês, sequência de dias/semanas com atendimentos, conquistas.
  * *Cliente:* pontos por visita, sequência de visitas regulares, nível de fidelidade, recompensa a cada N cortes (ex.: desconto ou serviço grátis).
* **[Em aberto]**
  * **Aprovação das recompensas:** uma recompensa tem custo real para a barbearia (serviço grátis). Qualquer barbeiro cadastra livremente, ou o admin precisa aprovar? Quem define o preço em pontos?
  * Quando a gamificação é **desligada**, os pontos se mantêm? (Sugestão: manter, para voltarem se for religada.)
  * Um cliente que **se cadastra depois** herda os pontos dos agendamentos anteriores feitos só com WhatsApp? **Sugestão:** só herdar se o número foi **verificado**. Sem verificação, alguém poderia se cadastrar e reivindicar o número de outra pessoa. O mais simples é começar do zero.

---

## 3. Modelagem de Dados (rascunho)

Rascunho para guiar a conversa, não contrato final. **[Assumido]** feito pelo melhor julgamento, para analisarmos depois. Todo documento tem o campo **`tenant`** (ver 6.6). Datas em ISO. **[Em aberto]** O fuso horário da barbearia (para "dia", expediente e agenda) fica na configuração.

| Coleção | Conteúdo | Observação |
|---|---|---|
| `barbearias` | `tenant`, nome, ativa | registro dos tenants válidos (equivalente a `empresas` no GlobMenu) |
| `configuracoes` | um documento por tenant: estilo de horários e intervalo da grade, intervalo entre atendimentos, modo da agenda e janela $N$, modo de confirmação (`AUTO`/`MANUAL`), cliente escolhe barbeiro (sim/não), número de WhatsApp da barbearia, prazo de liberação sem contato, notificações (todos / só quando precisa confirmar), fuso horário | a gamificação ativa entra quando ela entrar (2.11) |
| `categorias` | nome, ordem, `subcategorias[]`, ativa | nome único por tenant (padrão do GlobMenu, 6.1) |
| `servicos` | `categoriaId`, subcategoria, nome, descrição, preço, **duração base (min)**, ordem, ativo, atributo de restrição (reservado), `perguntas[]` com `opcoes[]` (rótulo, ajuste de duração, ajuste de preço) | nome único dentro da categoria; `perguntas` embutidas |
| `equipe` | quem entra no sistema: nome, **e-mail**, **`googleSub`** (identificador da conta Google, gravado no primeiro login; não há senha), papel (`ADMIN`, `MANAGER`, `BARBER`), ativo; **`atende`** (aparece na agenda como barbeiro), `horarios[]` por dia da semana (expediente, almoço), folgas, permissões individuais (`recebeAvisos`, `confirmaContato`) | e-mail único por tenant. Barbeiro, gerente e admin ficam na mesma coleção; admin e gerente que também cortam têm `atende` ligado |
| `clientes` | **ID gerado no navegador**, nome, **telefone (WhatsApp, obrigatório, criptografado em repouso como no GlobMenu)**, e-mail (quando cadastrado com Google), **contato confirmado** (quando e por quem, ou vazio) | ao cadastrar, o cadastro passa a ser achado pelo e-mail e herda o ID e a confirmação (2.6) |
| `agendamentos` | `clienteId`, status, **`blocos[]`** (um por pessoa: apelido, `barbeiroId` opcional até alguém puxar, início, fim, serviços com **snapshot** de nome, preço e duração, respostas), modo (`SEQUENCIA` ou `AO_MESMO_TEMPO`, quando há mais de um bloco), totais (duração, preço), **código curto**, quem confirmou e quando | sem `barbeiroId`, início e fim no topo: cada bloco tem os seus (no simultâneo são barbeiros diferentes). Início e fim gerais são derivados dos blocos |
| `estatisticasMensais` | `mes` ("AAAA-MM" no fuso da barbearia), `servicos[]` (id, nome, quantidade, receita do mês, só atendimento concluído), quando fechou | um resumo por mês encerrado, gravado uma vez e nunca reescrito (único por tenant e mês; mês sem atendimento fica vazio). As análises mostram dia a dia só os últimos 3 meses; os anteriores vêm destes resumos, por mês e por ano, e os agendamentos antigos podem ser apagados sem perder o relatório. Por isso um agendamento de mês encerrado não pode mais ser concluído |
| `inscricoesPush` | cliente ou equipe, endpoint e chaves da inscrição, dispositivo | só quando o Web Push entrar; limpeza em `410 Gone` |

**Status do agendamento [Assumido]:** `AWAITING_CONTACT`, `PENDING_APPROVAL`, `CONFIRMED`, `COMPLETED`, `CANCELLED` e `NO_SHOW`.
* `AUTO` com contato já confirmado → `CONFIRMED`.
* `AUTO` sem contato confirmado → `AWAITING_CONTACT` → `CONFIRMED` quando alguém confirma o contato.
* `MANUAL` → `PENDING_APPROVAL` → "Aceitar" (que também confirma o contato) → `CONFIRMED`; "Recusar" → `CANCELLED`.
* `CONFIRMED` → `COMPLETED` ou `NO_SHOW` (marcado pelo barbeiro) ou `CANCELLED`.

**Índices [Assumido]:** `agendamentos` por `(tenant, blocos.barbeiroId, blocos.inicio)` para o cálculo de disponibilidade; por `(tenant, codigoCurto)` único; por `(tenant, clienteId, criadoEm)` para o histórico do cliente.

---

## 4. Decisões Tomadas

1. O catálogo de serviços é livre e editável; **não há serviços fixos**.
2. O cliente escolhe serviços, o sistema soma a duração e **só mostra horários em que tudo cabe**.
3. Serviços podem ter **questionário** que altera duração e/ou preço.
4. O atributo de **restrição de combinação** existe, mas **sem regra por enquanto**.
5. Cada barbeiro tem **horário próprio**; a disponibilidade usa a **janela contínua por barbeiro** e a capacidade simultânea é a soma dos barbeiros em expediente.
6. **Dois estilos de horários:** **Redondo** (grade de 15/30/45/60, padrão 15) e **Compacto** (colados nos vizinhos). Isso substitui as ideias anteriores de grade fixa/flexível, "aplicar intervalo" e "grudar horários" como opções separadas.
7. O **intervalo entre atendimentos** é configurável (0 = sem), somado depois do fim de cada agendamento, nos dois estilos.
8. O agendamento guarda um **snapshot** de serviços, respostas, duração e preço.
9. **Modo Livre** e **modo Sequência** (janela configurável) continuam existindo.
10. **"Permitir que o cliente escolha o barbeiro"** é uma configuração: ligada, o cliente escolhe; desligada, o agendamento nasce sem barbeiro e o **barbeiro puxa** o cliente.
11. **Perfis:** cliente, barbeiro (opera, não configura), gerente e admin (dono). Só o admin acessa as **análises** e pode promover barbeiros a gerente/admin.
12. **O projeto começa já com BFF + PostgreSQL** (a ideia anterior de MVP em `localStorage` foi substituída). O `localStorage` fica só para o cliente sem cadastro (ID do navegador); o rascunho do agendamento fica só na memória da página.
13. Cada **barbeiro tem perfil** com o **heatmap do mês**, podendo navegar pelos meses anteriores.
14. Existe **gamificação para barbeiros e clientes**, ativada ou desativada no painel. Só participam clientes **cadastrados** (Google); quem agenda direto pelo WhatsApp, sem perfil, não participa.
15. O cliente pode **cadastrar perfil com Google** ou **agendar direto pelo número de WhatsApp**.
16. **Só atendimento concluído gera pontos**; falta e cancelamento não pontuam.
17. **Ranking só para o admin.** O **barbeiro pode cadastrar recompensas** (serviços comprados com pontos).
18. O número de WhatsApp **não é verificado no agendamento**, e o agendamento já existe na agenda. Se o número não está verificado, o cliente é **direcionado ao WhatsApp da barbearia** ao finalizar, e a agenda mostra o botão **"Confirmar contato"** para o barbeiro. Depois de confirmado, o cliente (ID do navegador ou conta) fica com o contato confirmado e o botão some dos próximos agendamentos.
19. Enquanto o número não está confirmado, **mesmo no modo `AUTO`** o cliente vê **"Aguardando confirmação do agendamento"**, com o aviso para enviar a mensagem no WhatsApp. O agendamento vira `CONFIRMED` quando o barbeiro confirma o contato.
20. O risco de **horários presos** por agendamentos sem contato fica por conta do **estabelecimento**: ele escolhe quando ser **notificado** (todos / só quando precisa confirmar contato) e pode definir um **prazo opcional** de liberação automática (0 = nunca).
21. No modo `MANUAL`, **"Aceitar" e "Confirmar contato" são um passo só**: aceitar um agendamento de número não confirmado também confirma o contato.
22. O cliente com número confirmado ganha um **selo de verificado no perfil dele**.
23. **Avisos de agendamento e confirmação de contato seguem o cargo:** admin e gerente recebem o aviso e podem confirmar; todos veem a pendência. O admin pode abrir **exceções individuais** (ex.: um barbeiro que usa o celular da barbearia). Confirmar contato exige acesso ao WhatsApp da barbearia, então o barbeiro **não** confirma por padrão.
24. O **WhatsApp da barbearia é um número único**.
25. **Cliente sem login** tem um cadastro simples (nome e número), reconhecido por um ID gerado no aparelho. O **login é sempre oferecido** e guarda o cadastro e o número confirmado entre aparelhos.
26. **Gerente**, por enquanto, só **aceita confirmações** (aceita ou recusa agendamentos, recebe avisos e confirma contato). Não configura e não acessa análises.
27. O **anti-flood** foi **adiado** para pensarmos melhor (2.6).
28. **Análises** (período, métricas, filtros) e a **mecânica da gamificação** ficam para depois, quando já houver dados.
29. O cliente pode **agendar para mais de uma pessoa** no mesmo agendamento: no final, **"+ pessoas"** adiciona outros serviços para outra pessoa (ex.: o filho). O agendamento é um só e o cliente escolhe entre **atendimento seguido** (um depois do outro, mesmo barbeiro, somando as durações) e **barbeiros diferentes ao mesmo tempo**, em duas abas com os horários que encaixam.
30. **Um código, várias barbearias:** um só servidor e um só banco atendem todas, cada uma com o seu tenant (resolvido pelo host) e branding (ícones, título, descrição), todos no mesmo repositório. O BarberHouse é o primeiro.
31. **Login da equipe** (admin, gerente e barbeiro) é **só pelo Google** (revisto em 2026-11-28; antes era e-mail e senha). O admin cadastra o e-mail da pessoa e só entra quem tem esse e-mail e está ativo; o `sub` da conta é gravado no primeiro login e conferido depois. Não há senha, troca nem redefinição.
32. O **contato confirmado** fica ligado a um **ID gerado no navegador** do cliente, não ao número. A confirmação existe porque o gerente ou o admin falou com a pessoa pelo WhatsApp. No cadastro com Google o ID vira o e-mail e leva a confirmação junto.
33. **Telefone (WhatsApp) é obrigatório** para todo cliente, inclusive com Google.
34. A **gamificação** fica **fora do primeiro corte**.
35. **Pagamento** é no estabelecimento; não há pagamento online.
36. **PostgreSQL desde o primeiro corte**; o `localStorage` serve só para o cliente sem cadastro (ID); o rascunho do agendamento fica só na memória.
37. **Ícones:** `lucide-react` aprovado.
38. **Primeiro corte:** sem Web Push, sem heatmap do barbeiro e sem atendimento simultâneo; com login Google do cliente (seção 1).
39. **Dependências aprovadas:** `pg`, `react-router-dom`, `clsx`, `lucide-react` e `google-auth-library`. `web-push` aprovado para quando o push entrar.
40. **BFF em rota única** `api/[...path].ts`, e **desenvolvimento com o Node 22 nativo** (sem `tsx`, `dotenv` e `concurrently`).
41. **Regra do Sequência com o Compacto:** o Compacto gera os inícios colados e o Sequência os filtra pela janela contada do término do último atendimento.
42. **Fonte Poppins** aprovada; **Storybook não**; testes de componentes, novo agendamento pelo balcão, aviso com "exigir leitura" e convite para instalar o app ficam para depois.
43. **Etapa 0 concluída** (`docs/proposta.md`, seção 8).

## 5. Pontos em Aberto

1. **Escolha do barbeiro desligada:** como um agendamento sem barbeiro ocupa a agenda, quem pode puxar, prazo e o que acontece se ninguém puxar.
2. **Escolha do barbeiro ligada:** existe também a opção "Qualquer um"?
3. **Gerente:** por enquanto só aceita confirmações. Quando e o que mais ele ganha (configurações, barbeiros, análises)?
4. **Sequência no estilo Compacto [Decidido]:** o Compacto gera os inícios colados e o Sequência os filtra pela janela contada do término do último atendimento.
5. **Vão mínimo:** removido do produto (ver 2.3.4).
6. **Anti-flood (adiado):** pensar melhor o limite por número e aparelho (fácil de driblar), contar `AWAITING_CONTACT` como ativo e o limite do cliente com Google.
7. **Análises:** adiado para quando já houver dados reais (período, métricas e filtros).
8. **Contato que não responde ou número falso:** o barbeiro cancela e bloqueia?
9. **Gamificação:** fora do primeiro corte. Ficam guardadas as dúvidas (aprovação de recompensas, preço em pontos, o que acontece ao desligar, valores, níveis e conquistas).
10. **Perfil do barbeiro:** ele vê o heatmap de outros barbeiros? Há mais dados no perfil além do heatmap?
11. **Primeiro corte:** decidido (seção 1). Falta fechar a regra do Sequência com o Compacto e autorizar o início da construção (`docs/proposta.md`).
12. **Agendar para mais de uma pessoa:** como o atendimento simultâneo se combina com Compacto, Sequência e a escolha de barbeiro; quem escolhe os barbeiros no simultâneo; limite por agendamento; pontos da gamificação.

---

## 6. Reaproveitamento do GlobMenu

Projeto vizinho, em `C:\Projetos\vite\GlobMenu` (pedidos de marmita). Foi lido só como **referência**, e o arquivo `.env` dele não foi aberto. Stack dele: React 19 + Vite em JavaScript, API em `/api`, banco de documentos, Ably (tempo real) e **multi-tenant** (campo `tenant` em todo documento).

### 6.1. Como um item é registrado: categoria + produto **[Referência]**
* **`categorias`:** `tenant`, `name` (até 60), `order`, `subcategorias[]` (só nomes), `montagem` (fila de montagem, específico de comanda), `active`. Índice único `(tenant, name)`.
* **`produtos`:** `tenant`, `name` (até 80), `description` (até 300), `price` (opcional), **`categoryId`** (ObjectId da categoria), `subcategoria` (opcional; precisa existir na categoria), `order`. Índice único `(tenant, categoryId, name)`.
* O BFF valida o corpo, confere que a categoria existe e que a subcategoria pertence a ela, e devolve **DTOs** sem `tenant` nem id cru. O banco tem **esquema SQL** com restrições e índices, aplicado de forma idempotente por um script (`npm run db:aplicar`).
* Outras coleções dele: `grupos` (opções tipo "tamanho", com preço e **regras por categoria**: exigida e máximo de itens), `tabs` (abas da home), `cardapios` (dias da semana e o que está ativo), `indisponibilidades` (por dia), `configuracoes` (horários por dia, WhatsApp, confirmação), `pedidos` e `usuarios`.

### 6.2. Mapeamento para o BarberHouse **[Assumido]**

| GlobMenu | BarberHouse |
|---|---|
| categoria | categoria de serviço (Cabelo, Barba, Química...) |
| produto | serviço, com **duração** e **perguntas** a mais |
| grupo (tamanho com preço e limites) | opções do questionário (ajustam duração e preço) |
| montagem do pedido em etapas (`useOrderBuilder`) | escolha dos serviços e, no fim, "+ pessoas" |
| `pedidos.grupos[]` com seleções | `agendamentos.blocos[]` |
| `configuracoes.horarios` e `whatsapp` | horários da barbearia e WhatsApp único |
| `confirmacaoObrigatoria`, `confirmarWhatsapp` e status "confirmacao" | `AWAITING_CONTACT` e confirmar contato (2.5 e 2.6) |
| `usuarios.role` e `visibleColumns` | papéis (admin, gerente, barbeiro) e permissões |
| Ably (tempo real no painel) | **não será usado** (6.4); o painel atualiza por consulta ao BFF |
| telefone do cliente criptografado (AES-256-GCM) | número de WhatsApp do cliente |
| limite de tentativas de login | rate limit |
| `tenant` | várias barbearias no mesmo sistema |

O GlobMenu já tem um fluxo parecido com o nosso: o pedido do site pode nascer em "confirmação" até alguém confirmar com o cliente, inclusive pelo WhatsApp. O cliente também pede **sem login**, só com nome e telefone.

### 6.3. O que não entra direto
* O código dele é **JavaScript**. O BarberHouse exige **TypeScript estrito** e os limites do `AGENTS.md` (funções de até 20 linhas, arquivos com menos de 500 linhas). Então é **portar**, não copiar.
* As dependências dele (`react-router-dom`, `dotenv`) seriam **novas** aqui e, pelo `CLAUDE.md`, precisam de aprovação antes. O `ably` está descartado.
* O GlobMenu tinha e-mail e senha para a equipe; aqui a equipe também entra só com o Google (decisão 31), além do cliente.
* O **motor de disponibilidade** (janelas, estilos, simultâneo) não existe nele.

### 6.4. Decisões sobre o reaproveitamento
1. **Banco [Decidido]:** o BarberHouse usa um **PostgreSQL próprio**, num database dedicado (`agenda`), com usuário próprio. As variáveis são `DATABASE_URL` e `SESSION_SECRET`.
2. **Multi-tenant [Decidido]:** um só código e um só servidor, com a coluna `tenant` em toda tabela de dados, como no GlobMenu (ver 6.6).
3. **Fluxo em etapas [Decidido]:** o BarberHouse usa o **fluxo em etapas** da montagem do pedido do GlobMenu para escolher os serviços (ver 6.5).
4. **Tempo real [Decidido]:** **não usa Ably**, e nenhum serviço de tempo real por ora. O aviso de agendamento no painel se atualiza por consulta ao BFF (atualizar a tela ou consulta periódica). O Web Push, quando entrar, continua sendo a forma de avisar fora do painel.

### 6.5. Fluxo em etapas adaptado ao agendamento **[Decidido: usar o fluxo / Assumido: adaptação]**
O que o GlobMenu faz: cada **categoria vira uma seção/aba**, o cliente escolhe itens, a seção mostra um selo de progresso, e ao completar uma etapa o fluxo **avança sozinho para a próxima** que ainda falta, destacando-a. O rascunho do pedido é guardado no navegador, e o total é calculado ao vivo.

No BarberHouse:
* **Etapas = categorias de serviço** (Cabelo, Barba, Química...), na ordem de exibição. O cliente escolhe um ou mais serviços de cada uma.
* **Sem limite de itens por categoria por padrão.** Os limites do GlobMenu existem por causa do tamanho da marmita; num agendamento o cliente pode escolher quantos serviços quiser. Uma categoria só ganha limite ou "obrigatória" se isso fizer sentido para o negócio. **[Em aberto]**
* **Exigência mínima:** pelo menos **um serviço** no total para seguir.
* **Perguntas do serviço** (2.1) entram como uma etapa extra logo depois de escolher o serviço que tiver questionário.
* **Total ao vivo:** mostra **preço e duração total** enquanto o cliente escolhe, o que reforça "só mostramos horários em que tudo cabe".
* **Depois das etapas de serviços:** "+ pessoas" (2.2.1), as abas de horário **"Sequência"** e **"Ao mesmo tempo"** e, por fim, a tela de finalizar com o contato (2.6).
* **Rascunho só em memória [Decidido]:** diferente do GlobMenu, o que o cliente escolheu **não** é guardado no navegador. Navegar entre Home, Horário e Finalizar mantém (o `PedidoProvider` segura o estado), mas recarregar a página (F5) recomeça do zero.

### 6.6. Modelo de tenant: um código, várias barbearias **[Decidido]**
* **Um só projeto de código.** Um servidor único atende todas as barbearias, cada uma num subdomínio (`<barbearia>.eniv.com.br`) ou em domínio próprio. O BarberHouse é o primeiro, e outras barbearias entram do mesmo jeito (`npm run tenant:dominio`).
* **O que muda por barbearia** (registro dela no banco): o tenant (resolvido pelo host), a pasta de branding (ícones, favicon e imagens da instalação do PWA) e, opcionalmente, nome, nome curto e descrição. **Título** e **descrição** vêm do branding do tenant.
* **Branding no build:** um plugin do Vite troca, no resultado do build, ícones, favicon, manifest e `<title>` pelos da pasta `branding/<tenant>/` (modelo do `vite.tenantBranding.js` do GlobMenu). Assim cada barbearia instala o app com o seu ícone e nome, sem mexer nos arquivos versionados.
* **Banco compartilhado:** todos os tenants usam o mesmo database e a coluna `tenant` separa os dados. Uma tabela de **barbearias** (como `empresas` no GlobMenu) registra os tenants válidos.
* **Como o BFF descobre o tenant:** pela **sessão** (cookie assinado) quando há login; na vitrine pública, sem login, pelo cabeçalho `x-tenant-id`, validado contra a coleção de barbearias.
* **Cuidado de segurança:** o `x-tenant-id` é público (vai no bundle do front), então serve só para dados públicos (catálogo e disponibilidade). Dados pessoais (agendamentos, números de WhatsApp) exigem sessão ou, para o cliente sem login, um token do aparelho, e **nunca** podem ser lidos só pelo cabeçalho. O rate limit deve ser por tenant e por IP, para ninguém lotar a agenda de uma barbearia só por conhecer o id dela.
* **Database próprio:** o BarberHouse tem o seu database e o seu usuário na instância compartilhada (`mini-apps`), de modo que as tabelas e os dados dele não se misturam com os de outros projetos.
* **[Em aberto]** Como uma barbearia nova é criada (script que cria o tenant e o primeiro admin, como o `create-user.js` do GlobMenu) e quem faz isso.

---

## 7. Reaproveitamento do H365

Projeto vizinho, em `C:\Projetos\vite\h365` (rastreador de hábitos). Foi lido só como **referência**. Stack: React 19 + Vite em JavaScript, Tailwind 4, PWA, **sem backend** (tudo em `localStorage`).

### 7.1. O que dá para aproveitar **[Assumido]**

| H365 | Uso no BarberHouse |
|---|---|
| `heatmap.js` (grade estilo GitHub, calendário do mês, opacidade por contagem) e a tela da grade | heatmap do mês no perfil do barbeiro (2.10) e nas análises do admin (2.9). Falta a navegação para meses anteriores: as funções só geram o mês atual e precisam receber ano e mês |
| `achievements.js` (lista declarativa de conquistas com `check(stats)`, mais aviso e modal de desbloqueio) | conquistas da gamificação (2.11), para barbeiro e cliente. Criar uma conquista nova é só incluir um objeto na lista |
| `stats.js` (ofensiva atual e maior, semana completa, frequência por semana e mês, ranking) | estatísticas do barbeiro (dias seguidos com atendimento, atendimentos por semana e mês) e análises do admin (2.9) |
| gráfico de pizza e ranking com CSS `conic-gradient` | gráficos das análises **sem biblioteca de gráficos** |
| `manifest.json`, `sw.js` (rede primeiro, com cache offline) e metas para iOS | base do PWA (seção 1) |
| menu inferior e superior, tema claro/escuro, cor principal, modais, trava de scroll | peças de interface |

**Lição do H365 para a gamificação:** a conquista "Fênix" usa a **data real do sistema**, e não a data marcada, para não ser enganada por marcação retroativa. No BarberHouse, pontos e conquistas contam só **atendimento concluído**, com data real e calculados no servidor (2.11).

### 7.2. O que não entra direto
* O código é **JavaScript** e tem arquivos grandes (`HabitDetailsModal` com 487 linhas, `App` com 309, `StatsPage` com 286), contra os limites do `AGENTS.md`. É **portar para TypeScript e dividir**, não copiar.
* O `App.jsx` usa `localStorage` direto. Aqui tudo passa pelo `StorageService`.
* As estatísticas dele são calculadas **no navegador**. No BarberHouse devem ser calculadas **no BFF**, a partir do banco, porque o ranking é só do admin e os pontos não podem ser forjados no cliente.
* O `sw.js` já trata Web Push (eventos `push` e `notificationclick`, seção 2.5).
* O domínio dele é "hábito". As conquistas aqui seriam outras (ex.: primeiro atendimento, sete dias seguidos com atendimento, cem atendimentos).
* Dependências dele (`clsx`, `tailwind-merge`, `lucide-react`) seriam **novas** aqui e precisam de aprovação. O `GUIDELINES.md` já prevê um helper `clsx`/`cn` "quando aprovado".

### 7.3. Em aberto
1. **`lucide-react` [Decidido]:** aprovado para os ícones. `clsx` também **aprovado**. `tailwind-merge` não foi aprovado e só entra se for necessário.
2. As conquistas do H365 servem como ponto de partida para a lista inicial do BarberHouse?

---

## 8. Interface

Lido no GlobMenu (`OrderBuilder`, `PainelLayout`, `SiteAlert`, `index.css`) e no H365 (`BottomMenu`, `index.css`, modais). O objetivo é um projeto **limpo e simples** como os dois.

### 8.1. O melhor de cada um **[Assumido]**

| Vem do GlobMenu | Vem do H365 | Fica de fora |
|---|---|---|
| **Home com logo, nome em destaque, subtítulo e botão "Menu ↓"**, tudo numa tela só | Menu flutuante em pílula que **some ao rolar para baixo** e volta ao rolar para cima | O reducer de limites e obrigatoriedade do GlobMenu (é da marmita) |
| Escala de cores neutras e **cinco tons da marca derivados da cor principal do tenant** | Modais com **fundo desfocado** e animação de subida | Estilos inline do H365 (usamos classes) |
| Tema claro e escuro por classe | Alternância de tema | `localStorage` direto nos componentes |
| Abas em **pílulas** e seções em **acordeão** com selo de progresso | Visões **grade, semana e lista** | Tela de comanda e de entregador |
| **Barra fixa inferior** com total e botão | Avisos rápidos (toasts) | Estatísticas calculadas no navegador |
| Esqueletos de carga e **splash com o logo** | Ícones `lucide-react` | |
| **Aviso no topo** ao entrar (`SiteAlert`) | Manifest e service worker simples | |

### 8.2. Responsivo: celular e computador **[Decidido: os dois / Assumido: detalhes]**
* **Mobile-first.** Três faixas: celular (menos de 640 px), tablet (640 a 1023 px) e computador (1024 px ou mais).
* **Site do cliente:** no celular, coluna única com barra fixa inferior (total, duração e botão). No tablet, coluna centralizada com largura máxima. No computador, **duas colunas**: escolha à esquerda e **resumo fixo à direita**, no lugar da barra inferior.
* **Painel:** no celular, cabeçalho e **menu em pílula inferior** (padrão do H365). No computador, **barra lateral fixa**.
* **Agenda "Dia":** no celular, uma coluna por vez, com seletor de barbeiro. No computador, uma coluna por barbeiro, lado a lado.
* **Modais:** no celular sobem da base (folha); no computador são janelas centrais.
* **Acessibilidade:** alvos de toque de pelo menos 44 px, área segura do iPhone, `dvh`, foco visível, navegação por teclado.
* **Conferência:** cada tela é verificada com 375, 768 e 1280 px de largura.

### 8.3. Páginas **[Assumido]**

**Cliente (público)**

| Rota | Página | O que mostra |
|---|---|---|
| `/` | **Home** | Logo, nome com destaque, subtítulo, horário de funcionamento, botão "Agendar", **aviso**, e abaixo as **etapas por categoria** com total ao vivo |
| `/horario` | Escolher horário | Barbeiro (se a barbearia permitir), 7 abas de dias, horários |
| `/finalizar` | Finalizar | Resumo por pessoa, "+ pessoas", nome, telefone, entrar com Google, confirmar |
| `/agendamento/:codigo` | Status do agendamento | Status, selo de contato, botão do WhatsApp, cancelar |
| `/meus-agendamentos` | Meus agendamentos | Abas **Próximos** e **Histórico** |
| `/entrar` | Entrar com Google | |
| `/perfil` | Perfil | Nome, telefone, selo de verificado, sair |
| `*` | Página não encontrada | |

**Painel (equipe)**

| Rota | Página | O que mostra |
|---|---|---|
| `/painel/entrar` | Login da equipe | Botão do Google (só e-mail cadastrado) |
| `/painel` | **Agenda** | Visões **Dia, Semana e Lista**, filtro por barbeiro, pendências destacadas |
| `/painel/servicos` | Serviços | Abas **Categorias** e **Serviços** |
| `/painel/equipe` | Equipe | Barbeiros, horários, folgas, papéis e permissões (admin) |
| `/painel/configuracao` | Configuração | Abas **Sobre** (subtítulo, cor, WhatsApp e endereço), **Aviso**, **Funcionamento** e **Agenda** (inclui a confirmação) (admin) |
| `/painel/perfil` | Meu perfil | Dados e tema |

São **14 páginas** no primeiro corte (8 do cliente e 6 do painel). Ficam para depois: análises, perfil do barbeiro com heatmap e telas de gamificação.

### 8.4. Modais **[Assumido]**
Um único componente de modal, com duas formas: **folha** no celular e **janela** no computador.

* **Cliente:** perguntas do serviço (ao escolher um com questionário); adicionar pessoa ("+ pessoas"); cancelar agendamento; convite para entrar com Google depois de agendar; convite para instalar o app.
* **Painel:** detalhe do agendamento (confirmar contato, aceitar, recusar, concluir, falta, cancelar, abrir WhatsApp); confirmação de ação destrutiva; categoria; serviço (com perguntas e opções); barbeiro; horário semanal do barbeiro; folga; permissões do usuário; convidar membro da equipe e redefinir senha.

### 8.5. Abas **[Assumido]**
* **Home:** uma pílula por categoria de serviço.
* **Horário:** 7 abas de dias (hoje mais 6).
* **Meus agendamentos:** Próximos e Histórico.
* **Agenda:** Dia, Semana e Lista (menu em pílula).
* **Serviços:** Categorias e Serviços.
* **Configuração:** Sobre, Aviso, Funcionamento e Agenda (com a confirmação).
* **Equipe:** Barbeiros e Permissões.

### 8.6. Estados vazios, de carga e de erro **[Assumido]**

| Onde | Estado | Mensagem e ação |
|---|---|---|
| Home | Sem serviços cadastrados | "Serviços indisponíveis no momento. Volte mais tarde." |
| Home | Categoria sem serviço ativo | A categoria não aparece |
| Horário | Dia sem horários | "Sem horários neste dia" e atalho para o **próximo dia com vaga** |
| Horário | Nenhum horário nos 7 dias | "Sem horários nesta semana" e atalho para falar no WhatsApp |
| Horário | Barbearia fechada ou barbeiro de folga | Dia marcado como fechado |
| Meus agendamentos | Lista vazia | "Você ainda não tem agendamentos" e botão **Agendar** |
| Status | Código não encontrado | "Agendamento não encontrado" e botão para a Home |
| Agenda | Dia sem agendamentos | "Nenhum agendamento neste dia" |
| Agenda | Sem pendências | Nada: o aviso "N para confirmar" só aparece quando há algo a confirmar |
| Painel | **Primeiro uso** (sem serviços, barbeiros, horários ou WhatsApp) | Cartão com **checklist de primeiros passos** |
| Serviços e Equipe | Lista vazia | Botão para criar o primeiro item |
| Qualquer | **Carregando** | Esqueletos nas listas e splash com o logo na abertura |
| Qualquer | **Sem conexão** ou erro do servidor | Mensagem com botão "Tentar de novo" |
| Painel | Sessão expirada | Volta ao login |
| Painel | Sem permissão | "Você não tem acesso a esta página" |
| Qualquer | Tenant inválido | Página de erro simples |

### 8.7. Aviso ao entrar no site **[Decidido: existe / Assumido: detalhes]**
Modelo do `SiteAlert` do GlobMenu.
* **Configuração** no painel (Configuração > Aviso): ativo ou não, mensagem, tipo (informação ou alerta) e, opcionalmente, início e fim.
* **Exibição:** ao entrar na Home, um **banner no topo**. Fecha no X ou sozinho em **10 segundos**. **Não repete** a mesma mensagem na mesma sessão.
* **Só aparece depois que o servidor confirma** que o aviso está ativo, para não mostrar um aviso já desligado que ficou em cache.
* **[Em aberto]** Opção "exigir leitura", que mostra o aviso como modal em vez de banner, para recados importantes.
* Os avisos rápidos de sucesso e erro usam **toasts**, separados deste aviso.

### 8.8. Componentes base **[Assumido]**
Botão, cartão, selo, pílulas de abas, acordeão, modal (folha e janela), toast, banner de aviso, esqueleto, estado vazio, estado de erro, splash, campos (texto, seleção, interruptor), contador com + e −, menu lateral, menu em pílula, cabeçalho de página e barra de ação fixa. O heatmap entra depois.

### 8.9. Em aberto da interface
1. **Fonte [Decidido]:** Poppins (`@fontsource/poppins`).
2. **Storybook [Decidido: não].** A conferência visual é feita na página interna `/kit`, só em desenvolvimento.
3. **Testes de componentes [Decidido: fora do primeiro corte].** A lógica é testada com Vitest e as telas são conferidas no navegador.
4. **Novo agendamento pelo balcão [Decidido: depois].**
5. **Aviso com "exigir leitura"** (8.7) e **convite para instalar o app** (8.4) **[Decidido: depois].**
