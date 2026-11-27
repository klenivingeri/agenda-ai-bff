import { gerarChavesVapid } from '../api/_lib/services/push/chavesVapid.ts'

// Uso: npm run vapid:gerar
const { publica, privada } = gerarChavesVapid()
console.log(`VAPID_PUBLIC_KEY=${publica}`)
console.log(`VAPID_PRIVATE_KEY=${privada}`)
console.log('VAPID_SUBJECT=mailto:contato@exemplo.com')
