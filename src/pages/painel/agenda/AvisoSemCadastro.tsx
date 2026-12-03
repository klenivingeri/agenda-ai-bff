import { useState } from 'react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { Button } from '@/components/ui/Button.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { normalizarTelefone } from '@/lib/telefone.ts'
import { criarCliente } from '@/services/clientesService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

interface AvisoSemCadastroProps {
  nome: string
  /** Como está no formulário (com máscara ou vazio): é o telefone do cadastro. */
  telefone: string
  /** Recebe o cliente recém-cadastrado: o agendamento passa a usar o cadastro dele. */
  aoCadastrar: (cliente: ClientePainelDto) => void
}

function useCadastrarAgora({ nome, telefone, aoCadastrar }: AvisoSemCadastroProps) {
  const comSessao = useComSessaoVencida()
  const [erro, definirErro] = useState<string | null>(null)
  const [carregando, definirCarregando] = useState(false)

  const cadastrar = async (): Promise<void> => {
    const digitos = normalizarTelefone(telefone)
    if (digitos === null) return definirErro('Informe o telefone com DDD, como (11) 99999-8888, para cadastrar o cliente.')
    definirErro(null)
    definirCarregando(true)
    try {
      aoCadastrar(await comSessao(() => criarCliente({ nome, telefone: digitos, email: '' })))
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível cadastrar o cliente.')
    }
    definirCarregando(false)
  }
  return { erro, carregando, cadastrar }
}

/** Nome que não está na lista de clientes: diz que não há cadastro e oferece cadastrar agora (com o telefone digitado) para já agendar nele. */
export function AvisoSemCadastro(props: AvisoSemCadastroProps) {
  const { erro, carregando, cadastrar } = useCadastrarAgora(props)
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-neutro-100 px-3 py-2 text-sm text-neutro-600">
      <p>Este cliente ainda não tem cadastro. Quer cadastrar na lista de clientes?</p>
      <MensagemDeErro mensagem={erro} />
      <Button type="button" variante="secundario" carregando={carregando} onClick={() => void cadastrar()}>
        Cadastrar cliente
      </Button>
    </div>
  )
}
