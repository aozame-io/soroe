# Next.js

Next.js 项目（App Router 或 Pages Router）的组件无需启动 Next.js 就能在目录中渲染。预设会设置 React 渲染器、故事的位置和公共环境变量；Bun 插件会把 Next.js 的模块换成可以通过
parameters 控制的模拟模块。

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

`nextjs({ strictMode: true })` 在 React 的 `<StrictMode>` 中渲染故事。预设在 `app/`、`src/`、`components/` 和 `ui/` 中查找故事。无论从哪里启动命令，插件
列表都从项目文件夹（`--cwd`）的 `bunfig.toml` 读取。使用 Tailwind CSS 时，其 PostCSS 插件与在 Next.js 中一样可用，也可以在同一列表中添加 `"bun-plugin-tailwind"`（参见
[样式与 CSS](../../configure/styling-and-css.md)）。

## next.config {#nextconfig}

启动时会读取 `next.config.js`、`.mjs`、`.ts` 或 `.mts`（对象、函数或异步函数），而不启动 Next.js。以下设置有效：

| 设置                                           | 效果                                                                   |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| `env`                                          | 组件中的 `process.env.*`；`soroe build` 会内联这些值                   |
| `sassOptions`                                  | `additionalData` / `prependData`、`includePaths` 以及 Sass 自己的选项  |
| `basePath`                                     | 加在 `next/form` 的 `action` 之前（与 Storybook 一样，不加在链接之前） |
| `trailingSlash`、`skipTrailingSlashRedirect`   | `<Link>` 的 `href`                                                     |
| `images.disableStaticImages`                   | 图片导入为普通 URL。其他 `images` 设置没有任何作用                     |
| `publicRuntimeConfig`（Next.js 15 及更早版本） | `next/config` 的 `getConfig()` 返回的内容                              |

预设接受 Storybook 的框架选项 `nextConfigPath`（文件位于其他位置时）和 `image`（哪些图片导入成为图片对象）：

```ts nocheck
nextjs({
  nextConfigPath: './apps/web/next.config.ts',
  image: { excludeFiles: ['**/*.svg'] },
});
```

更改 `next.config` 后，请重新启动开发服务器。

## 模拟的模块 {#mocked-modules}

会替换以下模块：`next/link`、`next/image`、`next/legacy/image`、`next/navigation`、`next/router`、`next/compat/router`、`next/head`、`next/script`、`next/dynamic`、`next/headers`、
`next/cache`、`next/form`、`next/config`、`next/font/google`、`next/font/local`、`server-only` 和 `client-only`。与 Storybook 一样，模拟函数是具名的
[间谍函数](../../writing-stories/mocking-data-and-modules/mocking-modules.md)：在 `beforeEach` 中设置，在 `play` 中断言。对路由器的调用、`redirect` 以及 `next/cache` 的函数还会显示在“操作”面板
中。请从 `.mock` 模块导入间谍函数：

| 模块                                  | 导出                                                                             |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `@soroe/soroe/nextjs/navigation.mock` | `next/navigation` 以及 `getRouter()`（`useRouter()` 的 App Router）              |
| `@soroe/soroe/nextjs/router.mock`     | `next/router` 以及 `getRouter()`（Pages Router）                                 |
| `@soroe/soroe/nextjs/headers.mock`    | 可写的 `headers()` 和 `cookies()`（其方法是间谍函数），以及 `draftMode` 间谍函数 |
| `@soroe/soroe/nextjs/cache.mock`      | 作为间谍函数的 `revalidatePath`、`revalidateTag`、`unstable_cache` 等            |

## 路由 {#routing}

与 Storybook 一样，除非 `parameters.nextjs.appDirectory` 为 `true`，否则故事使用 Pages Router（`next/router`）；为 `true` 时使用 App Router（`next/navigation`），并且不挂载 `next/router`。如果
项目只有 `app/` 文件夹，请在预览中设置：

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

| 参数                  | 值                                                                                                                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nextjs.appDirectory` | `true` 表示使用 App Router（`next/navigation`）。默认 `false`                                                                                                                                  |
| `nextjs.navigation`   | App Router 的路由 `{ pathname, query, segments }`（默认 `{ pathname: '/', query: {}, segments: [] }`），由 `usePathname`、`useSearchParams`、`useParams` 和 `useSelectedLayoutSegment(s)` 读取 |
| `nextjs.router`       | 合并到 Storybook 默认的 Pages Router 中（`pathname`、`asPath`、`query`、`basePath` 等；`locale` 来自 globals 的 `locale`）。写在这里的函数成为路由器方法的实现                                 |

点击 `<Link>` 不会离开故事，而是与 Storybook 一样调用间谍函数 `next/link::Link`。使用 `appDirectory` 时，如果渲染期间抛出 `redirect()`，会像 Next.js 的重定向边界一样，改为调用路由器的 `push`
或 `replace`。

## 请求数据 {#request-data}

`headers()`、`cookies()` 和 `draftMode()` 在每个故事之前都为空。请在 `beforeEach` 中写入：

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

还支持：CSS Modules、Sass（已安装 `sass` 时）、项目的 PostCSS 配置、Styled JSX（`<style jsx>` 和 `styled-jsx/css`，由项目自己的 `next` 编译）、`tsconfig.json` 的 `paths` 别名（`@/…`）、`.env` 中的
`NEXT_PUBLIC_*` 变量，以及 [`next/font`](#fonts)。

## 字体 {#fonts}

_在构建时获取 Google Fonts 是 0.0.2 之后的功能（[更新内容](../../whats-new.md)）。_

与 Next.js 一样，`next/font/local` 和 `next/font/google` 返回 `className`、`style` 和 `variable`：

```tsx nocheck
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const Title = () => <h1 className={inter.className}>Hello</h1>;
```

与 Storybook 一样，Google 字体的样式表在构建目录时获取，并成为目录的一部分。字体文件仍位于 `fonts.gstatic.com`，由浏览器下载故事所需的部分。选项必须是字面量，这也是 Next.js 的要求；其他形式的
调用则改为添加指向 Google Fonts 的链接。

- 获取的样式表保存在[编译缓存](../../writing-tests/in-ci.md#vue-svelte-and-mdx-the-compile-cache)中，因此只有第一次构建需要等待 Google 响应。
- 无法访问 Google Fonts 时，`soroe build` 会在尝试几次后失败，开发服务器则显示警告并继续运行。
- `SOROE_GOOGLE_FONTS=off` 不获取任何内容，并使用后备字体。
- `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` 是 Next.js 用于测试的变量，用来指定一个把样式表 URL 映射到其 CSS 的模块。

## 图片 {#images}

`next/image` 渲染普通的 `<img>`。与 Next.js 一样，静态导入的图片是包含图片尺寸的对象，因此 `<Image src={logo} />` 不需要 `width` 和 `height`：

```tsx nocheck
import Image from 'next/image';

import logo from './logo.png';

export function Logo() {
  return <Image src={logo} alt="Acme" />; // logo is { src, width, height, blurDataURL }
}
```

与 Storybook 一样，`parameters.nextjs.image` 为故事中的所有 `<Image>` 提供默认 props（例如 `{ loading: 'eager' }`）。

像 `<Image src="/logo.svg" />` 这样从根开始的路径，指向 `public/` 中的文件。当目录部署在某个文件夹下时（例如 GitHub Pages），`<Image>` 会从目录所在的文件夹读取该文件。`loader` 和 `overrideSrc` 给出的地址则原样使用。

## 服务器组件 {#server-components}

异步服务器组件在浏览器中渲染，可以作为故事的 `component`，也可以嵌套在其他组件中：目录会等到它们加载完成后才报告故事已渲染，因此测试和快照能看到它们的输出。Storybook 需要为此启用
`features.experimentalRSC`，而这里始终启用。请用上面的 `.mock` 模块、[模块模拟](../../writing-stories/mocking-data-and-modules/mocking-modules.md)或
[MSW](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md) 模拟它们的数据。

## 组件导入的 MDX {#mdx-in-components}

组件导入的 `.mdx` 文件（使用 `@next/mdx` 的项目）会成为 React 组件。它由项目自己的 `@mdx-js/mdx`（随 `@mdx-js/loader` 安装）编译，并与 Next.js 一样从
`mdx-components` 文件获取元素。传给 `createMDX()` 的 remark 和 rehype 插件不会生效。在开发服务器中，保存这样的文件会重新加载故事。

## 限制 {#limitations}

- 不会模拟 Server Actions；请改为把函数作为 `action` arg 传入。
- `next.config` 中的 `webpack`、`turbopack` 和 `compiler` 不起作用；请使用 `bunfig.toml` 中的 Bun 插件。

使用 TypeScript 时，请安装 `next` 以使用它自己的类型，或在 `tsconfig.json` 中用 `paths` 让 `next/*` 模块指向模拟模块。

<!-- translated from: b6a7ff7b1aee -->
