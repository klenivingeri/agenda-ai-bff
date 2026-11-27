import { useState } from 'react'
import { lerTema, salvarTema, sistemaPrefereEscuro, type Tema } from '@/lib/theme.ts'
import { storage } from '@/services/storageService.ts'

/** Tema atual (claro ou escuro) e a ação de alternar, já gravando a escolha no aparelho. */
export function useTema(): { tema: Tema; alternar: () => void } {
  const [tema, setTema] = useState<Tema>(() => lerTema(storage, sistemaPrefereEscuro()))

  function alternar(): void {
    const proximo: Tema = tema === 'escuro' ? 'claro' : 'escuro'
    salvarTema(proximo, storage)
    setTema(proximo)
  }

  return { tema, alternar }
}
