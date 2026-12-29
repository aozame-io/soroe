# 编写预设

预设决定插件加载哪些文件，并可以使用项目以 `{ name, options }` 传入的选项。请将其导出为 `<addon>/preset`（或让 `addons` 直接指向预设文件）。

```ts file=addons/notes/preset.ts
type Options = { compact?: boolean };

/** Files added to the catalog UI. */
export const managerEntries = (entries: string[] = []) => [...entries, './manager.ts'];

/** Files added to the canvas, composed before the project's preview file. */
export const previewAnnotations = (entries: string[] = [], options: Options = {}) => [
  ...entries,
  options.compact === true ? './preview-compact.ts' : './preview.ts',
];
```

```ts file=addons/notes/manager.ts
import { addons, h, types, useParameter } from '@soroe/soroe/manager';

function Notes(): HTMLElement {
  return h('div', { style: 'padding: 12px' }, String(useParameter('notes', '')));
}

addons.register('acme/notes', () => {
  addons.add('acme/notes/panel', { type: types.PANEL, title: 'Notes', render: () => Notes() });
});
```

```ts file=addons/notes/preview.ts
export const parameters = { notes: '' };
```

```ts file=addons/notes/preview-compact.ts
export const parameters = { notes: '', layout: 'centered' };
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: './addons/notes', options: { compact: true } }],
});
```

预设返回的路径相对于预设文件。Storybook 的其他预设函数（`viteFinal`、`webpackFinal`、`babel`、`managerHead` 等）不会被调用：打包由 Bun 完成，打包器插件
写在 `bunfig.toml` 中。

## 项目文件夹 {#the-project-folder}

_0.1.0-alpha.9 之后新增（[更新内容](../whats-new.md)）。_

预设的每个函数收到的选项中都有 `root`，即项目的绝对路径。请从这里读取项目的文件：使用 `soroe build --cwd <dir>` 时，`process.cwd()` 是另一个文件夹。
如果项目自己写了名为 `root` 的选项，它不会传给插件。

```ts file=addons/changelog/preset.ts
type Options = { root: string };

export const previewAnnotations = async (entries: string[], { root }: Options) => {
  const text = await Bun.file(`${root}/CHANGELOG.md`).text();
  const file = `${root}/node_modules/.cache/acme-changelog.js`;
  await Bun.write(file, `export const parameters = { changelog: ${JSON.stringify(text)} };`);
  return [...entries, file];
};
```

## 在开发服务器中运行 {#running-in-the-dev-server}

与 Storybook 一样，`experimental_serverChannel(channel, options)` 在 `soroe dev` 启动时运行一次。`channel` 带有 `on`、`once`、`off` 和 `emit`：插件在目录界面中
发出的事件会到达这里，在这里发出的事件会到达 UI 和画布。请返回该通道。构建后的目录没有服务器，因此它不会在那里运行。

```ts file=addons/lint/preset.ts
import { experimental_getStatusStore, type ServerChannel } from '@soroe/soroe/core-server';

export const managerEntries = (entries: string[] = []) => [...entries, './manager.ts'];

export const experimental_serverChannel = (channel: ServerChannel) => {
  const statuses = experimental_getStatusStore('acme/lint');
  channel.on('acme/lint/run', (storyId: string) => {
    statuses.set([
      {
        storyId,
        typeId: 'acme/lint',
        value: 'status-value:success',
        title: 'Lint',
        description: '',
      },
    ]);
    channel.emit('acme/lint/done', storyId);
  });
  return channel;
};
```

```ts file=addons/lint/manager.ts
import { addons, h, types } from '@soroe/soroe/manager';

addons.register('acme/lint', (api) => {
  addons.add('acme/lint/tool', {
    type: types.TOOL,
    title: 'Lint',
    render: () =>
      h(
        'button',
        { onClick: () => api.emit('acme/lint/run', api.getCurrentStoryData()?.id) },
        'Lint this story',
      ),
  });
});
```

只有开发服务器自己提供的页面才能向它发送事件。

## 为其他故事格式建立索引 {#indexing-other-story-formats}

与 Storybook 一样，`experimental_indexers(existing, options)` 返回索引器列表。它先于项目配置中的同名函数运行。参见
[故事索引器](../api/main-config.md#story-indexers)。

```ts file=addons/labels/preset.ts
import type { Indexer } from '@soroe/soroe';

const labels: Indexer = {
  test: /\.labels\.json$/,
  createIndex: async (_fileName, { makeTitle }) => [
    { type: 'story', exportName: 'Default', title: makeTitle() },
  ],
};

export const experimental_indexers = (existing: Indexer[]) => [...existing, labels];
```

`stories(entries, options)` 同样与 Storybook 一致：它把文件加入项目自己的 `stories`，使用者无需再逐一列出。glob 从项目根目录算起。

```ts nocheck
export const stories = (entries: string[]) => [...entries, 'src/**/*.labels.json'];
```

## 添加清单 {#adding-manifests}

_0.1.0-alpha.4 之后新增（[更新内容](../whats-new.md)）。_

与 Storybook 一样，`experimental_manifests(existing, options)` 向构建中添加数据。它按名称接收目前为止的[清单](../ai/manifests.md)，并返回全部清单。每个清单
都会写入 `manifests/<name>.json`，开发服务器则在每次请求时重新生成。`options` 中有 `manifestEntries`（带 `manifest` 标签的故事和页面）、故事 `index` 和项目的
`root`：

```ts file=addons/owners/preset.ts
type Options = { root: string };

export const experimental_manifests = async (
  existing: Record<string, unknown>,
  { root }: Options,
) => ({ ...existing, owners: { v: 1, files: await Bun.file(`${root}/owners.json`).json() } });
```

之后插件的面板或预览文件就可以用 `fetch` 读取它。函数抛出异常时，会记录错误并继续构建。

## 添加搜索用的文件 {#adding-files-for-the-search}

_0.1.0-beta.2 之后新增（[更新内容](../whats-new.md)）。_

`experimental_searchFiles(existing, options)` 生成插件自己的搜索方式所读取的文件。Storybook 没有这个函数。它按名称接收目前为止的文件，并返回全部文件，内容可以是字符串、
`Uint8Array` 或 `Blob`。每个文件都会写入 `soroe-search/<name>`，开发服务器则在收到请求时生成。`options` 中有 `parts`（搜索所读取的名称、说明和文档文本）、故事
`index` 和项目的 `root`：

```ts file=addons/synonyms/preset.ts
type Options = {
  parts: { kind: string; id: string; name: string; text: string }[];
};

export const experimental_searchFiles = (
  existing: Record<string, unknown>,
  { parts }: Options,
) => ({
  ...existing,
  'synonyms.json': JSON.stringify(parts.filter(({ kind }) => kind === 'component')),
});
```

插件的 manager 文件读取这些文件，并[把结果加入搜索](./addons-api.md#search)。函数抛出异常时，会记录错误并继续构建。`soroe test` 和 `--preview-only` 构建不会调用它。

## 编译 MDX {#compiling-mdx}

预设还可以导出 `mdxCompiler(options)`，它返回一个函数（或其 Promise）：`(source, { file, jsxImportSource }) => Promise<string>`。该函数把 `.mdx` 页面转换为 JS
模块，并把相对导入改为绝对路径。只有项目中有 `.mdx` 文件时，Soroe 才会调用它。`@soroe/addon-mdx` 就是这样的预设。

<!-- translated from: d74c226ec668 -->
