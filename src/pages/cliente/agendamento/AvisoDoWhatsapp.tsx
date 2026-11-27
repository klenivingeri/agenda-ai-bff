import { IconeWhatsapp } from '@/components/IconeWhatsapp.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { classesDoBotao } from '@/components/ui/Button.tsx'

/** Primeira vez do cliente: pede a mensagem no WhatsApp para agilizar a confirmação (docs/explore.md, 2.6). É um botão, nunca um redirecionamento. */
export function AvisoDoWhatsapp({ link }: { link: string | null }) {
  return (
    <Card className="space-y-3 bg-brand-default/10 ring-brand-default/30">
      <p className="text-sm text-text-default">Primeira vez por aqui, pra agilizar a confirmação do seu agendamento, por favor enviar a msg no WhatsApp.</p>
      {link && (
        <a href={link} target="_blank" rel="noreferrer" className={classesDoBotao('secundario', 'normal', 'w-full')}>
          <IconeWhatsapp />
          Falar no WhatsApp
        </a>
      )}
    </Card>
  )
}
