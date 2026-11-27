import type { PerfilClienteDto } from '../../shared/contracts.ts'
import { obterIdDoNavegador } from '@/lib/clienteDoNavegador.ts'
import { clienteApi } from './apiClient.ts'
import { storage } from './storageService.ts'

/** O ID do navegador vai junto: no primeiro login o servidor o troca pelo e-mail e traz os agendamentos para a conta. */
const doNavegador = () => ({ clienteId: obterIdDoNavegador(storage) })

export function buscarPerfil(): Promise<PerfilClienteDto> {
  return clienteApi.chamar<PerfilClienteDto>('/cliente/perfil', doNavegador())
}

export function entrarComGoogle(credencial: string): Promise<PerfilClienteDto> {
  return clienteApi.chamar<PerfilClienteDto>('/cliente/entrar', { metodo: 'POST', corpo: { credencial }, ...doNavegador() })
}

export function sairDaConta(): Promise<{ ok: true }> {
  return clienteApi.chamar<{ ok: true }>('/cliente/sair', { metodo: 'POST', corpo: {}, ...doNavegador() })
}
