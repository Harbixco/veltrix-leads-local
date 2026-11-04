/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_APP_NAME: string;
  readonly VITE_COMPANY_NAME: string;
  readonly VITE_COMPANY_WEBSITE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
