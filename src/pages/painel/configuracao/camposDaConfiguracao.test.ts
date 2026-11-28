import { describe, expect, it } from 'vitest'
import type { ConfiguracaoAdminDto } from '../../../../shared/contracts.ts'
import { FUNCIONAMENTO_PADRAO } from '../../../../shared/funcionamento.ts'
import { camposDaConfiguracao, campoLocalParaIso, isoParaCampoLocal, lerInteiroDigitado, paraConfiguracaoPedido, soDigitos } from './camposDaConfiguracao.ts'

const configuracao: ConfiguracaoAdminDto = {
  aparencia: { subtitulo: 'Barbearia Casa', corPrincipal: '#F97316' },
  aviso: { ativo: true, mensagem: 'Fechado', tipo: 'ALERTA', inicio: '2026-12-24T12:00:00.000Z', fim: null },
  estiloHorarios: 'COMPACTO',
  grade: 30,
  intervaloAtendimentoMin: 15,
  modoAgenda: 'SEQUENTIAL',
  janelaSequencia: 3,
  modoConfirmacao: 'MANUAL',
  clienteEscolheBarbeiro: false,
  exigeLoginParaAgendar: true,
  diasParaAgendar: 14,
  limiteAgendamentosAtivos: 2,
  whatsappBarbearia: '5511999998888',
  enderecoBarbearia: 'Rua das Flores, 123',
  prazoLiberacaoMin: 60,
  notificacoes: 'TODOS',
  funcionamento: [...FUNCIONAMENTO_PADRAO],
  fusoHorario: 'America/Sao_Paulo',
}

describe('configuração: formulário', () => {
  it('ida e volta mantém os valores e deixa o fuso de fora do pedido', () => {
    const pedido = paraConfiguracaoPedido(camposDaConfiguracao(configuracao))
    expect(pedido).toEqual({ ...configuracao, fusoHorario: undefined })
    expect(pedido).not.toHaveProperty('fusoHorario')
  })

  it('data local e ISO se convertem sem perder o instante', () => {
    const campo = isoParaCampoLocal('2026-12-24T12:00:00.000Z')
    expect(campo).toMatch(/^2026-12-24T\d{2}:00$/)
    expect(campoLocalParaIso(campo, 'Início')).toBe('2026-12-24T12:00:00.000Z')
    expect(isoParaCampoLocal(null)).toBe('')
    expect(campoLocalParaIso('', 'Início')).toBeNull()
  })

  it('aponta o campo com problema', () => {
    const base = camposDaConfiguracao(configuracao)
    expect(() => paraConfiguracaoPedido({ ...base, avisoMensagem: '  ' })).toThrow(/Aviso: escreva a mensagem/)
    expect(() => paraConfiguracaoPedido({ ...base, avisoFim: '2020-01-01T10:00' })).toThrow(/fim precisa ser depois/)
    expect(() => paraConfiguracaoPedido({ ...base, janelaSequencia: '0' })).toThrow(/Janela do modo Sequência/)
    expect(() => paraConfiguracaoPedido({ ...base, whatsappBarbearia: '123' })).toThrow(/WhatsApp/)
    expect(() => paraConfiguracaoPedido({ ...base, grade: '20' })).toThrow(/Grade/)
    const fechaAntes = base.funcionamento.map((dia, i) => (i === 1 ? { ...dia, inicio: '18:00', fim: '09:00' } : dia))
    expect(() => paraConfiguracaoPedido({ ...base, funcionamento: fechaAntes })).toThrow(/Segunda: a barbearia/)
  })

  it('limpa a máscara do WhatsApp e aceita vazio', () => {
    const base = camposDaConfiguracao(configuracao)
    expect(soDigitos('+55 (11) 99999-8888')).toBe('5511999998888')
    expect(paraConfiguracaoPedido({ ...base, whatsappBarbearia: '+55 (11) 99999-8888' }).whatsappBarbearia).toBe('5511999998888')
    expect(paraConfiguracaoPedido({ ...base, whatsappBarbearia: '' }).whatsappBarbearia).toBe('')
  })

  it('rejeita inteiro fora da faixa ou fracionado', () => {
    expect(lerInteiroDigitado('15', 'X', 0, 120)).toBe(15)
    expect(() => lerInteiroDigitado('7,5', 'X', 0, 120)).toThrow(/recebido: "7,5"/)
    expect(() => lerInteiroDigitado('121', 'X', 0, 120)).toThrow(/de 0 a 120/)
  })
})
