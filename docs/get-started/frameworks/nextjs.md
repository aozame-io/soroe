# Next.js

Components from a Next.js project (App Router or Pages Router) render in the catalog without
starting Next.js. A preset sets the React renderer, the story locations and the public environment
variables; a Bun plugin swaps Next.js modules for mocks you can control from parameters.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { nextjs } from '@soroe/soroe/nextjs';

export default defineConfig({ ...nextjs({ root: import.meta.dir }), title: 'Sample Store' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/nextjs/plugin"]
# On the dev server, inline process.env.NEXT_PUBLIC_* (soroe build reads .env itself)
env = "NEXT_PUBLIC_*"
```

`nextjs({ strictMode: true })` renders the stories inside React's `<StrictMode>`.
The preset looks for stories in `app/`, `src/`, `components/` and `ui/`. The plugin list is read from
the `bunfig.toml` in the project folder (`--cwd`), wherever you start the command. If you use Tailwind
CSS, its PostCSS plugin works as in Next.js, or add `"bun-plugin-tailwind"` to the same list (see
[Styling and CSS](../../configure/styling-and-css.md)).

## next.config

`next.config.js`, `.mjs`, `.ts` or `.mts` is read at start (an object, a function or an async
function), without starting Next.js. These settings have an effect:

| Setting                                      | Effect                                                                     |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| `env`                                        | `process.env.*` in components; `soroe build` inlines the values            |
| `sassOptions`                                | `additionalData` / `prependData`, `includePaths` and Sass's own options    |
| `basePath`                                   | Put before the `action` of `next/form` (as in Storybook, not before links) |
| `trailingSlash`, `skipTrailingSlashRedirect` | The `href` of `<Link>`                                                     |
| `images.disableStaticImages`                 | Image imports are plain URLs. Other `images` settings change nothing       |
| `publicRuntimeConfig` (Next.js 15 and older) | What `getConfig()` from `next/config` returns                              |

The preset takes Storybook's framework options `nextConfigPath` (when the file is somewhere else) and
`image` (which image imports become image objects):

```ts nocheck
nextjs({
  nextConfigPath: './apps/web/next.config.ts',
  image: { excludeFiles: ['**/*.svg'] },
});
```

Restart the dev server after changing `next.config`.

## Mocked modules

`next/link`, `next/image`, `next/legacy/image`, `next/navigation`, `next/router`, `next/compat/router`,
`next/head`, `next/script`, `next/dynamic`, `next/headers`, `next/cache`, `next/form`, `next/config`,
`next/font/google`, `next/font/local`, `server-only` and `client-only` are replaced. As in Storybook,
the mocked functions are named [spies](../../writing-stories/mocking-data-and-modules/mocking-modules.md):
set them up in `beforeEach` and assert on them in `play`. Router calls, `redirect` and the `next/cache`
functions also appear in the Actions panel. Import the spies from the `.mock` modules:

| Module                                | Exports                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| `@soroe/soroe/nextjs/navigation.mock` | `next/navigation` plus `getRouter()` (the App Router of `useRouter()`)                |
| `@soroe/soroe/nextjs/router.mock`     | `next/router` plus `getRouter()` (the Pages Router)                                   |
| `@soroe/soroe/nextjs/headers.mock`    | writable `headers()` and `cookies()` whose methods are spies, and the `draftMode` spy |
| `@soroe/soroe/nextjs/cache.mock`      | `revalidatePath`, `revalidateTag`, `unstable_cache`... as spies                       |

## Routing

As in Storybook, a story uses the Pages Router (`next/router`) unless `parameters.nextjs.appDirectory`
is `true`; then it uses the App Router (`next/navigation`), and `next/router` is not mounted. Set it in
the preview when the project has only an `app/` folder:

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { nextjs: { appDirectory: true } },
};

export default preview;
```

```tsx file=src/components/NavLink.tsx
'use client';
import { usePathname, useRouter } from 'next/navigation';

export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <button aria-current={pathname === href ? 'page' : undefined} onClick={() => router.push(href)}>
      {label}
    </button>
  );
}
```

```tsx file=src/components/NavLink.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { getRouter } from '@soroe/soroe/nextjs/navigation.mock';
import { expect } from '@soroe/soroe/test';

import { NavLink } from './NavLink';

const meta = {
  component: NavLink,
  args: { href: '/products', label: 'Products' },
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof NavLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inactive: Story = {};

export const Current: Story = {
  parameters: { nextjs: { navigation: { pathname: '/products' } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveAttribute('aria-current', 'page');
  },
};

export const ClickNavigates: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(getRouter().push).toHaveBeenCalledWith('/products');
  },
};
```

| Parameter             | Value                                                                                                                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nextjs.appDirectory` | `true` for the App Router (`next/navigation`). Default `false`                                                                                                                                        |
| `nextjs.navigation`   | App Router route `{ pathname, query, segments }` (default `{ pathname: '/', query: {}, segments: [] }`), read by `usePathname`, `useSearchParams`, `useParams` and `useSelectedLayoutSegment(s)`      |
| `nextjs.router`       | Merged into Storybook's default Pages Router (`pathname`, `asPath`, `query`, `basePath`...; `locale` comes from the `locale` global). Functions given here become the router methods' implementations |

`<Link>` clicks don't leave the story; they call a `next/link::Link` spy, as in Storybook. With
`appDirectory`, a `redirect()` thrown while rendering calls the router's `push` or `replace` instead,
as Next.js's redirect boundary does.

## Request data

`headers()`, `cookies()` and `draftMode()` start empty before every story. Write to them in
`beforeEach`:

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { cookies } from '@soroe/soroe/nextjs/headers.mock';
import { expect } from '@soroe/soroe/test';

import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {
  beforeEach() {
    cookies().set('name', 'Sol');
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/Sol/u)).toBeInTheDocument();
    await expect(cookies().get).toHaveBeenCalledWith('name');
  },
};
```

```tsx file=src/components/Greeting.tsx
import { cookies } from 'next/headers';

export async function Greeting() {
  const jar = await cookies();
  return <p>Welcome, {jar.get('name')?.value ?? 'guest'}</p>;
}
```

Also supported: CSS Modules, Sass (with `sass` installed), the project's PostCSS config, Styled JSX
(`<style jsx>` and `styled-jsx/css`, compiled by the project's own `next`), the `paths` aliases of your `tsconfig.json` (`@/…`),
`NEXT_PUBLIC_*` variables from `.env`, and [`next/font`](#fonts).

## Fonts

_Google Fonts are fetched at build time after 0.0.2 ([what's new](../../whats-new.md))._

`next/font/local` and `next/font/google` return `className`, `style` and `variable` as in Next.js:

```tsx nocheck
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const Title = () => <h1 className={inter.className}>Hello</h1>;
```

As in Storybook, the stylesheet of a Google font is fetched while the catalog is built and becomes part
of it. The font files stay on `fonts.gstatic.com`: the browser downloads the ones a story needs. The
options must be literal values, as Next.js requires; other calls add a link to Google Fonts instead.

- The fetched stylesheets are kept in the [compile cache](../../writing-tests/in-ci.md#vue-svelte-and-mdx-the-compile-cache),
  so only the first build waits for Google.
- When Google Fonts cannot be reached, `soroe build` fails after a few attempts, and the dev server warns
  and goes on.
- `SOROE_GOOGLE_FONTS=off` fetches nothing and uses the fallback fonts.
- `NEXT_FONT_GOOGLE_MOCKED_RESPONSES`, Next.js's variable for tests, names a module that maps stylesheet
  URLs to their CSS.

## Images

`next/image` renders a plain `<img>`. As in Next.js, a static image import is an object with the
image's size, so `<Image src={logo} />` needs no `width` and `height`:

```tsx nocheck
import Image from 'next/image';

import logo from './logo.png';

export function Logo() {
  return <Image src={logo} alt="Acme" />; // logo is { src, width, height, blurDataURL }
}
```

`parameters.nextjs.image` gives default props to every `<Image>` of a story, as in Storybook (for
example `{ loading: 'eager' }`).

A path from the root, such as `<Image src="/logo.svg" />`, is a file of `public/`. Where the catalog
is served under a folder, as on GitHub Pages, `<Image>` reads it from the folder of the catalog. A
`loader` and `overrideSrc` give the address as it is.

## Server components

Async server components render in the browser, as the story's `component` or nested inside other
components: the catalog waits until they have loaded before it reports the story as rendered, so
tests and snapshots see their output. Storybook needs `features.experimentalRSC` for this; here it is
always on. Mock their data with the `.mock` modules above, [module mocks](../../writing-stories/mocking-data-and-modules/mocking-modules.md)
or [MSW](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md).

## MDX in components

A `.mdx` file that a component imports (a project with `@next/mdx`) becomes a React component. It is
compiled by the project's own `@mdx-js/mdx`, which `@mdx-js/loader` brings, and takes its elements
from your `mdx-components` file, as in Next.js. The remark and rehype plugins given to `createMDX()`
are not applied. On the dev server, saving such a file reloads the story.

## Limitations

- Server Actions are not mocked; pass a function as the `action` arg instead.
- `webpack`, `turbopack` and `compiler` in `next.config` have no effect; use Bun plugins in
  `bunfig.toml`.

For TypeScript, install `next` so its own types apply, or point the `next/*` modules at the mocks with
`paths` in `tsconfig.json`.
