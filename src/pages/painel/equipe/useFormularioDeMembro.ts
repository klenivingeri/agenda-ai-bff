import { useState } from 'react'
import type { FolgaDto, FuncionamentoDiaDto, MembroAdminDto } from '../../../../shared/contracts.ts'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { editarMembro, incluirMembro } from '@/services/equipeService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'
import { substituirNaLista } from '../servicos/camposDoServico.ts'
import { camposDoMembro, paraMembroPedido, paraNovoMembroPedido, type CamposDoDia, type CamposDoMembro } from './camposDoMembro.ts'

export interface FormularioDeMembro {
  campos: CamposDoMembro
  mudar: (parcial: Partial<CamposDoMembro>) => void
  mudarDia: (diaSemana: number, parcial: Partial<CamposDoDia>) => void
  mudarFolgas: (folgas: FolgaDto[]) => void
  envio: EnvioDeFormulario
}

/** Estado e envio do formulário de membro. `membro` nulo convida alguém novo. `aoConcluir` recarrega a lista e fecha o modal. */
export function useFormularioDeMembro(membro: MembroAdminDto | null, funcionamento: readonly FuncionamentoDiaDto[], aoConcluir: () => Promise<void>): FormularioDeMembro {
  const [campos, definirCampos] = useState(() => camposDoMembro(membro, funcionamento))
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()

  const envio = useEnvioDeFormulario(async () => {
    if (membro) await comSessao(() => editarMembro(membro.id, paraMembroPedido(campos, funcionamento)))
    else await comSessao(() => incluirMembro(paraNovoMembroPedido(campos, funcionamento)))
    mostrar('sucesso', membro ? 'Membro salvo.' : 'Membro adicionado.')
    await aoConcluir()
  })

  const mudar = (parcial: Partial<CamposDoMembro>) => definirCampos((atuais) => ({ ...atuais, ...parcial }))
  const mudarDia = (diaSemana: number, parcial: Partial<CamposDoDia>) =>
    definirCampos((atuais) => ({ ...atuais, dias: substituirNaLista(atuais.dias, diaSemana, { ...atuais.dias[diaSemana]!, ...parcial }) }))

  return { campos, mudar, mudarDia, mudarFolgas: (folgas) => mudar({ folgas }), envio }
}
