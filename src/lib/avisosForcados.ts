/**
 * Só em dev: com `VITE_FORCAR_CONVITE_INSTALAR=1`, os convites de instalar o app e de ativar notificações aparecem mesmo sem
 * service worker, HTTPS ou evento do navegador (para ver o layout). Os botões não fazem a ação real, mas o "X" do convite de notificações fecha de verdade (para voltar a vê-lo, limpe o localStorage). Em produção é ignorado.
 */
export const FORCAR_AVISOS: boolean = import.meta.env.DEV && import.meta.env.VITE_FORCAR_CONVITE_INSTALAR === '1'
