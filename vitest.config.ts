import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// Os testes cobrem lógica pura (motor de disponibilidade, serviços, utilitários), então não precisam
// dos plugins de React e Tailwind do vite.config.ts.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'api/**/*.test.ts', 'shared/**/*.test.ts', 'server/**/*.test.ts'] },
})
