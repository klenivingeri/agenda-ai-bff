import { SENHA_MINIMA } from '../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { useTrocaDeSenha, type CamposDeSenha } from './useTrocaDeSenha.ts'

interface DescricaoDoCampo {
  nome: keyof CamposDeSenha
  rotulo: string
  autoComplete: 'current-password' | 'new-password'
  dica?: string
}

const CAMPOS: readonly DescricaoDoCampo[] = [
  { nome: 'senhaAtual', rotulo: 'Senha atual', autoComplete: 'current-password' },
  { nome: 'novaSenha', rotulo: 'Nova senha', autoComplete: 'new-password', dica: `Ao menos ${SENHA_MINIMA} caracteres.` },
  { nome: 'confirmacao', rotulo: 'Confirmar nova senha', autoComplete: 'new-password' },
]

/** Troca a senha de quem está logado, exigindo a senha atual. */
export function FormularioTrocaDeSenha() {
  const { campos, definirCampo, envio } = useTrocaDeSenha()

  return (
    <form onSubmit={envio.enviar} className="space-y-4" noValidate>
      {CAMPOS.map(({ nome, rotulo, autoComplete, dica }) => (
        <CampoDeTexto key={nome} rotulo={rotulo} dica={dica} type="password" autoComplete={autoComplete} required value={campos[nome]} onChange={(e) => definirCampo(nome, e.target.value)} />
      ))}
      <MensagemDeErro mensagem={envio.erro} />
      <Button type="submit" carregando={envio.carregando}>
        Alterar senha
      </Button>
    </form>
  )
}
