import { useState } from 'react'
import { buscarEnderecoPorCep, formatarCep, soDigitosDoCep, type PartesDoEndereco } from '@/lib/cep.ts'

/** Resultado da consulta para a tela: as partes do endereço, ou a mensagem de erro. Nunca lança. */
async function consultar(cep: string): Promise<{ partes?: PartesDoEndereco; erro?: string }> {
  try {
    const partes = await buscarEnderecoPorCep(cep)
    return partes ? { partes } : { erro: 'CEP não encontrado. Digite o endereço manualmente.' }
  } catch (falha) {
    return { erro: falha instanceof Error ? falha.message : 'Não foi possível consultar o CEP.' }
  }
}

/** Busca o endereço quando o CEP chega a 8 dígitos e entrega as partes por `aoEncontrar`. Falha vira `erro` na tela. */
export function useBuscaDeCep(aoEncontrar: (partes: PartesDoEndereco) => void) {
  const [cep, definirCep] = useState('')
  const [erro, definirErro] = useState<string | undefined>()
  const [buscando, definirBuscando] = useState(false)

  const digitar = async (texto: string): Promise<void> => {
    definirCep(formatarCep(texto))
    definirErro(undefined)
    if (soDigitosDoCep(texto).length !== 8) return
    definirBuscando(true)
    const resultado = await consultar(texto)
    definirBuscando(false)
    if (resultado.partes) aoEncontrar(resultado.partes)
    definirErro(resultado.erro)
  }

  return { cep, erro, buscando, digitar: (texto: string) => void digitar(texto) }
}
