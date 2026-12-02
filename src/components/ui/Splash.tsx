import { useState } from 'react'

/**
 * Tela de abertura enquanto o site carrega: o logo da barbearia pulsando. O logo só aparece (e só pulsa) depois de carregado,
 * para não surgir um quadrado vazio ou cortado; o `preload` do index.html costuma deixá-lo pronto antes de o React subir.
 */
export function Splash() {
  const [carregada, definirCarregada] = useState(false)
  return (
    <div role="status" aria-label="Carregando" className="flex min-h-dvh items-center justify-center bg-background">
      <img
        src="/api/site/marca/icon-192.png"
        alt=""
        width={112}
        height={112}
        ref={(img) => { if (img?.complete && img.naturalWidth > 0) definirCarregada(true) }}
        onLoad={() => definirCarregada(true)}
        className={`h-28 w-28 rounded-2xl object-contain transition-opacity duration-200 ${carregada ? 'animate-pulse opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
