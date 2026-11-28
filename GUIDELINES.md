# GUIDELINES.md — Guia Técnico e Arquitetura

## 1. Pilha Tecnológica
- **Linguagem**: TypeScript estrito com ESM em todo o projeto, front e BFF (ver regras de tipagem em `AGENTS.md`).
- **Front-end**: React + Vite (SPA). Componentes funcionais com hooks; sem class components.
- **Estilo**: Tailwind CSS. Design tokens (cores, espaçamentos, fontes) ficam em `tailwind.config`/tema; evite CSS avulso e valores mágicos nas classes.
- **BFF**: API em TypeScript (`/api/*`) servida por um processo Node único numa VM (`server/producao.ts`), com o Caddy na frente cuidando do HTTPS (`docs/vm.md`). Único ponto de acesso do front a dados e serviços externos; o front nunca fala direto com o banco.
- **Banco de dados**: PostgreSQL 15 gerenciado na Magalu Cloud (só IP privado), acessado somente pelo BFF.
- **PWA e Push**: `manifest.json` + Service Worker; notificações via Web Push API com VAPID (`web-push`), conforme `docs/explore.md`.
- **Validação**: Todo dado que cruza uma fronteira (request do front no BFF, linhas lidas do banco) é validado e tipado na entrada.

## 2. Estrutura do Projeto
- `/src` — front-end React (`components/`, `pages/`, `hooks/`, `services/`, `types/`).
- `/api` — BFF: uma **aplicação única** (`api/_lib/aplicacao.ts`) que despacha por método e caminho (`routes/index.ts`), com um só pool de conexões ao PostgreSQL. A lógica fica em `/api/_lib/` (`routes/`, `services/`, `repositories/`, `models/`, `db/`). `/server` tem o servidor de produção e o de desenvolvimento.
- Regras de negócio, requisitos e modelagem estão em `docs/explore.md` (referência em uso).
- Tipos compartilhados entre front e BFF ficam em um módulo único de contratos, sem duplicação.

## 3. Arquitetura de Componentes (React)
- **Um componente por arquivo** `.tsx`, em `/src/components/ui/` (reutilizáveis e genéricos) ou `/src/components/` por domínio; telas completas em `/src/pages/`.
- **Componentização Reutilizável**: Nunca duplique JSX. Extraia componentes que recebem props tipadas e variações via `className`/props, não via cópia.
- **Props**: Sempre tipadas com `interface` ou `type`; sem `any`. Prefira composição (`children`) a props de configuração excessivas.
- **Separação de responsabilidades**: Componentes cuidam de apresentação. Lógica de estado/efeitos reutilizável vai para custom hooks (`useAgendamentos`); chamadas HTTP ficam em `/src/services/`, nunca dentro do JSX.
- **Estado**: Estado local com `useState`/`useReducer`; estado compartilhado com Context ou biblioteca aprovada. Não eleve estado além do necessário.
- **Efeitos**: `useEffect` apenas para sincronizar com sistemas externos; sempre com dependências corretas e limpeza quando aplicável.

## 4. Convenção de Nomenclatura
- **PascalCase** (`BotaoAgendar`, `ModalServico`): componentes React e seus arquivos (`BotaoAgendar.tsx`); também tipos e interfaces.
- **camelCase** (`calcularTotal`, `formatarHorario`): funções utilitárias, regras de negócio e I/O.
- **`use` + camelCase** (`useAgendamentos`): custom hooks.
- **Evite termos genéricos** (`data`, `handler`, `Manager`); prefira nomes descritivos.

## 5. Estilo com Tailwind
- Estilize com classes utilitárias diretamente no JSX; repetição de combinações vira componente, não classe CSS customizada.
- Variações condicionais de classe devem usar o helper `cn` (`src/lib/cn.ts`, sobre o `clsx`, aprovado); evite concatenação manual de strings.
- Responsividade mobile-first (`sm:`, `md:`, `lg:`). Acessibilidade obrigatória: elementos semânticos, `aria-*` e foco visível.

## 6. BFF e PostgreSQL
- **Camadas**: função em `/api/*` (HTTP, validação) → `services` (regra de negócio) → `repositories` (acesso ao PostgreSQL). Cada camada só conhece a imediatamente inferior.
- **Repositórios**: Toda consulta ao banco passa por um repositório (`repositories/postgres/`); as funções e os services nunca usam o driver diretamente.
- **Conexões**: o pool do PostgreSQL é criado uma vez e vive o processo todo (`db/pool.ts`); o limite de conexões da instância é compartilhado com os outros projetos que usam o `mini-apps`.
- **Modelos tipados**: Cada tabela tem interface TypeScript (`models/documentos.ts`) e o esquema está em `db/esquema.sql`; ids e datas são convertidos na fronteira, não vazados para o front.
- **Contrato da API**: O BFF devolve DTOs pensados para a tela, não documentos crus do banco.
- **Regras sensíveis no BFF**: Cálculo de disponibilidade, autenticação, anti-flood/rate limit e disparo de push nunca rodam no front.
- **Erros**: Respostas com status HTTP correto e corpo padronizado; mensagens incluem o valor recebido e o formato esperado, sem expor detalhes internos ou stack traces.
- **Segredos**: Connection string e chaves em variáveis de ambiente (`.env`, fora do git); nunca no código nem no bundle do front.
- **Esquema e índices**: ficam em `api/_lib/db/esquema.sql` (idempotente, aplicado com `npm run db:aplicar`), com o motivo de cada `UNIQUE` e índice em comentário.
- **Tenant**: Um só código e um só servidor atendem todas as barbearias. Toda tabela de dados tem a coluna `tenant`, e toda consulta o filtra. O tenant vem da sessão; sem login, do **host** da requisição (tabela `barbearia_dominios`, resolvido no servidor em `services/tenant.ts`). O cabeçalho `x-tenant-id` só vale em `localhost` (desenvolvimento). Dados pessoais nunca dependem só do host (`docs/explore.md`, 6.6). O HTML é único; manifest, ícones e favicon saem de `/api/site/*`, escolhidos pelo host a partir de `branding/<tenant>/` (com `branding/_default/` de reserva). Nome, cores, Google e VAPID vêm do registro da barbearia.

## 7. Design Patterns
- **Composição sobre herança**: Prefira composição de componentes e hooks.
- **Repository Pattern** para isolar o banco; **Strategy** apenas para regras que variem de fato (ex.: cálculo de preço por tipo de serviço).
- **Open/Closed Principle**: Novos comportamentos devem ser adicionados preferencialmente sem modificar as implementações existentes.
- **Evitar Abstrações Vazias**: Não utilize padrões de projeto apenas para substituir condicionais simples.

## 8. Laboratório de Componentes
- **Sem Storybook** (decisão do projeto). O kit de interface é conferido na página interna `/kit` (`src/pages/dev/Kit.tsx`), que só existe em desenvolvimento.
- **Isolamento**: Os componentes de `src/components/ui/` funcionam só por props, sem depender do BFF, de Context global (exceto o `ToastProvider`) ou de rotas. Todo componente novo do kit ganha uma seção em `/kit`.
- **Conferência**: Toda tela é aberta com 375, 768 e 1280 px de largura antes de uma etapa fechar.
- **Testes**: A lógica é testada com Vitest. Testes de componentes (Testing Library) estão fora do primeiro corte.

## 9. Persistência
- **PostgreSQL**: os dados do negócio (catálogo, equipe, clientes, agendamentos) vivem no PostgreSQL, acessado só pelo BFF (seção 6). Os ids são o texto hexadecimal de 24 caracteres da classe `ObjectId` do projeto (`api/_lib/models/objectId.ts`), sem dependência externa (é o formato dos ids já gravados). O front os consome por `/src/services/` (seção 10).
- **`localStorage` só para o cliente sem cadastro**: guarda o ID do navegador e o rascunho do agendamento, sempre via `StorageService` (ver `AGENTS.md`); componentes e hooks nunca acessam `localStorage` direto.

## 10. Comunicação Front ↔ BFF
- O front consome o BFF exclusivamente por funções em `/src/services/`, tipadas com os contratos compartilhados.
- Estados de carregamento, erro e vazio são tratados explicitamente em cada tela que busca dados.
