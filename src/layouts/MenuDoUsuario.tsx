import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { ROTULO_DO_PAPEL } from '@/lib/papeis.ts'
import { useSessao, useUsuarioLogado } from '@/sessao/sessaoContext.ts'

/** Nome e papel de quem está logado, com o botão de sair e, à direita dele, a versão do app. Ao sair, o porteiro leva ao login. */
export function MenuDoUsuario() {
  const usuario = useUsuarioLogado()
  const { sair } = useSessao()

  return (
    <div className="flex items-center gap-2">
      <p className="hidden text-right text-sm leading-tight sm:block">
        <span className="block font-medium text-text-default">{usuario.nome}</span>
        <span className="block text-xs text-neutro-500">{ROTULO_DO_PAPEL[usuario.papel]}</span>
      </p>
      <Button variante="fantasma" tamanho="icone" aria-label="Sair" title="Sair" onClick={() => void sair()}>
        <LogOut aria-hidden="true" className="h-5 w-5" />
      </Button>
      <span className="text-xs text-neutro-500" title="Versão do app">v{__APP_VERSION__}</span>
    </div>
  )
}
