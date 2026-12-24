/** 読み上げの試験が開くカタログと、そのポート（E2E の 62xx・63xx と重ならない 64xx）。 */
export const SR_CATALOGS = ['react', 'ui'] as const;
export type SrCatalog = (typeof SR_CATALOGS)[number];

export const SR_PORTS: Record<SrCatalog, number> = { react: 6410, ui: 6415 };

export function srUrl(catalog: SrCatalog): string {
  return `http://localhost:${String(SR_PORTS[catalog])}`;
}
