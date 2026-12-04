import { describe, expect, it } from 'vitest'
import { ErroHttp } from '../http/ErroHttp.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { abrirSessao, alterarCorDoPainel, entrarMembroComGoogle, exigirAcessoAPagina, membroDaSessao, registrarAceiteDosTermos } from './autenticacao.ts'
import { VERSAO_DOS_TERMOS } from '../../../shared/termos.ts'
import { paraUsuarioSessaoDto } from './mapeadores.ts'
import { criarAdmin, criarTenant } from './provisionamento.ts'

const SEGREDO = 's'.repeat(32)

async function cenario() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const membro = await repositorios.equipe.buscarPorEmail(tenant, 'dono@casa.com')
  if (!membro) throw new Error('Admin não criado')
  return { repositorios, tenant, membro }
}

function requisicaoComCookie(token: string): Request {
  return new Request('http://localhost/api/auth/sessao', { headers: { cookie: `bh_sessao=${token}` } })
}

async function codigoDoErro(promessa: Promise<unknown>): Promise<string> {
  const erro = await promessa.catch((e: unknown) => e)
  if (!(erro instanceof ErroHttp)) throw new Error('Esperava um ErroHttp')
  return `${erro.status} ${erro.codigo}`
}

describe('entrarMembroComGoogle', () => {
  const conta = { email: 'dono@casa.com', nome: 'Dono', sub: 'sub-1' }

  it('deixa entrar quem está na equipe e grava o sub no primeiro login', async () => {
    const { repositorios, tenant } = await cenario()
    expect((await entrarMembroComGoogle(repositorios.equipe, tenant, conta)).googleSub).toBe('sub-1')
    expect((await repositorios.equipe.buscarPorEmail(tenant, 'dono@casa.com'))?.googleSub).toBe('sub-1')
  })

  it('só a mesma conta Google volta a entrar; outra conta com o mesmo e-mail é barrada', async () => {
    const { repositorios, tenant } = await cenario()
    await entrarMembroComGoogle(repositorios.equipe, tenant, conta)
    expect((await entrarMembroComGoogle(repositorios.equipe, tenant, conta)).nome).toBe('Dono')
    expect(await codigoDoErro(entrarMembroComGoogle(repositorios.equipe, tenant, { ...conta, sub: 'sub-outro' }))).toBe('403 ACESSO_NEGADO')
  })

  it('barra e-mail fora da equipe, de outro tenant e de membro desativado', async () => {
    const { repositorios, tenant, membro } = await cenario()
    expect(await codigoDoErro(entrarMembroComGoogle(repositorios.equipe, tenant, { ...conta, email: 'ninguem@casa.com' }))).toBe('403 ACESSO_NEGADO')
    expect(await codigoDoErro(entrarMembroComGoogle(repositorios.equipe, 'outro-tenant', conta))).toBe('403 ACESSO_NEGADO')
    membro.ativo = false
    expect(await codigoDoErro(entrarMembroComGoogle(repositorios.equipe, tenant, conta))).toBe('403 ACESSO_NEGADO')
  })
})

describe('membroDaSessao', () => {
  it('devolve o membro de um cookie válido', async () => {
    const { repositorios, membro } = await cenario()
    const token = abrirSessao(membro, SEGREDO, 1000)
    expect((await membroDaSessao(requisicaoComCookie(token), SEGREDO, repositorios.equipe, 1001)).email).toBe('dono@casa.com')
  })

  it('distingue sem cookie, expirada e adulterada', async () => {
    const { repositorios, membro } = await cenario()
    const token = abrirSessao(membro, SEGREDO, 1000)
    const sem = new Request('http://localhost/x')
    expect(await codigoDoErro(membroDaSessao(sem, SEGREDO, repositorios.equipe, 1))).toBe('401 SESSAO_AUSENTE')
    expect(await codigoDoErro(membroDaSessao(requisicaoComCookie(token), SEGREDO, repositorios.equipe, 999999))).toBe('401 SESSAO_EXPIRADA')
    expect(await codigoDoErro(membroDaSessao(requisicaoComCookie(`${token}x`), SEGREDO, repositorios.equipe, 1001))).toBe('401 SESSAO_INVALIDA')
  })

  it('perde a sessão na hora quando o membro é desativado', async () => {
    const { repositorios, membro } = await cenario()
    const token = abrirSessao(membro, SEGREDO, 1000)
    membro.ativo = false
    expect(await codigoDoErro(membroDaSessao(requisicaoComCookie(token), SEGREDO, repositorios.equipe, 1001))).toBe('401 SESSAO_INVALIDA')
  })
})

describe('exigirAcessoAPagina', () => {
  it('libera o admin e barra o barbeiro em páginas de configuração', async () => {
    const { membro } = await cenario()
    expect(() => exigirAcessoAPagina(membro, 'equipe')).not.toThrow()
    expect(() => exigirAcessoAPagina({ ...membro, papel: 'BARBER' }, 'equipe')).toThrow(/BARBER.*"equipe"/)
    expect(() => exigirAcessoAPagina({ ...membro, papel: 'BARBER' }, 'agenda')).not.toThrow()
  })
})

describe('alterarCorDoPainel', () => {
  it('guarda a cor escolhida por quem está logado', async () => {
    const { repositorios, tenant, membro } = await cenario()
    await alterarCorDoPainel(repositorios.equipe, membro, '#7C3AED')
    expect((await repositorios.equipe.buscarPorId(tenant, membro._id.toHexString()))?.corDoPainel).toBe('#7C3AED')
  })

  it.each([['laranja', '#F97316'], ['verde', '#15803D'], ['vermelho', '#DC2626']])('aceita o %s, igual à cor da marca do site', async (_, cor) => {
    const { repositorios, tenant, membro } = await cenario()
    await alterarCorDoPainel(repositorios.equipe, membro, cor)
    expect((await repositorios.equipe.buscarPorId(tenant, membro._id.toHexString()))?.corDoPainel).toBe(cor)
  })

  it('recusa cor fora da lista, sem gravar', async () => {
    const { repositorios, tenant, membro } = await cenario()
    expect(await codigoDoErro(alterarCorDoPainel(repositorios.equipe, membro, '#123456'))).toBe('400 COR_INVALIDA')
    expect((await repositorios.equipe.buscarPorId(tenant, membro._id.toHexString()))?.corDoPainel).toBeUndefined()
  })
})

describe('registrarAceiteDosTermos', () => {
  const agora = new Date('2026-12-03T12:00:00Z')

  it('grava a versão e o instante do aceite', async () => {
    const { repositorios, tenant, membro } = await cenario()
    await registrarAceiteDosTermos(repositorios.equipe, membro, VERSAO_DOS_TERMOS, agora)
    expect((await repositorios.equipe.buscarPorEmail(tenant, 'dono@casa.com'))?.termosAceitos).toEqual({ versao: VERSAO_DOS_TERMOS, em: agora })
  })

  it('recusa versão antiga com 409, sem gravar', async () => {
    const { repositorios, tenant, membro } = await cenario()
    expect(await codigoDoErro(registrarAceiteDosTermos(repositorios.equipe, membro, '2000-01-01', agora))).toBe('409 TERMOS_DESATUALIZADOS')
    expect((await repositorios.equipe.buscarPorEmail(tenant, 'dono@casa.com'))?.termosAceitos).toBeUndefined()
  })

  it('a sessão só traz pendência com a exigência ligada, e some depois do aceite', async () => {
    const { repositorios, membro } = await cenario()
    expect(paraUsuarioSessaoDto(membro).aceitePendente).toBe(false)
    expect(paraUsuarioSessaoDto(membro, true).aceitePendente).toBe(true)
    await registrarAceiteDosTermos(repositorios.equipe, membro, VERSAO_DOS_TERMOS, agora)
    expect(paraUsuarioSessaoDto({ ...membro, termosAceitos: { versao: VERSAO_DOS_TERMOS, em: agora } }, true).aceitePendente).toBe(false)
  })
})
