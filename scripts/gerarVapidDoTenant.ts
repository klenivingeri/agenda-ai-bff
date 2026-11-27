import { criarRepositoriosMongo } from '../api/_lib/repositories/mongo.ts'
import { lerAmbiente } from '../api/_lib/ambiente.ts'
import { gerarChavesVapidDoTenant } from '../api/_lib/services/provisionamento.ts'
import { lerOpcoes } from './argumentos.ts'
import { comBanco, terminarComErro } from './banco.ts'

// Uso: npm run vapid:tenant -- --tenant casa-do-joao
// Para barbearias criadas antes de o par VAPID ser guardado no banco. Não troca um par que já existe.
const { tenant } = lerOpcoes(['tenant'], ['tenant'])

comBanco((db) => gerarChavesVapidDoTenant(criarRepositoriosMongo(db), tenant ?? '', lerAmbiente(process.env).dataEncryptionKey))
  .then((gravou) => console.log(gravou ? `Par VAPID gerado e guardado em ${tenant}.` : `Nada feito: ${tenant} já tem par VAPID ou não existe.`))
  .catch(terminarComErro)
