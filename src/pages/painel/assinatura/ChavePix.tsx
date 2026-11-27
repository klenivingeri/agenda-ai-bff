import { Copy } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { useToast } from '@/components/ui/toastContext.ts'

/** Plano B para quando `navigator.clipboard` não existe (página fora de HTTPS/localhost, ex.: acesso pelo IP da rede). */
function copiarPorTextarea(texto: string): boolean {
  const campo = document.createElement('textarea')
  campo.value = texto
  campo.style.position = 'fixed'
  campo.style.opacity = '0'
  document.body.appendChild(campo)
  campo.select()
  try {
    return document.execCommand('copy')
  } finally {
    campo.remove()
  }
}

async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch {
    // cai no plano B
  }
  return copiarPorTextarea(texto)
}

/** Copia a chave e avisa o resultado; se tudo falhar, o usuário ainda pode selecionar o texto. */
function useCopiarChave(chave: string): () => void {
  const toast = useToast()
  return () => {
    void copiarTexto(chave).then((ok) =>
      ok
        ? toast.mostrar('sucesso', 'Chave Pix copiada.')
        : toast.mostrar('erro', 'Não consegui copiar. Selecione a chave e copie manualmente.'),
    )
  }
}

/** Chave Pix do dono para pagar a assinatura, com botão de copiar. Sem chave cadastrada, avisa em vez de mostrar um campo vazio. */
export function ChavePix({ chave }: { chave: string }) {
  const copiar = useCopiarChave(chave)

  return (
    <Card>
      <h2 className="font-semibold uppercase tracking-wide">Pagamento por Pix</h2>
      {chave ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="select-all break-all font-mono text-sm">{chave}</p>
          <Button variante="secundario" onClick={copiar}>
            <Copy aria-hidden="true" className="h-4 w-4" /> Copiar
          </Button>
        </div>
      ) : (
        <p className="mt-2 text-sm text-neutro-500">A chave Pix ainda não foi cadastrada. Fale com o suporte.</p>
      )}
    </Card>
  )
}
