import { defineConfig } from 'web-catalog';
import { astro } from 'web-catalog/astro';

// .astro のストーリーと、アイランド（React の部品）のストーリーを 1 つのカタログに並べる
export default defineConfig({
  ...astro({ islands: 'react', root: import.meta.dir }),
  title: 'Acme Docs (Astro)',
});
