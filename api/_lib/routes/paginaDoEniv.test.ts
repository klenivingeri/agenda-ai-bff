import { describe, expect, it } from 'vitest'
import type { PaginaDoEnivDto } from '../../../shared/contracts.ts'
import { criarAplicacao } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32) }

async function montar() {
  const repositorios = new FakeRepositorios()
  await criarTenant(repositorios, { nome: 'Zeca Barbearia', tenant: 'zeca', dominio: 'zeca.eniv.com.br' })
  await criarTenant(repositorios, { nome: 'Barber House', tenant: 'barber-house', dominio: 'barberhouse.eniv.com.br' })
  await criarTenant(repositorios, { nome: 'Escondida', tenant: 'escondida', dominio: 'escondida.eniv.com.br' })
  await criarTenant(repositorios, { nome: 'Fechada', tenant: 'fechada', dominio: 'fechada.eniv.com.br' })
  const por = (tenant: string) => repositorios.barbearias.itens.find((item) => item.tenant === tenant)!
  por('zeca').naVitrine = true
  por('barber-house').naVitrine = true
  por('fechada').naVitrine = true
  por('fechada').ativa = false
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  return { repositorios, chamar: () => aplicacao(new Request('http://localhost/api/eniv/pagina')) }
}

describe('GET /eniv/pagina', () => {
  it('lista só as barbearias ativas da vitrine, em ordem de nome, com o logo servido pelo site de cada uma', async () => {
    const { chamar } = await montar()
    const resposta = await chamar()
    expect(resposta.status).toBe(200)
    const pagina = (await resposta.json()) as PaginaDoEnivDto
    expect(pagina.clientes).toEqual([
      { nome: 'Barber House', endereco: 'https://barberhouse.eniv.com.br', logo: 'https://barberhouse.eniv.com.br/api/site/marca/icon-192.png' },
      { nome: 'Zeca Barbearia', endereco: 'https://zeca.eniv.com.br', logo: 'https://zeca.eniv.com.br/api/site/marca/icon-192.png' },
    ])
  })

  it('não vaza nada interno e responde sem login, com cache curto', async () => {
    const { chamar } = await montar()
    const resposta = await chamar()
    expect(resposta.headers.get('cache-control')).toContain('max-age=60')
    expect(JSON.stringify(await resposta.json())).not.toMatch(/tenant|escondida|fechada|vapid|assinatura/i)
  })

  it('devolve o WhatsApp do Eniv que o dono cadastrou, ou vazio enquanto não houver', async () => {
    const { repositorios, chamar } = await montar()
    expect(((await (await chamar()).json()) as PaginaDoEnivDto).whatsapp).toBe('')
    repositorios.sistema.whatsappDoEniv = '5516999998888'
    expect(((await (await chamar()).json()) as PaginaDoEnivDto).whatsapp).toBe('5516999998888')
  })

  it('barbearia da vitrine sem nenhum endereço fica de fora (não há logo para mostrar)', async () => {
    const { repositorios, chamar } = await montar()
    repositorios.barbearias.itens.find((item) => item.tenant === 'zeca')!.dominios = []
    const pagina = (await (await chamar()).json()) as PaginaDoEnivDto
    expect(pagina.clientes.map((cliente) => cliente.nome)).toEqual(['Barber House'])
  })
})
