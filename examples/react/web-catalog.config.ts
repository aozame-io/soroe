import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Acme UI',
  renderer: 'react',
  stories: ['src/**/*.stories.{ts,tsx}'],
  storySort: { order: ['Introduction', 'Components', ['Button', '*'], '*'] },
  // `lib/__mocks__/analytics.ts` replaces the real module (session is mocked with sb.mock in the preview file).
  mocks: ['./src/lib/analytics.ts'],
});
