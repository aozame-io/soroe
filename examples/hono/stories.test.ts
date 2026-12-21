/**
 * Every story of this catalog as a bun test: renders it, runs `play` and the a11y check.
 * Run with `bun test` in this folder (`mise run test:examples`).
 */
import { testAllStories } from '@soroe/soroe/bun-test';

await testAllStories();
