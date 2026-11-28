import { describe, expect, it } from 'vitest'
import { FakeRepositorios } from '../api/_lib/repositories/fakes.ts'
import { criarTenant } from '../api/_lib/services/provisionamento.ts'
import { dominioPermitido } from './dominioPermitido.ts'

async function cenario() {
  const repositorios = new FakeRepositorios()
  await criarTenant(repositorios, { nome: 'Casa', tenant: 'casa', dominio: 'casa.exemplo.com.br' })
  await criarTenant(repositorios, { nome: 'Fechada', tenant: 'fechada', dominio: 'fechada.exemplo.com.br' })
  const fechada = repositorios.barbearias.itens.find((item) => item.tenant === 'fechada')
  if (fechada) fechada.ativa = false
  return repositorios.barbearias
}

describe('dominioPermitido', () => {
  it('aceita o host de uma barbearia ativa, ignorando caixa e porta', async () => {
    const barbearias = await cenario()
    expect(await dominioPermitido('casa.exemplo.com.br', barbearias)).toBe(true)
    expect(await dominioPermitido('CASA.exemplo.com.br:443', barbearias)).toBe(true)
  })

  it('aceita os endereços da página do próprio Eniv, mesmo sem barbearia', async () => {
    const barbearias = await cenario()
    expect(await dominioPermitido('eniv.com.br', barbearias)).toBe(true)
    expect(await dominioPermitido('WWW.eniv.com.br', barbearias)).toBe(true)
    expect(await dominioPermitido('outro.eniv.com.br', barbearias)).toBe(false)
  })

  it('recusa host desconhecido, de barbearia inativa, vazio ou malformado', async () => {
    const barbearias = await cenario()
    expect(await dominioPermitido('outro.exemplo.com.br', barbearias)).toBe(false)
    expect(await dominioPermitido('fechada.exemplo.com.br', barbearias)).toBe(false)
    expect(await dominioPermitido(null, barbearias)).toBe(false)
    expect(await dominioPermitido('', barbearias)).toBe(false)
    expect(await dominioPermitido('nao é um host', barbearias)).toBe(false)
  })
})
