import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  return {
    plugins: [react(), tailwindcss()],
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
