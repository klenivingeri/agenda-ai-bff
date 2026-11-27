# AGENTS.md — Regras de Engenharia e Processo de Trabalho

## Code Style & Arquitetura
- **Funções**: 4 a 20 linhas. Divida se passar disso.
- **Arquivos**: Menos de 500 linhas. Divida estritamente por responsabilidade.
- **Princípio da Responsabilidade Única (SRP)**: Uma coisa por função, um foco por módulo.
- **Nomenclatura**: Específicos e únicos. Evite termos genéricos (`data`, `handler`, `Manager`). Prefira nomes descritivos.
- **Validação**: Validação clara de parâmetros e estruturas em ESM moderno. Sem lógica duplicada.
- **Early Returns**: Prefira *early returns* em vez de `if`s aninhados. Máximo de 2 níveis de indentação.
- **Exceções**: Mensagens de erro devem incluir obrigatoriamente o valor recebido e o formato esperado.

## Tipagem
- **TypeScript Estrito**: O código fonte novo é `.ts` com `strict: true`. Proibido `any` explícito ou implícito; use `unknown` ou generics.
- **Contratos**: Defina interfaces para dados, estados globais e estratégias em arquivos de tipos dedicados (`.d.ts`) ou junto ao módulo.

## Comentários e Intenção
- Mantenham os comentários existentes (eles carregam intenção e proveniência; nunca remova em refatorações).
- Escreva **POR QUÊ**, não **O QUÊ** (evite óbvios como `// incrementa contador`).
- Docstrings em funções públicas principais: intenção + exemplo de uso.
- Referencie números de issues ou contextos quando uma linha existir devido a um bug específico.

## Testes & Qualidade
- Os testes rodam com o comando unificado: `npm test`.
- Toda nova função deve ter teste quando relevante. Bug fixes exigem teste de regressão.
- Mock de I/O (Storage, APIs) deve usar classes fake nomeadas, e não stubs soltos.
- Seguir o padrão F.I.R.S.T: rápidos, independentes, repetíveis, auto-validáveis e oportunos.

## Injeção de Dependências & Dependências Externas
- Injete dependências por parâmetro ou construtor, nunca acopladas globalmente de forma rígida.
- Encapsule bibliotecas de terceiros (Storage, Capacitor, etc.) por trás de uma interface fina pertencente ao projeto.
- Nunca introduza novas dependências sem justificativa clara.

## Fluxo de Dados e Estado
- **Storage**: Proibido usar `localStorage` direto nos componentes ou na arena. Toda persistência passa pelo `StorageService`.

## Processo de Trabalho
1. Fechar a regra técnica.
2. Implementar em passos pequenos.
3. Testar.
4. Revisar.
5. Seguir para o próximo bloco.
