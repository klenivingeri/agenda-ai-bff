/** Versão do app (package.json), injetada pelo Vite no build. */
declare const __APP_VERSION__: string

interface ImportMetaEnv {
  /** Só para `npm run dev`: tenant usado em `localhost`, onde o host não identifica a barbearia. Em produção é ignorado: o host decide. */
  readonly VITE_TENANT_ID?: string
  /** Só para `npm run dev`: com `1`, mostra os convites de instalar o app e de ativar notificações mesmo sem o navegador oferecer (para ver o layout). Em produção é ignorado. */
  readonly VITE_FORCAR_CONVITE_INSTALAR?: string
  /** Só para `npm run dev`: com `1`, o login do painel pede só o e-mail (sem Google), para abrir pelo IP da rede. Exige `LOGIN_DEV=1` no backend. Em produção é ignorado. */
  readonly VITE_LOGIN_DEV?: string
}
