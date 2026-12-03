# CLAUDE.md — Instruções para Claude Code

## Diretrizes Gerais
- Siga rigorosamente todas as regras definidas em `AGENTS.md`.
- Leia atentamente `GUIDELINES.md` antes de realizar qualquer alteração estrutural ou arquitetural.
- Preserve convenções existentes e histórico de comentários no código.
- Não remova nada de `docs/` (inclui `docs/game-modes/`): é referência em uso.
- **Nunca** introduza novas dependências de terceiros sem justificativa técnica sólida e aprovação. Aprovadas até agora: `typescript` (fixado em `~6.0`: o `typescript-eslint` ainda não suporta o TS 7; voltar quando suportar), `typescript-eslint` e `lucide-react` (ícones), `pg` (driver do PostgreSQL da Magalu Cloud; `@types/pg` junto, só tipos), `react-router-dom`, `clsx`, `@fontsource/poppins` e `google-auth-library` (verificação do token do Google no login do cliente; plano em `docs/proposta.md`). `web-push` (envio do Web Push no BFF; `@types/web-push` junto, só tipos). Qualquer outra dependência continua exigindo aprovação.
- Stack: React + Vite + TypeScript + Tailwind, BFF em `/api` rodando num servidor Node na VM da Magalu Cloud (Caddy na frente, `docs/vm.md`; deploy com `bash scripts/implantar.sh`) e PostgreSQL gerenciado da Magalu. `localStorage` só para o cliente sem cadastro (ID do navegador), sempre via `StorageService`. O rascunho do agendamento fica só na memória (`PedidoProvider`): F5 recomeça do zero. Um código, um projeto e um build para todas as barbearias: o tenant é o host (cadastre domínios com `npm run tenant:dominio`); ícones por barbearia ficam em `branding/<tenant>/`. Regras de negócio e decisões: `docs/explore.md`.

## Comandos Úteis do Projeto
- `npm run dev`: Servidor de desenvolvimento (Vite).
- `npm run build`: Compila a aplicação para produção via Vite.
- `npm run lint`: ESLint; os limites do AGENTS.md (arquivo < 500 linhas, função <= 20 linhas, profundidade <= 2) são `error`.
- `npm test`: Vitest (`*.test.ts` ao lado do código).
- `npm run typecheck`: `tsc -b` (app e arquivos de build, em modo estrito).
- **Versão:** o hook `.githooks/pre-commit` sobe o patch do `package.json` a cada commit (a versão aparece ao lado do botão de sair). Em cada clone, uma vez: `git config core.hooksPath .githooks`. Não roda no servidor.
- **Windows:** abra o terminal com a letra do disco **maiúscula** (`C:\Projetos\...`). Com `c:\` o Vitest falha com "failed to find the current suite".
- Sem Storybook. A conferência visual do kit de interface é na rota `/kit` (só em desenvolvimento).

## Estilo e Convenções Rápidas
- Funções curtas (4-20 linhas), arquivos com menos de 500 linhas.
