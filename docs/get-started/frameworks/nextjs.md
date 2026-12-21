# Next.js

Components from a Next.js project (App Router or Pages Router) render in the catalog without
starting Next.js. A preset sets the React renderer, the story locations and the public environment
variables; a Bun plugin swaps Next.js modules for mocks you can control from parameters.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';
import { nextjs } from 'web-catalog/nextjs';

export default defineConfig({ ...nextjs({ root: import.meta.dir }), title: 'Acme Store' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["web-catalog/nextjs/plugin"]
# On the dev server, inline process.env.NEXT_PUBLIC_* (web-catalog build reads .env itself)
env = "NEXT_PUBLIC_*"
```

The preset looks for stories in `app/`, `src/`, `components/` and `ui/`. Start the dev server from the
project folder, because that is where the plugin list in `bunfig.toml` is read. If you use Tailwind
CSS, add `"bun-plugin-tailwind"` to the same list (see [Styling and CSS](../../configure/styling-and-css.md)).

## Mocked modules

`next/link`, `next/image`, `next/legacy/image`, `next/navigation`, `next/router`, `next/compat/router`,
`next/head`, `next/script`, `next/dynamic`, `next/headers`, `next/cache`, `next/form`,
`next/font/google`, `next/font/local`, `server-only` and `client-only` are replaced. Router methods
(`push`, `replace`, `back`, `refresh`...), `revalidatePath` and similar functions are spies: their calls
appear in the Actions panel, and play functions can inspect them.

```tsx file=src/components/NavLink.tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  return (
    <Link href={href} aria-current={pathname === href ? 'page' : undefined}>
      {label}
    </Link>
  );
}
```

```tsx file=src/components/NavLink.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { getRouter } from 'web-catalog/nextjs/navigation';
import { expect } from 'web-catalog/test';

import { NavLink } from './NavLink';

const meta = {
  component: NavLink,
  args: { href: '/products', label: 'Products' },
} satisfies Meta<typeof NavLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inactive: Story = {};

export const Current: Story = {
  parameters: { nextjs: { navigation: { pathname: '/products' } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link')).toHaveAttribute('aria-current', 'page');
  },
};

export const ClickNavigates: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link'));
    await expect(getRouter().push).toHaveBeenCalledOnce();
    await expect(getRouter().push.mock.lastCall?.[0]).toBe('/products');
  },
};
```

| Parameter           | Value                                                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `nextjs.navigation` | App Router state `{ pathname, query, segments }`, read by `usePathname`, `useSearchParams`, `useParams` and `useSelectedLayoutSegment(s)` |
| `nextjs.router`     | Pages Router state `{ pathname, query, asPath }`                                                                                          |
| `nextjs.headers`    | What `headers()` returns                                                                                                                  |
| `nextjs.cookies`    | What `cookies()` returns                                                                                                                  |
| `nextjs.draftMode`  | `draftMode().isEnabled`                                                                                                                   |

Also supported: CSS Modules (`*.module.css`), the `paths` aliases of your `tsconfig.json` (`@/…`),
`NEXT_PUBLIC_*` variables from `.env`, and async server components used directly as a story's
`component` (the catalog waits for them). `next/font/google` adds a stylesheet link to Google Fonts and
returns `className`, `style.fontFamily` and `variable`; set `WEB_CATALOG_GOOGLE_FONTS=off` to keep the
catalog offline.

## Limitations

- Only the story's own `component` can be an async server component, not one nested inside it.
- Server Actions are not mocked; pass a function as the `action` arg instead.
- Static image imports (`import logo from './logo.png'` and `logo.src`) are not supported; put the
  file in `public/` and use its path.
- PostCSS and Tailwind CSS v3 are not supported. Use Tailwind CSS v4 with `bun-plugin-tailwind`.

For TypeScript, install `next` so its own types apply, or point the `next/*` modules at the mocks with
`paths` in `tsconfig.json`.
