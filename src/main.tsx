import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { aplicarCorPrincipal } from './lib/brand.ts'
import { escopoDaRota, lerCorGuardada } from './lib/marcaGuardada.ts'
import { recarregarSeUmTrechoSumir, registrarServiceWorker } from './lib/serviceWorker.ts'
import { aplicarTema, lerTema, sistemaPrefereEscuro } from './lib/theme.ts'
import { escutarInstalacao } from './services/instalacaoPwa.ts'
import { tituloDoSite } from './lib/tituloDoSite.ts'
import { lerSiteEmCache } from './services/siteService.ts'
import { storage } from './services/storageService.ts'
import './index.css'

// Tema e cor da marca são aplicados antes da primeira renderização para a tela não piscar. A cor é a última usada
// neste escopo (site ou painel); só na primeira visita vale a padrão, até a configuração chegar do servidor.
aplicarTema(lerTema(storage, sistemaPrefereEscuro()))
aplicarCorPrincipal(lerCorGuardada(storage, escopoDaRota(window.location.pathname)))

// O HTML é o mesmo para todas as barbearias (título neutro). Quem já abriu este site antes tem o nome guardado: o título já sai certo,
// sem esperar o servidor, e é o que o iOS usa como nome do ícone ao adicionar à tela inicial.
const nomeGuardado = lerSiteEmCache(storage)?.nome
if (nomeGuardado) document.title = tituloDoSite(nomeGuardado, window.location.pathname)

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Elemento #root não encontrado em index.html.')

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

escutarInstalacao()
registrarServiceWorker()
recarregarSeUmTrechoSumir(storage)
