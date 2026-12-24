/** Texts for the stories of `DiffViewer`. */
import { BUTTON } from './sampleCode';

/** `BUTTON` after somebody made the button say that it failed. */
export const AFTER = BUTTON.replace(
  "'idle' | 'saving' | 'saved'",
  "'idle' | 'saving' | 'saved' | 'failed'",
)
  .replace(
    "    await onSave();\n    setState('saved');\n",
    "    try {\n      await onSave();\n      setState('saved');\n    } catch {\n      setState('failed');\n    }\n",
  )
  .replace('after 3 seconds', 'after 5 seconds')
  .replace('3000', '5000');

/** What `git diff` writes: a changed file, a new one, one that moved, one that is gone, and a picture. */
export const PATCH = `diff --git a/src/price.ts b/src/price.ts
index 3f1c2aa..9b0d7e1 100644
--- a/src/price.ts
+++ b/src/price.ts
@@ -12,7 +12,8 @@ export type Item = { price: number; count: number };
 
 /** The sum of a basket, in the smallest unit of the currency. */
 export function sumOf(items: readonly Item[]): number {
-  return items.reduce((sum, item) => sum + item.price, 0);
+  // One line of a basket can hold several of the same thing
+  return items.reduce((sum, item) => sum + item.price * item.count, 0);
 }
 
 export const isFree = (sum: number): boolean => sum === 0;
@@ -48,4 +49,4 @@ const format = (sum: number): string =>
 
 export function label(items: readonly Item[]): string {
-  return format(sumOf(items));
+  return isFree(sumOf(items)) ? 'Free' : format(sumOf(items));
 }
diff --git a/tests/price.test.ts b/tests/price.test.ts
new file mode 100644
index 0000000..5a1b2c3
--- /dev/null
+++ b/tests/price.test.ts
@@ -0,0 +1,5 @@
+import { sumOf } from '../src/price';
+
+test('counts every piece', () => {
+  expect(sumOf([{ price: 300, count: 2 }])).toBe(600);
+});
diff --git a/docs/pay.md b/docs/payment.md
similarity index 100%
rename from docs/pay.md
rename to docs/payment.md
diff --git a/src/old.css b/src/old.css
deleted file mode 100644
index 77aa001..0000000
--- a/src/old.css
+++ /dev/null
@@ -1,3 +0,0 @@
-.price {
-  color: red;
-}
diff --git a/logo.png b/logo.png
index 1b2c3d4..4d3c2b1 100644
Binary files a/logo.png and b/logo.png differ
`;
