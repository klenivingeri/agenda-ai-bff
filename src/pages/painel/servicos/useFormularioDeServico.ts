import { useState } from 'react'
import type { ServicoAdminDto } from '../../../../shared/contracts.ts'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { editarServico, incluirServico } from '@/services/catalogoService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'
import { camposDoServico, paraServicoPedido, type CamposDoServico } from './camposDoServico.ts'

export interface FormularioDeServico {
  campos: CamposDoServico
  mudar: (parcial: Partial<CamposDoServico>) => void
  envio: EnvioDeFormulario
}

/** Estado e envio do formulário de serviço. `aoConcluir` roda depois de salvar (recarrega a lista e fecha o modal). */
export function useFormularioDeServico(servico: ServicoAdminDto | null, categoriaPadraoId: string, aoConcluir: () => Promise<void>): FormularioDeServico {
  const [campos, definirCampos] = useState(() => camposDoServico(servico, categoriaPadraoId))
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()

  const envio = useEnvioDeFormulario(async () => {
    const pedido = paraServicoPedido(campos)
    await comSessao(() => (servico ? editarServico(servico.id, pedido) : incluirServico(pedido)))
    mostrar('sucesso', servico ? 'Serviço salvo.' : 'Serviço criado.')
    await aoConcluir()
  })

  return { campos, mudar: (parcial) => definirCampos((atuais) => ({ ...atuais, ...parcial })), envio }
}
