import type { Db } from 'mongodb'
import { ESQUEMAS_POR_COLECAO, type NomeColecao } from '../models/schemas.ts'
import { INDICES_POR_COLECAO } from './indices.ts'

async function colecaoExiste(db: Db, nome: string): Promise<boolean> {
  return (await db.listCollections({ name: nome }, { nameOnly: true }).toArray()).length > 0
}

async function aplicarEsquema(db: Db, nome: NomeColecao): Promise<void> {
  const validator = { $jsonSchema: ESQUEMAS_POR_COLECAO[nome] }
  if (await colecaoExiste(db, nome)) {
    await db.command({ collMod: nome, validator, validationLevel: 'strict', validationAction: 'error' })
    return
  }
  await db.createCollection(nome, { validator, validationLevel: 'strict', validationAction: 'error' })
}

async function aplicarIndices(db: Db, nome: NomeColecao): Promise<void> {
  const indices = INDICES_POR_COLECAO[nome]
  await db.collection(nome).createIndexes(indices.map((indice) => ({ key: indice.chaves, ...indice.opcoes })))
}

/** Cria ou atualiza coleções, esquemas e índices. Pode rodar quantas vezes quiser: é idempotente. */
export async function aplicarEstrutura(db: Db): Promise<NomeColecao[]> {
  const nomes = Object.keys(ESQUEMAS_POR_COLECAO) as NomeColecao[]
  for (const nome of nomes) {
    await aplicarEsquema(db, nome)
    await aplicarIndices(db, nome)
  }
  return nomes
}
