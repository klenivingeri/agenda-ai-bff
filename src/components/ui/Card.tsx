import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn.ts'

export function Card({ className, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-xl bg-bg-component p-4 shadow-sm ring-1 ring-neutro-200', className)} {...resto} />
}
