import { useRef, useState } from 'react'
import type { BarbeiroPublicoDto } from '../../../../shared/contracts.ts'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { agendarPelaEquipe } from '@/services/agendaService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'
import { substituirNaLista } from '../servicos/camposDoServico.ts'
import { novaPessoa, paraPedidoDaEquipe, type CamposDaPessoa, type CamposDoAgendamentoDaEquipe } from './camposDoAgendamentoDaEquipe.ts'

export interface FormularioDeAgendamentoDaEquipe {
  campos: CamposDoAgendamentoDaEquipe
  mudarData: (data: string) => void
  mudarPessoa: (indice: number, parcial: Partial<CamposDaPessoa>) => void
  adicionarPessoa: () => void
  removerPessoa: (indice: number) => void
  envio: EnvioDeFormulario
}

/** Estado e envio do formulário "Agendar": o dia e uma linha por pessoa. `aoConcluir` recarrega a agenda e fecha o modal. */
export function useFormularioDeAgendamentoDaEquipe(data: string, barbeiros: readonly BarbeiroPublicoDto[], aoConcluir: () => Promise<void>): FormularioDeAgendamentoDaEquipe {
  const proximaChave = useRef(1)
  const [campos, definirCampos] = useState<CamposDoAgendamentoDaEquipe>(() => ({ data, pessoas: [novaPessoa(0, barbeiros)] }))
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()

  const envio = useEnvioDeFormulario(async () => {
    const { codigos } = await comSessao(() => agendarPelaEquipe(paraPedidoDaEquipe(campos)))
    mostrar('sucesso', codigos.length === 1 ? 'Agendamento criado.' : `${codigos.length} agendamentos criados.`)
    await aoConcluir()
  })

  const adicionarPessoa = () => {
    const chave = proximaChave.current++
    definirCampos((atuais) => ({ ...atuais, pessoas: [...atuais.pessoas, novaPessoa(chave, barbeiros, atuais.pessoas.at(-1))] }))
  }
  const mudarPessoa = (indice: number, parcial: Partial<CamposDaPessoa>) =>
    definirCampos((atuais) => ({ ...atuais, pessoas: substituirNaLista(atuais.pessoas, indice, { ...atuais.pessoas[indice]!, ...parcial }) }))
  const removerPessoa = (indice: number) => definirCampos((atuais) => ({ ...atuais, pessoas: atuais.pessoas.filter((_, posicao) => posicao !== indice) }))

  return { campos, mudarData: (novaData) => definirCampos((atuais) => ({ ...atuais, data: novaData })), mudarPessoa, adicionarPessoa, removerPessoa, envio }
}
