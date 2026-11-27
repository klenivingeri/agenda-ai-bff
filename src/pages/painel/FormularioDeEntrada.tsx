import { useState } from 'react'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { useEnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { useSessao } from '@/sessao/sessaoContext.ts'

/** E-mail e senha da equipe. Em caso de sucesso a sessão muda e a página de login redireciona sozinha. */
export function FormularioDeEntrada() {
  const { entrar } = useSessao()
  const [email, definirEmail] = useState('')
  const [senha, definirSenha] = useState('')
  const { enviar, carregando, erro } = useEnvioDeFormulario(() => entrar({ email, senha }))

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <CampoDeTexto rotulo="E-mail" type="email" autoComplete="username" required value={email} onChange={(e) => definirEmail(e.target.value)} />
      <CampoDeTexto rotulo="Senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => definirSenha(e.target.value)} />
      <MensagemDeErro mensagem={erro} />
      <Button type="submit" carregando={carregando} className="w-full">
        Entrar
      </Button>
    </form>
  )
}
