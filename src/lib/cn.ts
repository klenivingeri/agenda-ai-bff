import { clsx, type ClassValue } from 'clsx'

/** Junta classes condicionais numa string só. Variações de componente vêm de props, não de classes duplicadas. */
export function cn(...entradas: ClassValue[]): string {
  return clsx(entradas)
}
