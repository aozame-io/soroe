# Results dce0238

- soroe: dce0238 / Bun 1.5.0 / Node v22.23.5 / 4 CPUs / 2026-12-21T16:00Z
- build: median of 5 cold rounds (tools take turns, one warm-up round not counted); dev: median of 3 cold starts, HMR median of 3 saves each
- (×n) = time relative to soroe for the same framework

## React

| tool      | rendered | build          | output | dev: first story | HMR    | npm install (cold) | bun install (cold) | + packages | + node_modules |
| --------- | -------- | -------------- | ------ | ---------------- | ------ | ------------------ | ------------------ | ---------- | -------------- |
| soroe     | 45/45    | 0.18 s (×1.0)  | 1.2 MB | 0.66 s (×1.0)    | 17 ms  | 7.32 s             | 0.57 s             | 1          | 2.8 MB         |
| storybook | 45/45    | 4.43 s (×24.4) | 7.6 MB | 4.22 s (×6.4)    | 120 ms | 14.95 s            | 0.79 s             | 41         | 106.4 MB       |
| ladle     | 45/45    | 4.07 s (×22.4) | 0.9 MB | 2.38 s (×3.6)    | 34 ms  | 18.07 s            | 0.93 s             | 361        | 58.0 MB        |
| storylite | 45/45    | 1.36 s (×7.5)  | 1.4 MB | 1.55 s (×2.3)    | 277 ms | 10.72 s            | 1.01 s             | 51         | 47.6 MB        |
| openstory | 45/45    | 2.42 s (×13.3) | 3.4 MB | 1.73 s (×2.6)    | 52 ms  | 12.44 s            | 0.72 s             | 84         | 42.1 MB        |

Baseline (react + react-dom + msw only): npm 5.00 s, bun 0.70 s, 57 packages, 27.6 MB.

## Vue

| tool          | rendered | build         | output  | dev: first story | HMR   | npm install (cold) | bun install (cold) | + packages | + node_modules |
| ------------- | -------- | ------------- | ------- | ---------------- | ----- | ------------------ | ------------------ | ---------- | -------------- |
| soroe-vue     | 45/45    | 0.68 s (×1.0) | 1.2 MB  | 0.94 s (×1.0)    | 31 ms | 9.68 s             | 0.53 s             | 1          | 2.8 MB         |
| storybook-vue | 45/45    | 6.26 s (×9.2) | 7.6 MB  | 3.92 s (×4.2)    | 63 ms | 17.95 s            | 0.94 s             | 116        | 120.3 MB       |
| histoire      | 45/45    | 5.38 s (×7.9) | 16.1 MB | 6.66 s (×7.1)    | 58 ms | 27.22 s            | 0.95 s             | 276        | 161.6 MB       |

Baseline (vue + msw only): npm 5.35 s, bun 0.58 s, 76 packages, 36.8 MB.
