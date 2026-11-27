/** Erro de formulário, ligado ao leitor de tela (`role="alert"`). Não renderiza nada sem mensagem. */
export function MensagemDeErro({ mensagem }: { mensagem: string | null }) {
  if (!mensagem) return null
  return (
    <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
      {mensagem}
    </p>
  )
}
