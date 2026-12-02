import { useRef, useState } from 'react'
import type { BarbeiroPublicoDto } from '../../../../shared/contracts.ts'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { agendarPelaEquipe, editarAgendamentoDaEquipe } from '@/services/agendaService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'
import { substituirNaLista } from '../servicos/camposDoServico.ts'
import { novaPessoa, paraPedidoDaEquipe, paraPedidoDeEdicao, type CamposDaPessoa, type CamposDoAgendamentoDaEquipe } from './camposDoAgendamentoDaEquipe.ts'

export interface FormularioDeAgendamentoDaEquipe {
  campos: CamposDoAgendamentoDaEquipe
  mudarData: (data: string) => void
  mudarPessoa: (indice: number, parcial: Partial<CamposDaPessoa>) => void
  adicionarPessoa: () => void
  removerPessoa: (indice: number) => void
  envio: EnvioDeFormulario
}

/** Origem do formulário: dia vazio para agendar, ou os campos de um agendamento (com o código) para editar. */
export type OrigemDoFormulario = { data: string; hora?: string } |{ editando: string; campos: CamposDoAgendamentoDaEquipe }

/** Salva o formulário: cria (uma ou mais pessoas) ou, com `editando`, troca o agendamento existente. Devolve o aviso de sucesso. */
async function salvar(origem: OrigemDoFormulario, campos: CamposDoAgendamentoDaEquipe): Promise<string> {
  if ('editando' in origem) {
    await editarAgendamentoDaEquipe(origem.editando, paraPedidoDeEdicao(campos))
    return 'Agendamento atualizado.'
  }
  const { codigos } = await agendarPelaEquipe(paraPedidoDaEquipe(campos))
  return codigos.length === 1 ? 'Agendamento criado.' : `${codigos.length} agendamentos criados.`
}

/** Estado e envio do formulário "Agendar" (o dia e uma linha por pessoa) ou "Editar". `aoConcluir` recarrega a agenda e fecha o modal. */
export function useFormularioDeAgendamentoDaEquipe(origem: OrigemDoFormulario, barbeiros: readonly BarbeiroPublicoDto[], aoConcluir: () => Promise<void>): FormularioDeAgendamentoDaEquipe {
  const proximaChave = useRef(1)
  const [campos, definirCampos] = useState<CamposDoAgendamentoDaEquipe>(() => ('editando' in origem ? origem.campos : { data: origem.data, pessoas: [{ ...novaPessoa(0, barbeiros), hora: origem.hora ?? '' }] }))
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()

  const envio = useEnvioDeFormulario(async () => {
    mostrar('sucesso', await comSessao(() => salvar(origem, campos)))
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
