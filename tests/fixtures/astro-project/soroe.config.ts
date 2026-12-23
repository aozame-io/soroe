import { defineConfig } from '@soroe/soroe';
import { astro } from '@soroe/soroe/astro';

export default defineConfig({
  ...astro({ islands: 'react', root: import.meta.dir }),
  title: 'Astro project',
});
