/** Vollständige öffentliche Adresse einer Seite, inklusive Unterordner. */
export const adresse = (pfad: string, site: URL | undefined) =>
  new URL(import.meta.env.BASE_URL.replace(/\/$/, '') + pfad, site).href;
