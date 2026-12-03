import { useState } from 'react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { Button } from '@/components/ui/Button.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { normalizarTelefone } from '@/lib/telefone.ts'
import { criarCliente } from '@/services/clientesService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

interface BotaoCadastrarClienteProps {
  nome: string
  /** Como está no formulário (com máscara ou vazio): é o telefone do cadastro. */
  telefone: string
  /** Recebe o cliente recém-cadastrado: o agendamento passa a usar o cadastro dele. */
  aoCadastrar: (cliente: ClientePainelDto) => void
}

function useCadastrarAgora({ nome, telefone, aoCadastrar }: BotaoCadastrarClienteProps) {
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

/**
 * Botão "Cadastrar cliente" para nome/telefone que não estão na lista de clientes: na frente do campo Nome, na altura do input
 * (o pai alinha pela base). Cadastra com o telefone digitado para já agendar nele; o erro flutua embaixo do botão.
 */
export function BotaoCadastrarCliente(props: BotaoCadastrarClienteProps) {
  const { erro, carregando, cadastrar } = useCadastrarAgora(props)
  return (
    <div className="relative w-28 flex-none">
      <Button type="button" variante="primario" carregando={carregando} className="w-full leading-tight" onClick={() => void cadastrar()}>
        <span>
          Cadastrar
          <br />
          cliente
        </span>
      </Button>
      <div className="absolute right-0 top-full z-10 mt-1 w-56">
        <MensagemDeErro mensagem={erro} />
      </div>
    </div>
  )
}
