# Stories in end-to-end tests

If you test your app with [Playwright](https://playwright.dev) already, those tests can open stories too. A
story gives the test a component in the state it needs, without a sign-in or a database behind it.
`gotoStory` opens one story and waits until it is ready.

## Which one to use

[`soroe test`](../in-ci.md) runs every story in Chrome and needs no test files. Start there, and add
Playwright for what it does not do:

| You want to                                                 | Use                                                   |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| Check that every story renders and its play function passes | `soroe test`                                          |
| Check accessibility, or compare screenshots                 | `soroe test`, with [`--visual`](../visual-testing.md) |
| Try stories in Safari's engine (WebKit) or in Firefox       | Playwright                                            |
| Send real mouse, keyboard or touch input                    | Playwright                                            |
| Use a story in the tests of your app                        | Playwright                                            |

## Set up

You need `@playwright/test` in your project. Soroe uses the one you installed. Build the catalog, and let
Playwright serve it:

```ts nocheck
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:6007' },
  webServer: {
    command: 'bunx soroe preview --port 6007',
    url: 'http://localhost:6007',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
```

```sh
bunx soroe build && bunx playwright test
```

If `baseURL` is the address of your app, keep it and give `gotoStory` the catalog's address as `url`. The
dev server works as well as a build.

## Test a story

```ts nocheck
// e2e/button.spec.ts
import { expect, test } from '@playwright/test';
import { gotoStory } from '@soroe/soroe/playwright';

test('the button can be pressed from the keyboard', async ({ page }) => {
  const story = await gotoStory(page, 'Components/Button/Primary');
  await page.keyboard.press('Tab');
  await expect(story.getByRole('button')).toBeFocused();
});
```

Name the story as you see it in the sidebar, or give the id from its URL (`components-button--primary`).

`gotoStory` returns when the story is rendered and its play function is done. It returns the element that
the story is rendered in, as a Playwright locator. Look for what a story puts elsewhere, such as a dialog
in `<body>`, through `page`.

The test fails with the story's own error when the story throws or its play function fails. It also fails when
the story renders nothing, unless it has the `!test` tag, and when no story has that name.

| Option    | Meaning                                                                                      |
| --------- | -------------------------------------------------------------------------------------------- |
| `args`    | [Args](../../writing-stories/args.md) over the story's own, for example `{ disabled: true }` |
| `globals` | [Globals](../../essentials/toolbars-and-globals.md), for example `{ theme: 'dark' }`         |
| `url`     | Address of the catalog. Default: `baseURL` of the Playwright config                          |
| `timeout` | How long to wait for the story and its play function, in milliseconds. Default: 15000        |

`args` and `globals` travel in the catalog's URL, which holds only
[simple values](../../writing-stories/args.md#args-in-the-url). `gotoStory` throws for any other value: write a story for it
instead. The window has the size that Playwright gives it, whatever `viewport` the story sets.

## Every story in every browser

This one file opens each story in all the browsers of your config, and fails where a story or its play function
does:

```ts nocheck
// e2e/stories.spec.ts
import { readFileSync } from 'node:fs';

import { test } from '@playwright/test';
import { gotoStory } from '@soroe/soroe/playwright';

type Entry = { id: string; title: string; name: string; type: string; tags: string[] };
const index = JSON.parse(readFileSync('catalog-static/index.json', 'utf8')) as {
  entries: Record<string, Entry>;
};

for (const { id, title, name, type, tags } of Object.values(index.entries)) {
  if (type !== 'story' || !tags.includes('test')) continue;
  test(`${title}/${name}`, async ({ page }) => {
    await gotoStory(page, id);
  });
}
```

`index.json` is part of the build, so build the catalog first. Stories tagged `!test` are left out, as in
`soroe test`.

**Differs from Storybook:** Storybook's guide opens `iframe.html?id=…` with `page.goto`. That works here too,
but does not wait for the play function or report its error. Component tests with `@playwright/experimental-ct-*`
and `createTest` are not supported.
