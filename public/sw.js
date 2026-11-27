// Service worker do app. O HTML é o mesmo para todas as barbearias (a marca vem da API, pelo host), então ele pode ficar guardado:
// quem já abriu este site vê a tela na hora e o app só busca os dados. O HTML guardado é atualizado em segundo plano a cada abertura.
// Os arquivos com hash em /assets nunca mudam de conteúdo: cache primeiro. O resto do app: rede primeiro, com cópia para ficar offline.
// A API (/api) nunca entra no cache: traz dados pessoais e de agenda, que precisam estar sempre atuais (e o manifest e os ícones
// de cada barbearia também saem de lá, escolhidos pelo host).
const CACHE = 'app-v2'
const CHAVE_DO_HTML = '/'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome))))
      .then(() => self.clients.claim()),
  )
})

async function redePrimeiro(request) {
  try {
    const resposta = await fetch(request)
    if (resposta.ok) {
      const copia = resposta.clone()
      caches.open(CACHE).then((cache) => cache.put(request, copia))
    }
    return resposta
  } catch (erro) {
    const guardada = await caches.match(request)
    if (guardada) return guardada
    if (request.destination === 'document') return (await caches.match('/')) ?? Response.error()
    throw erro
  }
}

// Web Push: o servidor manda { titulo, corpo, url }. A notificação abre (ou foca) o app na tela indicada.
self.addEventListener('push', (event) => {
  const dados = event.data ? event.data.json() : {}
  event.waitUntil(
    self.registration.showNotification(dados.titulo || 'Novo aviso', {
      body: dados.corpo || '',
      icon: '/assets/icon-192.png',
      data: { url: dados.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const destino = new URL(event.notification.data?.url || '/', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      const aberta = janelas.find((janela) => 'focus' in janela)
      return aberta ? aberta.navigate(destino).then((janela) => janela && janela.focus()) : self.clients.openWindow(destino)
    }),
  )
})

async function guardar(chave, resposta) {
  const cache = await caches.open(CACHE)
  await cache.put(chave, resposta)
}

// Abre com o HTML guardado e atualiza o guardado em segundo plano. Na primeira visita (ou sem cópia) vai à rede.
async function htmlComCopia(event) {
  const guardado = await caches.match(CHAVE_DO_HTML)
  const daRede = fetch(event.request).then((resposta) => {
    if (resposta.ok && !resposta.redirected) event.waitUntil(guardar(CHAVE_DO_HTML, resposta.clone()))
    return resposta
  })
  if (!guardado) return daRede.catch(() => Response.error())
  event.waitUntil(daRede.catch(() => undefined))
  return guardado
}

async function cachePrimeiro(request) {
  const guardada = await caches.match(request)
  if (guardada) return guardada
  const resposta = await fetch(request)
  if (resposta.ok) await guardar(request, resposta.clone())
  return resposta
}

function escolherResposta(event, url) {
  if (event.request.mode === 'navigate') return htmlComCopia(event)
  if (url.pathname.startsWith('/assets/')) return cachePrimeiro(event.request)
  return redePrimeiro(event.request)
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  const proprio = url.origin === self.location.origin
  if (event.request.method !== 'GET' || !proprio || url.pathname.startsWith('/api/')) return
  event.respondWith(escolherResposta(event, url))
})
