import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import { COR_PADRAO_DO_PAINEL } from '../../../shared/marcas.ts'
import type { MembroEquipeDoc } from '../models/documentos.ts'
import { paraUsuarioSessaoDto } from './mapeadores.ts'

function membro(corDoPainel?: string): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant: 't', nome: 'Dono', email: 'd@x.com', senhaHash: 'x', papel: 'ADMIN', ativo: true, atende: false,
    horarios: [], folgas: [], permissoes: { recebeAvisos: true, confirmaContato: true }, criadoEm: new Date(), ...(corDoPainel ? { corDoPainel } : {}),
  }
}

describe('paraUsuarioSessaoDto: cor do painel', () => {
  it('mantém a cor escolhida quando ela vale para o painel', () => {
    expect(paraUsuarioSessaoDto(membro('#7C3AED')).corDoPainel).toBe('#7C3AED')
  })

  it('quem nunca escolheu fica com a cor padrão do painel, que não é a de aviso', () => {
    expect(paraUsuarioSessaoDto(membro()).corDoPainel).toBe(COR_PADRAO_DO_PAINEL)
  })

  it.each(['#123456', 'azul', ''])('cor gravada fora das marcas (%s) passa a ser a padrão', (cor) => {
    expect(paraUsuarioSessaoDto(membro(cor)).corDoPainel).toBe(COR_PADRAO_DO_PAINEL)
  })
})
