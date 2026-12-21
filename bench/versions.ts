// Everything the benchmark depends on is pinned here. Change a line, rerun `bun run.ts`.
// npm package versions are pinned in fixtures/*/package.json + bun.lock
export const WC_REPO = 'https://github.com/aozame-io/soroe';
// soroe under test: the checkout this bench/ folder is in. WC_DIR=<checkout> or WC_REF=<commit of
// WC_REPO> (sha256 repo) measure another one (see soroeCheckout in lib/common.ts).
export const WC_REF = process.env['WC_REF'] ?? '';
export const MANTINE_REPO = 'https://github.com/mantinedev/mantine';
export const MANTINE_REF = '9.9.1'; // tag whose *.story.tsx files are used
export const BUN_VERSION = '1.5.0';
export const PLAYWRIGHT_VERSION = '1.63.0';
