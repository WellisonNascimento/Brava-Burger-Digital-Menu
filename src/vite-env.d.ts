/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WHATSAPP_NUMBER?: string;
  readonly VITE_STORE_NAME?: string;
  readonly VITE_STORE_CITY?: string;
  readonly VITE_STORE_ADDRESS?: string;
  readonly VITE_STORE_HOURS?: string;
  readonly VITE_DELIVERY_FEE?: string;
  readonly VITE_MIN_ORDER_DELIVERY?: string;
  readonly VITE_API_ORDERS_ENDPOINT?: string;
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}