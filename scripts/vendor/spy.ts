/**
 * Entry of vendor/spy.js (scripts/vendor.ts): Vitest's spies alone, for `fn()` of `web-catalog`
 * and the framework / module mocks, which the preview loads without the rest of
 * `web-catalog/test`. It shares one copy of @vitest/spy with vendor/testing.js (a common chunk).
 */
// oxlint-disable-next-line import/export -- CommonJS 風の型定義から名前を数えられないだけで、実際は名前つきで出している
export * from '@vitest/spy';
