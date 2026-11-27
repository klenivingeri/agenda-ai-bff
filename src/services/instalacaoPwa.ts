import { useSyncExternalStore } from 'react'
import { FORCAR_AVISOS } from '@/lib/avisosForcados.ts'
import { conviteFoiDispensado, decidirConvite, dispensarConvite, ehIos, type ConviteDeInstalacao } from '@/lib/instalacao.ts'
import { storage } from './storageService.ts'

/** Evento não padronizado (Chromium): não existe no `lib.dom`, então declaramos só o que usamos. */
interface EventoDeInstalacao extends Event {
  prompt(): Promise<unknown>
}

type SafariComStandalone = Navigator & { standalone?: boolean }

let eventoGuardado: EventoDeInstalacao | null = null
let dispensado = conviteFoiDispensado(storage)
let jaInstalado = false
let instantaneo: ConviteDeInstalacao = 'nenhum'
const ouvintes = new Set<() => void>()

const estaEmModoApp = (): boolean => window.matchMedia('(display-mode: standalone)').matches || (navigator as SafariComStandalone).standalone === true

function calcular(): ConviteDeInstalacao {
  if (FORCAR_AVISOS) return 'nativo'
  const entrada = { jaInstalado: jaInstalado || estaEmModoApp(), dialogoNativoDisponivel: eventoGuardado !== null, dispensado }
  return decidirConvite(entrada, ehIos(navigator.userAgent, navigator.maxTouchPoints))
}

/** `useSyncExternalStore` pede um instantâneo estável: recalculamos só quando algo muda e avisamos quem assinou. */
function atualizar(): void {
  instantaneo = calcular()
  ouvintes.forEach((ouvinte) => ouvinte())
}

/**
 * Começa a escutar o navegador. Precisa rodar no início do app: o `beforeinstallprompt` dispara uma vez só,
 * possivelmente antes de a tela do convite existir, e por isso o guardamos aqui.
 */
export function escutarInstalacao(): void {
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault()
    eventoGuardado = evento as EventoDeInstalacao
    atualizar()
  })
  window.addEventListener('appinstalled', () => {
    jaInstalado = true
    eventoGuardado = null
    atualizar()
  })
  atualizar()
}

export function dispensar(): void {
  dispensado = true
  dispensarConvite(storage)
  atualizar()
}

/** Abre o diálogo do navegador. O evento só vale uma vez, então o convite nativo termina aqui, aceito ou não. */
export async function instalar(): Promise<void> {
  const evento = eventoGuardado
  if (!evento) return
  eventoGuardado = null
  await evento.prompt()
  atualizar()
}

function assinar(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

export function useConviteDeInstalacao(): ConviteDeInstalacao {
  return useSyncExternalStore(assinar, () => instantaneo)
}
