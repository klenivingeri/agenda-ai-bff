import type { AvisoDto } from '../../shared/contracts.ts'
import type { StorageService } from '@/services/storageService.ts'

export const CHAVE_AVISO_VISTO = 'app:aviso-visto'

/** Quanto o banner fica na tela antes de sumir sozinho (docs/explore.md, 8.7). */
export const DURACAO_DO_AVISO_MS = 10_000

/** O aviso está ligado, tem mensagem e `agora` cai dentro do período (início e fim são opcionais). */
export function avisoEmVigor(aviso: AvisoDto, agora: Date): boolean {
  if (!aviso.ativo || aviso.mensagem.trim() === '') return false
  const instante = agora.getTime()
  if (aviso.inicio !== null && instante < Date.parse(aviso.inicio)) return false
  return aviso.fim === null || instante < Date.parse(aviso.fim)
}

/** Guarda a mensagem vista, não só um "sim": mensagem nova volta a aparecer na mesma sessão. */
export function jaViuAviso(sessao: StorageService, mensagem: string): boolean {
  return sessao.ler(CHAVE_AVISO_VISTO) === mensagem
}

export function marcarAvisoVisto(sessao: StorageService, mensagem: string): void {
  sessao.gravar(CHAVE_AVISO_VISTO, mensagem)
}
