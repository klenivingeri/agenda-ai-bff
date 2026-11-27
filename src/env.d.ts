interface ImportMetaEnv {
  /** Só para `npm run dev`: tenant usado em `localhost`, onde o host não identifica a barbearia. Em produção é ignorado: o host decide. */
  readonly VITE_TENANT_ID?: string
  /** Só para `npm run dev`: com `1`, mostra os convites de instalar o app e de ativar notificações mesmo sem o navegador oferecer (para ver o layout). Em produção é ignorado. */
  readonly VITE_FORCAR_CONVITE_INSTALAR?: string
}
