import { defineConfig } from '@soroe/soroe';
import { astro } from '@soroe/soroe/astro';

// .astro のストーリーと、アイランド（React の部品）のストーリーを 1 つのカタログに並べる
export default defineConfig({
  ...astro({ islands: 'react', root: import.meta.dirname }),
  title: 'Sample Docs (Astro)',
});
