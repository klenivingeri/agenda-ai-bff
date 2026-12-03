import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { MembroEquipeDoc } from '../../models/documentos.ts'
import { diasDasPendencias, recebeAvisos } from './pendencias.ts'

function membro(papel: MembroEquipeDoc['papel'], recebeAvisosPermissao = false): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant: 't', nome: 'M', email: 'm@x.com', papel, ativo: true, atende: true, horarios: [], folgas: [],
    permissoes: { recebeAvisos: recebeAvisosPermissao }, criadoEm: new Date(),
  }
}

describe('recebeAvisos', () => {
  it('admin e gerente por cargo; barbeiro só com a permissão', () => {
    expect([recebeAvisos(membro('ADMIN')), recebeAvisos(membro('MANAGER')), recebeAvisos(membro('BARBER')), recebeAvisos(membro('BARBER', true))]).toEqual([true, true, false, true])
  })
})

describe('diasDasPendencias', () => {
  it('dá os dias no fuso da barbearia, sem repetir e em ordem', () => {
    const inicios = [new Date('2026-11-24T15:00:00Z'), new Date('2026-11-22T12:00:00Z'), new Date('2026-11-24T18:00:00Z')]
    expect(diasDasPendencias(inicios, 'America/Sao_Paulo')).toEqual(['2026-11-22', '2026-11-24'])
  })

  it('um horário depois da meia-noite em UTC ainda é o dia anterior no fuso da barbearia', () => {
    expect(diasDasPendencias([new Date('2026-11-23T01:00:00Z')], 'America/Sao_Paulo')).toEqual(['2026-11-22'])
  })

  it('sem pendências, nenhum dia', () => {
    expect(diasDasPendencias([], 'America/Sao_Paulo')).toEqual([])
  })
})
