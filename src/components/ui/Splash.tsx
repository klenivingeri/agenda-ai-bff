/** Tela de abertura enquanto o site carrega: o logo da barbearia pulsando. */
export function Splash() {
  return (
    <div role="status" aria-label="Carregando" className="flex min-h-dvh items-center justify-center bg-background">
      <img src="/api/site/marca/icon-192.png" alt="" className="h-28 w-28 animate-pulse object-contain" />
    </div>
  )
}
