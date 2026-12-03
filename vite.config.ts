import { readFileSync, renameSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** `/` precisa cair na função (prévia de link com o nome da barbearia), não num index.html estático: o build o renomeia (ver paginaInicial.ts). */
const htmlComoPaginaDaFuncao = (): Plugin => ({
  name: 'html-como-pagina-da-funcao',
  apply: 'build',
  closeBundle: () => renameSync('dist/index.html', 'dist/app.html'),
})

/** A versão do app é a do package.json; o hook `.githooks/pre-commit` a incrementa a cada commit. */
const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  return {
    define: { __APP_VERSION__: JSON.stringify(version) },
    plugins: [react(), tailwindcss(), htmlComoPaginaDaFuncao()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    // Em dev, /api vai para o servidor local do BFF (etapa 1). O proxy já manda o tenant: <img> e <link> (ícones, manifest) não enviam
    // cabeçalho, e em localhost o host não identifica a barbearia; sem isto eles caem no ícone padrão.
    server: {
      proxy: {
        '/api': {
          target: `http://localhost:${env.API_PORT || '3001'}`,
          // Abrindo pelo IP da rede (celular), o Host seria o IP e o backend só aceita o x-tenant-id em localhost.
          changeOrigin: true,
          headers: env.VITE_TENANT_ID ? { 'x-tenant-id': env.VITE_TENANT_ID } : {},
        },
      },
    },
  }
})
