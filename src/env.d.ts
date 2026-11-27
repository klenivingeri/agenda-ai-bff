interface ImportMetaEnv {
  /** Só para `npm run dev`: tenant usado em `localhost`, onde o host não identifica a barbearia. Em produção é ignorado: o host decide. */
  readonly VITE_TENANT_ID?: string
}
