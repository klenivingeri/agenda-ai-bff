import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// Limites do AGENTS.md: arquivo < 500 linhas, função <= 20 linhas, profundidade <= 2. São `error`.
const limitesDoAgents = {
  'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
  'max-lines-per-function': ['error', { max: 20, skipBlankLines: true, skipComments: true }],
  'max-depth': ['error', 2],
  '@typescript-eslint/no-explicit-any': 'error',
}

export default defineConfig([
  globalIgnores(['dist', 'node_modules', 'coverage', 'public/sw.js']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    rules: limitesDoAgents,
  },
  // Arquivos de configuração e de build rodam em Node, e descrevem a configuração em um bloco só.
  {
    files: ['vite.config.ts', 'vitest.config.ts'],
    languageOptions: { globals: globals.node },
    rules: { 'max-lines-per-function': 'off' },
  },
  // O BFF, o servidor local e os scripts rodam em Node.
  {
    files: ["api/**/*.ts", "server/**/*.ts", "scripts/**/*.ts", "shared/**/*.ts"],
    languageOptions: { globals: globals.node },
  },
  // `describe` agrupa vários casos num bloco só, então o limite por função não faz sentido nos testes.
  {
    files: ['**/*.test.ts'],
    rules: { 'max-lines-per-function': 'off' },
  },
])
