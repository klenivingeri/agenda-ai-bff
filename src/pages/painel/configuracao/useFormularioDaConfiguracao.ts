import { useState } from 'react'
import type { ConfiguracaoAdminDto } from '../../../../shared/contracts.ts'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { salvarConfiguracao } from '@/services/configuracaoService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'
import { camposDaConfiguracao, paraConfiguracaoPedido, type CamposDaConfiguracao } from './camposDaConfiguracao.ts'

/** O que cada aba recebe: os campos e como mudar alguns deles. */
export interface PropsDaAba {
  campos: CamposDaConfiguracao
  mudar: (parcial: Partial<CamposDaConfiguracao>) => void
}

export interface FormularioDaConfiguracao extends PropsDaAba {
  envio: EnvioDeFormulario
}

/**
 * Estado e envio do formulário de configuração. Um só formulário para as quatro abas: trocar de aba não perde
 * o que foi digitado. Depois de salvar, os campos voltam do que o servidor gravou (ex.: WhatsApp já sem máscara).
 */
export function useFormularioDaConfiguracao(configuracao: ConfiguracaoAdminDto): FormularioDaConfiguracao {
  const [campos, definirCampos] = useState(() => camposDaConfiguracao(configuracao))
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()

  const envio = useEnvioDeFormulario(async () => {
    const pedido = paraConfiguracaoPedido(campos)
    const salva = await comSessao(() => salvarConfiguracao(pedido))
    definirCampos(camposDaConfiguracao(salva))
    mostrar('sucesso', 'Configuração salva.')
  })

  return { campos, mudar: (parcial) => definirCampos((atuais) => ({ ...atuais, ...parcial })), envio }
}
