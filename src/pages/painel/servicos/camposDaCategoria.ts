import type { CategoriaAdminDto, CategoriaPedidoDto } from '../../../../shared/contracts.ts'

/** O que o formulário guarda: subcategorias num só campo de texto, separadas por vírgula. */
export interface CamposDaCategoria {
  nome: string
  subcategorias: string
  ativa: boolean
}

export function camposDaCategoria(categoria: CategoriaAdminDto | null): CamposDaCategoria {
  return {
    nome: categoria?.nome ?? '',
    subcategorias: categoria?.subcategorias.join(', ') ?? '',
    ativa: categoria?.ativa ?? true,
  }
}

/** Confere o básico para dar resposta imediata; o BFF valida tudo de novo (limites, repetidos). */
export function paraCategoriaPedido(campos: CamposDaCategoria): CategoriaPedidoDto {
  const nome = campos.nome.trim()
  if (!nome) throw new Error('Informe o nome da categoria.')
  const subcategorias = campos.subcategorias
    .split(',')
    .map((texto) => texto.trim())
    .filter((texto) => texto.length > 0)
  return { nome, subcategorias, ativa: campos.ativa }
}
