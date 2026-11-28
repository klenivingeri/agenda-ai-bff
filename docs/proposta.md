# Proposta: primeiro corte do BarberHouse

> Plano de implementação do primeiro corte. As regras de negócio e o inventário de telas estão em `docs/explore.md` (seções 2 a 8); aqui entra o **como** e a **ordem**.

## 1. Escopo

**Entra**
* Catálogo (categorias e serviços, com questionário que altera duração e preço).
* Equipe, horários dos barbeiros e configurações da barbearia.
* Motor de disponibilidade: estilos Redondo e Compacto, intervalo entre atendimentos, modos Livre e Sequência, atendimento seguido para várias pessoas.
* Site do cliente: home com logo e aviso, etapas por categoria, horários, finalizar, status e meus agendamentos (8 páginas).
* Painel da equipe: agenda, serviços, equipe, configuração e perfil (6 páginas).
* Agendamento, confirmação de contato (`AWAITING_CONTACT`, `AUTO`, `MANUAL`) e agenda do painel.
* Login da equipe (e-mail e senha) e login Google do cliente.
* **Aviso ao entrar no site**, modais, abas, estados vazios, de carga e de erro.
* **Responsivo**: celular, tablet e computador.
* Multi-tenant e branding por barbearia, PWA instalável.

**Fica fora:** gamificação, análises, heatmap do barbeiro, atendimento "Ao mesmo tempo", Web Push, anti-flood completo e pagamento online.

## 2. Arquitetura

```
/src
  components/ui/   kit base (botão, cartão, modal, toast, banner, abas...)
  components/      peças por domínio (etapas, horários, agenda...)
  layouts/         ClienteLayout, PainelLayout
  pages/           uma pasta por rota (cliente/ e painel/)
  hooks/  services/  types/
/api        BFF: [...path].ts (rota fina) + _lib/{routes,services,repositories,models}
/shared     contracts.ts: tipos compartilhados front e BFF
/branding   <tenant>/ (ícones) servidos pela API conforme o host; `_default/` é a reserva
/scripts    aplicar schemas e índices, criar tenant, criar primeiro admin
/server     servidor local de desenvolvimento
```

* **Motor de disponibilidade puro:** funções pequenas, sem I/O, em `/api/_lib/services`. Entra a agenda, as durações e a configuração; sai a lista de inícios. O front só mostra o resultado, como pedem as diretrizes.
* **Tempo:** datas em ISO UTC. O "dia" e o expediente são calculados no fuso da barbearia com `Intl`, **sem biblioteca de datas**.
* **Concorrência:** a criação do agendamento **revalida o horário no servidor** dentro de uma **transação** (com trava de aviso por tenant): confere sobreposição e insere.
* **Autenticação:**
  * Equipe: e-mail e senha com `scrypt` do Node, cookie assinado com `SESSION_SECRET`, com tenant e papel dentro.
  * Cliente Google: o front obtém o token do Google e o BFF o verifica (`google-auth-library`) e abre a sessão.
  * Cliente sem login: o ID do navegador é um UUID aleatório que funciona como segredo, e só dá acesso aos próprios agendamentos.
* **Tenant:** o **host** da requisição (`barbearias.dominios`), um projeto e um build para todas as barbearias. Sessão manda no tenant; sem login vale o host, **só para dados públicos** (catálogo, horários livres e aparência). `x-tenant-id` só em `localhost` (dev).
* **Telefone** criptografado em repouso (AES-256-GCM, como no GlobMenu).
* **Desenvolvimento sem dependências extras:** o Node 22 instalado (v22.23) roda TypeScript direto e lê o `.env` com `--env-file`.
* **Site público em um só pedido:** como no GlobMenu, um endpoint entrega aparência, aviso, horários e catálogo ativos, para a Home abrir de uma vez. O navegador guarda uma cópia com **versão**, e só troca se o servidor tiver versão nova.

## 3. Interface

Detalhes e inventário completos na seção 8 do `docs/explore.md`.

* **Cores:** a escala neutra e os **cinco tons da marca** vêm da cor principal do tenant (modelo do GlobMenu), com tema claro e escuro por classe. Cores de sucesso e erro são fixas, independentes da marca.
* **Responsivo:** mobile-first. Celular em coluna única com barra fixa inferior; computador com duas colunas (escolha e resumo fixo). Painel com menu em pílula no celular e barra lateral no computador.
* **Kit base:** botão, cartão, selo, abas em pílula, acordeão, modal (folha no celular e janela no computador), toast, banner de aviso, esqueleto, estados vazio e de erro, splash, campos, contador + e −.
* **Telas:** 14 páginas, 5 grupos de abas, cerca de 15 modais e a tabela de estados vazios e de erro da seção 8.6.
* **Conferência:** cada tela é aberta no navegador com **375, 768 e 1280 px** antes de a etapa fechar.

## 4. Etapas

Cada etapa segue o processo do `AGENTS.md` (passos pequenos, testar, revisar) e só termina com lint, testes e build verdes, mais a conferência nas três larguras quando há tela. P, M e G são tamanhos relativos.

| # | Etapa | Entrega | Tam. |
|---|---|---|---|
| 0 ✅ | **Fundação e kit de interface** | Projeto Vite + React + TypeScript estrito + Tailwind, ESLint com os limites do `AGENTS.md` como erro, Vitest, tokens de cor e tema, **kit base**, `ClienteLayout` e `PainelLayout` responsivos, rotas vazias com a página 404, plugin de branding, manifest e service worker base | G |
| 1 ✅ | Dados e tenant | Esquema SQL e índices, pool de conexões reaproveitado, repositórios, resolução de tenant, aplicação única da API, endpoint do site público, scripts de criar tenant e admin | M |
| 2 ✅ | Login da equipe | `/painel/entrar`, sessão, papéis, rotas protegidas, sessão expirada e "sem permissão" | M |
| 3 ✅ | **Serviços** | `/painel/servicos` com abas Categorias e Serviços, modais de categoria e de serviço (com perguntas e opções), estados vazios | M |
| 4 ✅ | **Equipe e configuração** | `/painel/equipe` (barbeiros, horários semanais, folgas, permissões) e `/painel/configuracao` com abas Aparência, **Aviso**, Agenda e Confirmação e contato; checklist de primeiros passos | G |
| 5 ✅ | **Motor de disponibilidade** | Funções puras com testes de tabela e endpoint de horários livres | G |
| 6 ✅ | **Site do cliente: Home e horário** | Home (logo, nome, subtítulo, **aviso ao entrar**, etapas por categoria, perguntas do serviço, total ao vivo, "+ pessoas"), `/horario` (barbeiro, 7 abas, horários, vazios), rascunho e ID do navegador pelo `StorageService` | G |
| 7 ✅ | **Agendamento, status e Agenda** | `/finalizar`, criação com transação, máquina de status, `/agendamento/:codigo`, `/meus-agendamentos`, link `wa.me`, Agenda do painel (Dia, Semana e Lista) com modal de detalhe, "Confirmar contato" e "Aceitar" com permissão, indicador de pendências, prazo opcional de liberação | G |
| 8 ✅ | Login Google do cliente | `/entrar`, `/perfil`, ID do navegador virando e-mail, selo de contato confirmado, convite pós-agendamento | M |
| 9 🟡 | PWA por tenant e publicação | Ícones e título por barbearia, convite para instalar, revisão de acessibilidade e responsividade, publicação do BarberHouse (`barberhouse.eniv.com.br`) | M |

A etapa 5 é a de maior risco e só depende da 1, então fica **antes** da tela do cliente. Os testes cobrem os exemplos do documento: 9:00 + 50 min + intervalo de 15 dá 10:05 no Compacto e 10:15 no Redondo, o encaixe 16:10, 15:20 e 14:30, e a janela de 3 horas do Sequência.

As etapas 2, 3 e 4 entregam o painel que o cliente vai precisar para existir catálogo, equipe e horários antes de a Home ter o que mostrar.

## 5. Riscos e como tratar

* **Sequência combinado com Compacto** ainda é ponto em aberto. Proposta: o Compacto gera os inícios candidatos, colados nos vizinhos, e o Sequência os filtra pela janela contada a partir do término do último atendimento do barbeiro.
* **Prazo de liberação sem contato:** não há job agendado. Proposta: aplicar o prazo **na leitura** (ao listar a agenda e os horários, o agendamento vencido já sai). Uma tarefa agendada (cron na VM) pode entrar depois.
* **Privacidade entre tenants:** o `x-tenant-id` é público. Dados pessoais exigem sessão ou o ID secreto do navegador, e toda consulta filtra por `tenant`.
* **Limite de 20 linhas por função e 500 por arquivo:** o motor e os componentes são quebrados em funções e arquivos pequenos desde o início. O `OrderBuilder` do GlobMenu tem mais de 500 linhas, então a Home é portada em partes.
* **Agenda lotada de mentira:** o anti-flood foi adiado. No primeiro corte o `AWAITING_CONTACT` já conta como agendamento ativo, e a barbearia pode ligar o prazo de liberação.
* **Telas sem teste automático de interface:** sem `@testing-library`, a lógica é testada com Vitest e as telas, conferidas no navegador nas três larguras.

## 6. Dependências e variáveis

* **Aprovadas:** `pg`, `react-router-dom`, `clsx`, `lucide-react` e `google-auth-library`. `web-push` fica para quando o push entrar.
* **Da stack:** React, Vite, Tailwind, TypeScript `~6.0`, `typescript-eslint`, ESLint e Vitest.
* **Aprovada:** `@fontsource/poppins` (fonte do GlobMenu). **Não aprovados:** Storybook e `@testing-library/react` com `jsdom`.
* **Ferramentas instaladas na etapa 0:** `eslint-plugin-react-hooks` (regras dos hooks), além de ESLint, `typescript-eslint`, Vitest e os tipos de React e Node.
* **Variáveis que faltam no `.env`:** `DATA_ENCRYPTION_KEY` (criptografia do telefone) e `GOOGLE_CLIENT_ID`. Você precisa criar o cliente OAuth no Google Cloud. No front entram `VITE_TENANT_ID`, `VITE_GOOGLE_CLIENT_ID` e `BRANDING_TENANT`. O banco entra por `DATABASE_URL`, e a sessão por `SESSION_SECRET`.

## 7. Decisões

1. **Aplicação única [Decidido]:** uma só aplicação despacha todas as rotas da API (`api/_lib/aplicacao.ts`), como no GlobMenu. O `GUIDELINES.md` foi ajustado.
2. **Verificador do Google [Decidido]:** `google-auth-library`.
3. **Desenvolvimento com o Node 22 nativo [Decidido],** sem `tsx`, `dotenv` e `concurrently`.
4. **Regra do Sequência com o Compacto [Decidido]:** a da seção 5.
5. **Fonte [Decidido]:** Poppins (`@fontsource/poppins`).
6. **Storybook [Decidido: não].** Testes de componentes ficam fora do primeiro corte.
7. **Depois [Decidido]:** novo agendamento pelo balcão, aviso com "exigir leitura" e convite para instalar o app.
9. **Tenant [Decidido; atualizado]:** o identificador é um slug (ex.: `barber-house`), também o nome da pasta em `branding/`. Quem escolhe a barbearia é o host: `npm run tenant:criar -- --nome "Barber House" --tenant barber-house --dominio barberhouse.eniv.com.br` e, para outros endereços, `npm run tenant:dominio`. `VITE_TENANT_ID` só serve ao `npm run dev`.
8. **Etapas 0, 1, 2 e 3 [Concluídas no código]:** ver a seção 8.

## 8. Estado da construção

### Etapa 0: fundação e kit de interface (concluída)

**O que existe**
* Projeto Vite + React + TypeScript estrito + Tailwind 4, com `tsconfig` separado para o app e para os arquivos de build.
* ESLint com os limites do `AGENTS.md` como **erro** (arquivo até 500 linhas, função até 20, profundidade até 2, sem `any`). Os arquivos de configuração e os testes ficam isentos só do limite por função, porque descrevem a configuração ou agrupam casos num bloco só.
* Vitest com 21 testes: conversão de cores, paleta e contraste da marca, tema, armazenamento local e regra de rolagem do menu em pílula.
* **Tokens de cor** (escala neutra, cinco tons da marca e sucesso e erro), tema claro e escuro, e a cor da marca recalculada em tempo de execução a partir da cor do tenant.
* **Kit base** em `src/components/ui/`: botão, cartão, selo, abas em pílula, acordeão, modal (folha e janela), toast, banner de aviso, esqueleto, estado vazio, estado de erro, splash, campos, interruptor, contador, cabeçalho de página, barra de ação e link de ícone.
* **Layouts responsivos:** `ClienteLayout` e `PainelLayout` (barra lateral no computador, menu em pílula no celular).
* **14 rotas** do inventário da seção 8 do `explore.md`, todas com a página marcada "Em construção", mais a página 404. O kit pode ser visto em `/kit`, só em desenvolvimento.
* Plugin de **branding por tenant** (`branding/barberhouse/`), manifest e service worker (rede primeiro, sem guardar a API).
* `StorageService` com a implementação do navegador (que não quebra em janela anônima) e um fake para testes.

**Conferido**
* `tsc -b`, `eslint .`, `vitest run` (21 de 21) e `vite build` passam.
* O build troca o título e o manifest pelos do tenant em `dist/`.
* No navegador, com quadros de 375 e 768 px: o painel mostra o cabeçalho e o menu em pílula, e o site do cliente mostra o cabeçalho com os três ícones. A barra lateral aparece a partir de 1024 px.

**Para saber**
* **Windows:** abra o terminal com a letra do disco **maiúscula** (`C:\Projetos\...`). Com `c:\` em minúscula o Vitest falha com "failed to find the current suite". Isso acontece no Git Bash daqui e pode acontecer no terminal do VS Code.
* O ícone em `branding/barberhouse/icon.svg` é **provisório**. Os ícones PNG (192 e 512) e o `apple-touch-icon` entram na etapa 9.
* Nada foi commitado. O seu `.env` não foi tocado.


### Etapa 1: dados e tenant (concluída)

**O que existe**
* `shared/contracts.ts`: DTOs e constantes compartilhados. `shared/permissoes.ts`: tabela de páginas por papel.
* `api/_lib/`: `ambiente`, `http/` (roteador, erros, cookies, corpo JSON), `db/` (pool, esquema SQL), `models/`, `repositories/` (interfaces, PostgreSQL e fakes em memória), `services/` e `routes/`.
* Endpoints: `GET /api/saude` e `GET /api/site` (aparência, aviso, configuração pública, catálogo ativo e barbeiros, com `versao` em hash).
* Coleções com esquema e índices: `barbearias`, `configuracoes`, `categorias`, `servicos`, `equipe`. **`clientes` e `agendamentos` ficam para as etapas 7 e 8.**
* Tenant público: cabeçalho `x-tenant-id` validado contra `barbearias` ativas.
* `server/dev.ts` (mesmo `fetch` atrás de `node:http`) e scripts: `npm run api:dev`, `db:aplicar`, `tenant:criar -- --nome "X"`, `admin:criar -- --tenant ID --nome N --email E` (senha na variável `ADMIN_SENHA`).
* `tsconfig.api.json` cobre `api`, `server`, `scripts` e `shared`. Dependência aprovada e instalada: `pg`.

**Pendente (precisa do usuário)**
* Rodar `npm run db:aplicar`, depois `tenant:criar`, colocar o tenant em `VITE_TENANT_ID` no `.env` (só no desenvolvimento) e rodar `admin:criar`.
* `DATA_ENCRYPTION_KEY` só é usada na etapa 7/8 (telefone do cliente).

### Etapa 2: login da equipe (concluída no código)

**O que existe**
* BFF: `POST /api/auth/login`, `GET /api/auth/sessao`, `POST /api/auth/logout`, `POST /api/auth/senha`. Senha com `scrypt`; cookie `bh_sessao` assinado (HMAC-SHA256), HttpOnly, SameSite=Lax, Secure em HTTPS, 12 h. O cookie guarda só membro, tenant e validade; o **papel e o "ativo" são relidos do banco a cada requisição**. POST exige `application/json` (reforço contra CSRF). Login dá a mesma resposta para e-mail inexistente e senha errada.
* `services/autenticacao.ts` tem `exigirAcessoAPagina(membro, pagina)`: **toda rota protegida das próximas etapas deve chamar `membroDaSessao` e depois isto.**
* Front: `src/sessao/` (provider, guardas `ExigirSessao` e `ExigirAcesso`, `SemPermissao`, revalidação ao voltar para a aba), `src/services/apiClient.ts` e `autenticacaoService.ts`, login (`EntrarPainel`), Perfil com troca de senha, menu filtrado por papel (`useItensDoPainel`), nome e botão de sair no cabeçalho. Só o admin abre Serviços, Equipe e Configuração.

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (78 testes) e `vite build` passam. No navegador, com servidor temporário em memória: login com erro, login do barbeiro (volta à página pedida e vê "sem acesso", menu com 2 itens), perfil, logout e admin com menu completo.

**Para saber**
* Sem limite de tentativas de login (o anti-flood completo está adiado).
* Em testes de navegador, o preenchimento automático do Chrome pode logar sozinho com credencial salva.
* Nada foi commitado.

### Etapa 3: serviços (concluída no código)

**O que existe**
* BFF (só admin, via `autorizarPagina(contexto, 'servicos')` em `routes/autorizacao.ts`, que deve ser o primeiro passo de toda rota do painel; o tenant vem do membro logado): `GET /api/painel/catalogo` (tudo, inclusive inativos), `POST /painel/categorias`, `PUT /painel/categorias/:id`, `POST /painel/servicos`, `PUT /painel/servicos/:id`. O roteador ganhou segmentos `:parametro`.
* Regras (`services/catalogoAdmin.ts` e `validacaoCatalogo.ts`): nada é apagado, só desativado; nome de categoria único e nome de serviço único dentro da categoria (sem olhar a caixa, 409); subcategoria do serviço tem de existir na categoria, e não dá para remover subcategoria que ainda tem serviço (409); preço com até 2 casas; pergunta com 2 a 10 opções; a menor duração possível (base mais o menor ajuste de cada pergunta) tem de ser de ao menos 1 min; perguntas novas ganham id e as existentes mantêm o seu. `ordem` é atribuída ao criar (próxima da fila). Limites em `LIMITES_CATALOGO` (`shared/contracts.ts`).
* Front: `src/pages/painel/Servicos.tsx` e `servicos/` (abas Categorias e Serviços, listas com estados vazios, modais de categoria e de serviço com editor de perguntas e opções), `services/catalogoService.ts`, `useComSessaoVencida` (401 no meio do uso leva ao login). Categoria inativa e serviço inativo somem do site público.

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (106 testes) e `vite build` passam (rodados pelo PowerShell). No navegador (API em memória): estado vazio, validação, criar categoria e serviço com pergunta, nas larguras 375, 768 e 1280.

**Para saber**
* **Reordenar** categorias e serviços (arrastar ou setas) ficou de fora: a `ordem` existe e é respeitada, mas a tela ainda não a edita.
* Rode `npm run db:aplicar` antes de usar: o esquema exige `ordem` e `duracao_base_min` inteiros (o BFF só grava inteiros).
* Windows (reforça a nota da etapa 0): nesta máquina, `vitest` e `vite build` rodados pelo Git Bash (`cd /c/...`) falharam (Vitest com "reading 'config'"; o build empacotou o React duas vezes e a tela ficou em branco). Pelo PowerShell, no terminal já aberto na pasta do projeto, funcionaram. Se aparecer um desses sintomas, confira de qual terminal o comando saiu.
* Nada foi commitado.

**Próxima:** etapa 4 (Equipe e configuração): `/painel/equipe` e `/painel/configuracao`, reaproveitando `autorizarPagina` e `useComSessaoVencida`.

### Etapa 4: equipe e configuração (concluída no código)

**O que existe (configuração)**
* BFF (só admin, `autorizarPagina(contexto, 'configuracao')`): `GET` e `PUT /api/painel/configuracao`. O `PUT` troca todos os campos editáveis de uma vez (aparência, aviso, agenda, confirmação e contato) e **preserva** `_id`, `tenant` e `fusoHorario` (ainda sem tela). Validação em `services/validacaoConfiguracao.ts`, com os leitores de campo agora compartilhados em `services/leituraDeCampos.ts` (extraídos de `validacaoCatalogo.ts`). Limites em `LIMITES_CONFIGURACAO`.
* Regras: aviso ligado exige mensagem; com início e fim, o fim vem depois; WhatsApp só com dígitos (10 a 15) ou vazio (a tela limpa a máscara); janela da Sequência de 1 a 12 h; limite de agendamentos ativos de 1 a 20.
* Front: `Configuracao.tsx` com as abas Aparência, Aviso, Agenda e Confirmação e contato num **só formulário** (`configuracao/`), um botão Salvar. Grade só aparece no Redondo; janela só na Sequência. Hook genérico `useRecursoDoPainel` (carregar, erro, tentar de novo) agora serve Serviços e Configuração; `useCatalogoAdmin` foi removido.

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (122 testes) e `vite build` passam. **Falta** a conferência no navegador (375, 768 e 1280 px).

**O que existe (equipe)**
* BFF (só admin, `autorizarPagina(contexto, 'equipe')`): `GET /painel/equipe` (todos, inclusive inativos), `POST /painel/equipe` (convite com e-mail e senha inicial), `PUT /painel/equipe/:id` e `POST /painel/equipe/:id/senha`. Regras: e-mail único por tenant e normalizado (409); **o admin não muda o próprio papel nem se desativa** (409 `AUTO_ALTERACAO`, evita ficar sem ninguém que configure); no máximo um horário por dia da semana, expediente com fim depois do início, almoço dentro do expediente, folgas em datas reais e sem repetir; horários e folgas saem ordenados. Ninguém é apagado, só desativado (desativado não entra). A resposta nunca traz o hash da senha.
* Front: `Equipe.tsx` com lista (papel, inativo, dias por semana), modal de membro (acesso, papel, "atende", ativo, permissões, horário semanal por dia com almoço, folgas) e modal de nova senha.

**Checklist de primeiros passos:** cartão na Agenda, só para o admin, com serviço no site, barbeiro que atende, horário semanal e WhatsApp; some quando tudo está pronto (`primeirosPassos/`).

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (146 testes) e `vite build` passam. No navegador (API em memória): Configuração (salvar com WhatsApp mascarado), convite de barbeiro, lista da equipe, modal com horário semanal e checklist, em 375, 768 e 1280 px.

**Para saber**
* As datas do aviso são digitadas no fuso do navegador de quem edita (o fuso da barbearia ainda não tem tela).
* Redefinir a senha não encerra a sessão já aberta de quem a trocou (a sessão dura até 12 h).
* Nada foi commitado.

**Próxima:** etapa 5 (motor de disponibilidade).

### Etapa 5: motor de disponibilidade (concluída no código)

**O que existe**
* **Motor puro** em `api/_lib/services/disponibilidade/` (minutos desde a meia-noite local, sem I/O): `bloqueios.ts`, `candidatos.ts`, `janelaSequencia.ts`, `motor.ts` (`calcularInicios` por barbeiro e `calcularHorariosDoDia` que junta os barbeiros), `agendaDoDia.ts` (expediente, almoço, folga e ocupações do barbeiro no dia) e `tempoLocal.ts` (fuso só com `Intl`, inclusive virada de horário de verão).
* **Ideia central:** tudo vira uma lista de **bloqueios** em que o serviço não pode tocar: fora do expediente, almoço e cada atendimento **alargado pelo intervalo dos dois lados**. O intervalo deixa de ser caso especial: vale para o Redondo, o Compacto e o vão mínimo. O Redondo gera a grade a partir da abertura; o Compacto gera "logo depois de cada bloqueio" e "terminando colado no próximo"; o Sequência só filtra por uma região (janela inicial mais uma janela a partir do término de cada atendimento).
* `GET /api/horarios?duracao=<min>&barbeiro=<id>` (público, tenant do cabeçalho): 7 dias a partir de hoje no fuso da barbearia, cada início com `inicio` ISO UTC, `hora` "HH:mm" e `barbeiroIds`. Horário que já passou hoje não aparece. Com a escolha de barbeiro desligada, `barbeiro` dá 400 e `barbeiroIds` vem vazio. Duração de 1 a 720 min (`LIMITES_HORARIOS`).
* `RepositorioAgenda.listarOcupacoes` (PostgreSQL e fake) lê a tabela `agendamentos` (status que ocupam: `STATUS_QUE_OCUPAM_AGENDA`). `AgendamentoDoc` tem só `status` e `blocos`; a etapa 7 completa o documento, o esquema e os índices.

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (208 testes) e `vite build` passam. Os testes de tabela cobrem os exemplos do documento: 9:00 + 50 + 15 dá 10:15 (Redondo) e 10:05 (Compacto), 10:00 com intervalo 0, o encaixe 16:10, 15:20, 14:30 e 13:40, e a janela de 3 h do Sequência.

**Para saber**
* **Exemplo do Sequência no `explore.md` (2.3.5):** o terceiro caso lista 10:00, 12:00 e 13:00. Pela regra decidida (janela de 3 h a partir do término do último atendimento, às 12:00) o motor também oferece 14:00. Tomei a lista do documento como descuido de contagem; o teste usa a regra.
* **Agendamento sem barbeiro** (`barbeiroId` nulo) ainda **não ocupa** a agenda de ninguém: a regra de quem ocupa (2.4, em aberto) fica para a etapa 7. Hoje não existe nenhum.
* O **prazo de liberação** sem contato também fica para a etapa 7 (precisa de `criadoEm` na ocupação).
* Só o atendimento seguido: o motor recebe a duração total. O "Ao mesmo tempo" continua fora do primeiro corte.
* A conta em minutos desde a meia-noite local supõe dia de 24 h; num dia com virada de horário de verão a diferença seria de uma hora nas ocupações. O fuso padrão (São Paulo) não tem horário de verão.
* Nada foi commitado.

**Próxima:** etapa 6 (site do cliente: Home e horário).

### Etapa 6: site do cliente, Home e horário (concluída no código)

**O que existe**
* **Pedido em lógica pura** (`src/lib/pedido/`): `calculo.ts` (duração e preço por serviço com as respostas, total do pedido, "a partir de", limite de 12 h), `edicao.ts` (incluir e remover serviço, `+ pessoas` com teto de 5, barbeiro e horário; mexer em serviços, pessoas ou barbeiro **apaga o horário já tocado**), `rascunho.ts` (lê e grava pelo `StorageService`, descarta conteúdo fora do formato e **reconcilia com o catálogo de agora**: serviço que saiu do ar ou cuja pergunta mudou é tirado) e `apresentacao.ts` (textos de valor, respostas e agrupamento por subcategoria). Mais `lib/dias.ts`, `lib/horarios.ts` (dia fechado pela escala semanal, próximo dia com vaga), `lib/whatsapp.ts` (`wa.me`) e `lib/aviso.ts` (aviso em vigor e "já visto").
* **Site público para todas as páginas:** `SiteProvider` (`src/site/`) busca `GET /api/site` uma vez, abre na hora com a **cópia guardada no navegador** (chave versionada, só regrava quando a `versao` muda) e troca pela do servidor. Aplica a cor da marca, mostra o splash sem cópia e o erro com "Tentar de novo" quando falha sem cópia. O aviso só monta quando o servidor confirmou (`confirmado`).
* **Home:** apresentação (logo, nome, subtítulo, "Agendar ↓"), **aviso** em banner (fecha no X ou em 10 s, uma vez por mensagem e sessão, via `sessaoStorage`), pílulas por categoria com selo de quantidade, serviços agrupados por subcategoria, **modal de perguntas** (total só aparece com todas as respostas), `+ pessoas` com abas por pessoa, resumo fixo à direita no computador e barra inferior com total ao vivo no celular e no tablet. Catálogo vazio mostra "Serviços indisponíveis no momento".
* **Horário** (`/horario`): sem serviço escolhido volta à Home; barbeiro ("Qualquer barbeiro" ou um nome, só se a barbearia deixa), 7 abas de dias, grade de horários, esqueleto, erro com nova tentativa, "Fechado neste dia" ou "Sem horários neste dia" com atalho para o próximo dia com vaga, "Sem horários nesta semana" com WhatsApp. Tocar num horário o **guarda no rascunho** e segue para `/finalizar`.
* **Infra de interface:** `useRecurso` (hook genérico de carga; `useRecursoDoPainel` agora só acrescenta o tratamento de sessão vencida), `sessaoStorage` (mesma interface, `sessionStorage`) e `classesDoBotao` no `Button` para link com cara de botão.

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (265 testes) e `vite build` passam. No navegador (API em memória com serviços, barbeiros e aviso): aviso, serviço com pergunta, `+ pessoas` com serviço para a segunda pessoa, total ao vivo, escolha de barbeiro, dia fechado com atalho, escolha de horário gravada no rascunho e a Home e o Horário em 375, 768 e 1280 px.

**Para saber**
* `/finalizar` ainda é a página "Em construção": a etapa 7 consome o rascunho. O horário guarda `barbeiroId` nulo quando o cliente deixou em "Qualquer barbeiro"; **quem resolve o barbeiro é o servidor na criação**.
* O **horário de funcionamento** da Home (explore.md, 8.3) ficou de fora: o site público não traz um horário geral, só a escala de cada barbeiro. Folga em data específica também não chega ao site público, então esse dia aparece como "Sem horários", não "Fechado".
* O teto de 5 pessoas por agendamento (`MAXIMO_DE_PESSOAS`) é provisório: o limite de verdade continua em aberto (2.2.1).
* O selo do número de serviços na pílula conta a pessoa que está selecionada. Trocar de barbeiro volta a aba para "Hoje".
* Sem teste automático de interface (decisão da seção 7): a lógica tem testes e as telas foram conferidas no navegador.
* Windows: rode os comandos pelo PowerShell com a letra do disco maiúscula (nota das etapas 0 e 3). Nada foi commitado.

**Próxima:** etapa 7 (agendamento, status e Agenda).
### Etapa 7, parte 1: criação do agendamento no BFF (concluída no código)

**O que existe**
* `POST /api/agendamentos` (público: tenant do cabeçalho `x-tenant-id` e ID do navegador no cabeçalho `x-cliente-id`, UUID) e `GET /api/agendamentos/:codigo` (só devolve para quem tem o mesmo `x-cliente-id`; código inexistente e código de outro cliente dão o **mesmo 404**).
* O pedido diz só *o quê* e *quando* (serviços, respostas, pessoas, início, barbeiro). **Duração e preço são recalculados no servidor** (`services/agendamento/calculoReserva.ts`), com o catálogo ativo; toda pergunta exige resposta válida.
* **Horário revalidado no servidor** com o mesmo motor da listagem (`calcularDia`), usando as ocupações **de agora**. O repositório (`criarSeLivre`) roda numa **transação** com uma trava de aviso (advisory lock) por tenant: sem ela dois pedidos simultâneos poderiam levar o mesmo horário. Código curto de 6 caracteres sem `I L O 0 1`, único por `(tenant, codigo)`; se repetir, sorteia outro (até 5 vezes).
* Atendimento seguido: um bloco por pessoa, colados, com o mesmo barbeiro. Status inicial: `MANUAL` → `PENDING_APPROVAL`; `AUTO` → `CONFIRMED` se o ID do navegador já tem contato confirmado, senão `AWAITING_CONTACT`.
* Cliente sem login em `clientes` (nome, telefone **cifrado com AES-256-GCM** via `DATA_ENCRYPTION_KEY`, contato confirmado ligado ao ID do navegador). Sem a chave, agendar falha com 500 claro, nunca grava em claro.
* Limite de agendamentos ativos por cliente (`limiteAgendamentosAtivos` da configuração; `AWAITING_CONTACT` conta). Início no passado ou além dos 7 dias é recusado com 409.
* Tabelas novas no esquema, com índices: `agendamentos` e `clientes`. **Rode `npm run db:aplicar` antes de usar.**

**Decisão assumida (explore.md, 2.4 e 5.1):** o servidor **sempre escolhe o barbeiro na criação**, entre os livres naquele horário (o de menos atendimentos no dia; empate, o primeiro). Isso vale também quando a barbearia **não** deixa o cliente escolher: o agendamento nasce com `barbeiroId` e ocupa a agenda dele, em vez de ficar "sem dono". Assim não há horário superlotado e a regra de "quem ocupa" fica resolvida. O "puxar" vira reatribuir, se um dia for preciso.

**Conferido:** `tsc -b`, `eslint .` e `vitest run` (309 testes) passam. Os testes cobrem recálculo de preço, blocos colados, status inicial, disputa pelo mesmo horário (barbeiros diferentes e depois 409), limite por cliente, código repetido, telefone cifrado e a falta da chave. A concorrência real é coberta pelos testes de integração contra o PostgreSQL (o fake em memória não simula concorrência).

**Falta da etapa 7:** `/finalizar` (resumo, "+ pessoas", nome e telefone), `/agendamento/:codigo` (status, WhatsApp, cancelar), `/meus-agendamentos`, cancelamento pelo cliente, máquina de status do painel ("Confirmar contato", "Aceitar", "Recusar", concluir, falta), Agenda Dia, Semana e Lista, indicador de pendências e o prazo de liberação sem contato (aplicado na leitura).

### Etapa 7, parte 2: telas do cliente (concluída no código; falta a conferência no navegador)

**O que existe**
* BFF: `GET /api/agendamentos` (os do navegador) e `POST /api/agendamentos/:codigo/cancelar` (só enquanto ocupa a agenda; a troca de status é condicional ao status atual, `atualizarStatus` no repositório).
* Front: `/finalizar` (horário escolhido com "Alterar", resumo por pessoa, nome e WhatsApp já preenchidos com o último digitado; cria, limpa o rascunho e abre o status), `/agendamento/:codigo` (selo do status, aviso "Primeira vez por aqui..." com botão do WhatsApp e mensagem pronta, cancelamento com confirmação; 404 vira "Agendamento não encontrado") e `/meus-agendamentos` (abas Próximos e Histórico, estados vazios).
* Apoio: ID do navegador (`lib/clienteDoNavegador.ts`, pelo `StorageService`) enviado em `x-cliente-id`; `lib/telefone.ts` (10 ou 11 dígitos ganham o 55); `lib/pedido/paraPedido.ts`; `services/agendamentoService.ts`.

**Conferido:** `tsc -b`, `eslint .`, `vitest run` e `vite build` passam. No navegador (API em memória): finalizar, status com aviso do WhatsApp, cancelar com confirmação e "não encontrado".

### Etapa 7, parte 3: Agenda do painel (concluída no código)

**O que existe**
* BFF (página `agenda`, todos os papéis): `GET /api/painel/agenda?data=AAAA-MM-DD&dias=N` (até 62 dias; os dias contam no fuso da barbearia; devolve `hoje`, `fusoHorario`, os agendamentos com cliente e **telefone decifrado**, e `pendentes`) e `POST /api/painel/agendamentos/:codigo/acao` com `CONFIRMAR_CONTATO`, `ACEITAR`, `RECUSAR`, `CONCLUIR`, `FALTOU` ou `CANCELAR`.
* **Máquina de status** em `services/agendamento/maquinaDeStatus.ts` (pura, com teste de tabela). Cada agendamento sai do BFF com `acoes`: as que o status permite **e** o papel permite. Admin e gerente operam qualquer um; o **barbeiro só os dele**, e **confirmar contato** (também via "Aceitar" num cliente sem contato) exige admin, gerente ou a permissão `confirmaContato`. Confirmar o contato grava quem e quando no cliente e confirma os outros agendamentos dele que esperavam só isso. A troca é condicional ao status lido (409 se mudou).
* **Prazo de liberação sem contato:** aplicado **na leitura** (`prazoDeLiberacao.ts`), ao listar horários, criar agendamento e abrir a Agenda: `AWAITING_CONTACT` mais antigo que o prazo vira `CANCELLED`. Prazo 0 = nunca.
* Front: `/painel` com Dia (colunas por barbeiro no computador), Semana (sete dias lado a lado no computador) e Lista, navegação anterior/próximo, filtro de barbeiro, destaque das pendências e o contador ("N pendente(s)" ou "Tudo em dia"), detalhe em modal com contato, WhatsApp do cliente e botões de ação (as destrutivas pedem um segundo toque).

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (355 testes) e `vite build` passam. No navegador (API em memória): Lista em 375 e 1280 px, Semana e Dia em 1280 px, detalhe e "Confirmar contato" (selo e contador mudam). **Não** conferidos: Semana e Dia em 375 e 768 px, e a concorrência no banco real (coberta pelos testes de integração).

**Para saber**
* O barbeiro enxerga **todos** os agendamentos na agenda (decidido); só as ações são limitadas aos dele.
* O indicador de pendências é por consulta ao abrir a Agenda ou trocar de período; não atualiza sozinho (decisão do explore.md, 6.4).
* **Contador de pendências:** pendência é agendamento ativo cujo cliente (ID salvo no navegador) ainda não tem contato confirmado. Só admin e gerente veem o contador; o barbeiro só com a permissão `recebeAvisos` (sem ela o BFF devolve `pendentes: null` e a tela esconde). Com a notificação em "todos", também contam os que esperam aprovação ou contato por status.
* Windows: rode os comandos pelo PowerShell com a letra do disco maiúscula.

**Próxima:** etapa 8 (login Google do cliente).

### Etapa 8: login Google do cliente (concluída no código; falta a conferência com o Google real)

**O que existe**
* BFF: `POST /api/cliente/entrar` (recebe `{ credencial }`, o ID token do Google; valida assinatura, validade, `aud` e e-mail verificado com `google-auth-library`), `GET /api/cliente/perfil` e `POST /api/cliente/sair`. Sem `GOOGLE_CLIENT_ID` o entrar responde **503** e o resto da API segue normal.
* **O ID do navegador vira o e-mail:** o cookie `bh_cliente` (HttpOnly, assinado com o `SESSION_SECRET`, 30 dias, preso ao tenant) guarda o e-mail, e `identificarCliente` o usa como `clienteId` em todas as rotas do cliente; sem cookie válido, vale o `x-cliente-id` de antes. Um e-mail nunca colide com um UUID. No login, `vincularNavegadorAConta` move o cadastro, a confirmação de contato e os agendamentos do navegador para a conta; se a conta já tinha cadastro, ele manda e só a confirmação vinda do navegador é aproveitada.
* Front: `/entrar` (botão oficial do Google, carregado só nessa tela por `services/googleIdentity.ts`), `/perfil` (nome, WhatsApp, **selo "Contato verificado"**, conta Google, sair ou convite para entrar) e o **convite pós-agendamento** em `/agendamento/:codigo`, que some se não há login configurado ou já há conta.

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (371 testes) e `vite build` passam. Os testes cobrem a migração do navegador para a conta, a união com conta existente, credencial inválida (401, sem cookie), 503 sem Google e o token (vencido, outro tenant, outro segredo, token da equipe). **Não** foi testado com um token real do Google nem no navegador.

**Para você fazer:** criar o cliente OAuth (tipo Web) no Google Cloud, liberar como origem JavaScript o domínio de cada barbearia (e `http://localhost:5173`) e preencher `GOOGLE_CLIENT_ID` (servidor) e `VITE_GOOGLE_CLIENT_ID` (front) com o mesmo valor.

**Para saber**
* Sair da conta devolve o navegador ao próprio ID: os agendamentos já migrados continuam na conta (não voltam).
* O telefone continua obrigatório e a confirmação de contato continua manual, também para quem entra com o Google (explore.md, 2.6).

**Próxima:** etapa 9 (PWA por tenant e publicação).

### Etapa 9: PWA por tenant e publicação (parte 1 concluída no código; faltam a revisão no navegador e a publicação)

**O que existe**
* **Ícones PNG** do tenant em `branding/barberhouse/` (`icon-192`, `icon-512`, `icon-maskable-512` e `apple-touch-icon`), gerados por `node scripts/gerarIcones.ts [pasta]` a partir do desenho do `icon.svg`, sem dependência nova. O plugin de branding já copia tudo da pasta do tenant para `dist/assets/`, então cada barbearia instala com o seu ícone. O manifest lista os PNGs (inclusive o `maskable`) e o `index.html` aponta o `apple-touch-icon`. O desenho continua **provisório**: com o ícone definitivo, é só colocar os PNGs na pasta do tenant.
* **Convite para instalar** (`components/ConviteDeInstalacao.tsx`), na tela do agendamento e em `/perfil`. Guarda o `beforeinstallprompt` desde o início do app (`services/instalacaoPwa.ts`), mostra o botão **Instalar app** quando o navegador permite, ensina o caminho pelo Compartilhar no iOS, e some se o app já está instalado ou se o cliente dispensou (a dispensa fica no `StorageService`). A regra de decisão é pura e tem teste (`lib/instalacao.ts`).

**Conferido:** `tsc -b`, `eslint .`, `vitest run` (379 testes) e `vite build` passam; o `dist/assets/` sai com os quatro PNGs. **Não** foi testado o diálogo de instalação num navegador real nem o ícone na tela inicial.

**Falta**
* Revisão de acessibilidade e responsividade nas três larguras (375, 768 e 1280 px), no navegador.
* Publicação (`barberhouse.eniv.com.br`): servidor na VM com as variáveis `DATABASE_URL`, `SESSION_SECRET`, `DATA_ENCRYPTION_KEY` e `GOOGLE_CLIENT_ID` em `/etc/agenda-ai.env`; aplicar o esquema (`npm run db:aplicar`) e criar o tenant e o admin (`tenant:criar`, `admin:criar`). Passo a passo em `docs/vm.md`.

### Mudança posterior: login da equipe só com o Google (2026-11-28)

* Sem lançamento e sem legado, o login por e-mail e senha foi **removido**: `POST /api/auth/login`, `POST /api/auth/senha`, `POST /painel/equipe/:id/senha`, `services/senha.ts` (scrypt), o formulário de senha e a troca de senha no Perfil.
* Entrou `POST /api/auth/google` (`{ credencial }`): verifica o ID token (o `GOOGLE_CLIENT_ID` da barbearia ou do ambiente), exige que o e-mail esteja na equipe do tenant do host e ativo, grava o `sub` no primeiro login e passa a conferi-lo. Recusa com 403 `ACESSO_NEGADO`.
* Banco: `equipe.senha_hash` saiu e entrou `equipe.google_sub` (`esquema.sql`, idempotente). `admin:criar` e o painel do dono cadastram o admin só pelo e-mail.
* Consequência operacional: o endereço de cada barbearia precisa estar nas origens do cliente OAuth do Google **antes** de o cliente entrar. Perder a conta Google do admin: o dono troca o e-mail dele pelo painel.

### Mudança posterior: o painel instala como app próprio (2026-11-28)

* O site do cliente e o painel da equipe são **dois apps instaláveis**. O manifest do site segue com `start_url` e `scope` em `/`; o do painel (`GET /api/site/manifest-painel.webmanifest`) tem `id` `/painel`, nome "<barbearia> Painel", `start_url` e `scope` em `/painel` e os mesmos ícones. Quem instala o painel abre sempre nele (logado, cai na Agenda; sem sessão, no login do Google); quem instala o site abre sempre na página inicial.
* O servidor troca o `<link rel="manifest">` e o `<title>` ("<nome> Painel", o nome do ícone no iOS) no HTML das páginas `/painel`: `servidor/producao.ts` passa o caminho original a `/api/site/pagina?caminho=`, e `paraPaginaDoPainel` faz a troca. No front, `tituloDoSite` mantém o mesmo título ao navegar.
* Quem já instalou antes precisa instalar de novo. No iPhone o Safari costuma usar a página em que a pessoa estava ao adicionar, não o `start_url`: o barbeiro deve instalar com o painel aberto. Falta testar num aparelho.
