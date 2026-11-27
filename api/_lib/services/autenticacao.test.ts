import { describe, expect, it } from 'vitest'
import { ErroHttp } from '../http/ErroHttp.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { abrirSessao, alterarCorDoPainel, alterarSenha, entrar, exigirAcessoAPagina, membroDaSessao } from './autenticacao.ts'
import { criarAdmin, criarTenant } from './provisionamento.ts'
import { conferirSenha } from './senha.ts'

const SEGREDO = 's'.repeat(32)
const SENHA = 'senha-longa-1'

async function cenario() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com', senha: SENHA })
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

describe('entrar', () => {
  it('aceita a credencial certa, mesmo com caixa e espaços no e-mail', async () => {
    const { repositorios, tenant } = await cenario()
    expect((await entrar(repositorios.equipe, tenant, ' DONO@casa.com ', SENHA)).nome).toBe('Dono')
  })

  it('dá a mesma resposta para e-mail inexistente, senha errada e e-mail malformado', async () => {
    const { repositorios, tenant } = await cenario()
    for (const [email, senha] of [['ninguem@casa.com', SENHA], ['dono@casa.com', 'errada-123'], ['sem-arroba', SENHA]] as const) {
      expect(await codigoDoErro(entrar(repositorios.equipe, tenant, email, senha))).toBe('401 CREDENCIAIS_INVALIDAS')
    }
  })

  it('recusa membro desativado e login em outro tenant', async () => {
    const { repositorios, tenant, membro } = await cenario()
    expect(await codigoDoErro(entrar(repositorios.equipe, 'outro-tenant', 'dono@casa.com', SENHA))).toBe('401 CREDENCIAIS_INVALIDAS')
    membro.ativo = false
    expect(await codigoDoErro(entrar(repositorios.equipe, tenant, 'dono@casa.com', SENHA))).toBe('401 CREDENCIAIS_INVALIDAS')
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

describe('alterarSenha', () => {
  it('troca a senha com a atual correta', async () => {
    const { repositorios, membro } = await cenario()
    await alterarSenha(repositorios.equipe, membro, SENHA, 'outra-senha-9')
    expect(await conferirSenha('outra-senha-9', membro.senhaHash)).toBe(true)
  })

  it('recusa senha atual errada e nova senha curta, sem trocar nada', async () => {
    const { repositorios, membro } = await cenario()
    expect(await codigoDoErro(alterarSenha(repositorios.equipe, membro, 'errada-123', 'outra-senha-9'))).toBe('403 SENHA_ATUAL_INCORRETA')
    expect(await codigoDoErro(alterarSenha(repositorios.equipe, membro, SENHA, 'curta'))).toBe('400 SENHA_FRACA')
    expect(await conferirSenha(SENHA, membro.senhaHash)).toBe(true)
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
