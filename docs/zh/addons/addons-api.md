# 插件 API

## 管理器 {#manager}

从 `@soroe/soroe/manager` 导入（在 Storybook 中为 `storybook/manager-api`）。

### 注册 {#registering}

- `addons.register(id, (api) => { … })` 在 UI 启动时运行一次，请在其中添加元素。
- `addons.add(id, element)` 添加面板、工具或页面（[插件类型](./addon-types.md)）。
- `addons.setConfig(options)` 配置 UI（[功能与行为](../configure/features-and-behavior.md)）。
- `addons.getChannel()` 返回事件通道。

### Hook {#hooks}

与 React 一样，请在名称以大写字母开头的函数中调用 hook，并且每次调用的顺序都要相同。

| Hook                                                        | 返回值                                                |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| `useStorybookApi()`                                         | 下面的 API                                            |
| `useStorybookState()`                                       | `storyId`、`viewMode`、`path` 等                      |
| `useParameter(key, defaultValue)`                           | 所选故事的 `parameters[key]`                          |
| `useGlobals()`                                              | `[globals, updateGlobals, storyGlobals, userGlobals]` |
| `useGlobalTypes()`、`useArgTypes()`                         | globals 的类型定义、故事的 arg 类型                   |
| `useArgs()`                                                 | `[args, updateArgs, resetArgs, initialArgs]`          |
| `useAddonState(id, initial)`、`useSharedState(id, initial)` | `[state, setState]`，由管理器和预览共享               |
| `useChannel({ event: handler })`                            | `emit`。每个调用处一个订阅，始终调用最新的处理函数    |

### API {#api}

传给 `register`、并由 `useStorybookApi()` 返回的 `api`：

- **故事**：`getCurrentStoryData`、`getCurrentParameter`、`getData`、`selectStory(idOrTitle, name?)`、`navigate(path)`
- **URL**：`getUrlState`、`getQueryParam`
- **Args 和 globals**：`getGlobals`、`getStoryGlobals`、`getUserGlobals`、`getGlobalTypes`、`updateGlobals`、`updateStoryArgs`、
  `resetStoryArgs`
- **事件**：`emit`、`on`（返回取消订阅的函数）、`off`、`once`、`getChannel`
- **状态和快捷键**：`getAddonState`、`setAddonState`、`setAddonShortcut`（`showInMenu: true` 还会将其列在侧边栏菜单中；用户可以在快捷键页面
  重新绑定）、`getShortcutKeys`
- **设置页面和编辑器**：`changeSettingsTab('about' | 'shortcuts')`、`closeSettings`、`openInEditor({ file, line?, column? })`（仅限开发
  服务器）
- **布局**：`togglePanel`、`togglePanelPosition`、`toggleNav`、`toggleToolbar`、`toggleFullscreen`、`getSelectedPanel`、`setSelectedPanel`
- **通知**：`addNotification`、`clearNotification`

```ts file=addons/shortcut/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.register('acme/shortcut', (api) => {
  void api.setAddonShortcut('acme/shortcut', {
    label: 'Log the current story',
    defaultShortcut: ['L'],
    actionName: 'log',
    showInMenu: true,
    action: () => {
      console.log(api.getCurrentStoryData()?.id);
    },
  });
});
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/shortcut'] });
```

### 状态 {#statuses}

与 Storybook 一样，插件可以为故事设置状态。侧边栏会在每个有状态的故事上显示图标，其组件行和分组行则显示下级中最严重的状态。错误和警告还会改变
该行的颜色。`experimental_getStatusStore(typeId)` 返回对应某个类型 id（请使用你的插件 id）的 store，包含 `set`、`unset(storyIds?)`、`getAll`、
`onAllStatusChange` 和 `onSelect`。用其他类型 id 设置状态会抛出异常。`experimental_useStatusStore(selector?)` 用于在 `render` 函数中读取状态，
`internal_fullStatusStore` 则包含所有类型。预览中也有同样的 store，即 `@soroe/soroe/preview-api` 的 `experimental_getStatusStore`；开发服务器中也有，
由 `@soroe/soroe/core-server` 提供，用于[插件的服务器部分](./writing-presets.md#running-in-the-dev-server)。在任意一处的更改都会同步到其他各处。

状态值为 `status-value:` 加上 `pending`、`success`、`new`、`modified`、`affected`、`reviewing`、`warning`、`error` 或 `unknown`。存在
`storybook/change-detection` 类型的状态时，筛选面板会列出 `new`、`modified` 和 `related`（即 `affected`）；有故事处于 `reviewing` 时，也会列出它。
`api.addStatusFilters(values, excluded)`、`removeStatusFilters`、`setAllStatusFilters` 和 `resetStatusFilters` 用于更改筛选条件。URL 会以
`statuses=new;!related` 的形式保存它们。

只要有故事处于错误或警告状态，开发服务器的侧边栏底部就会出现一个栏，为两者各显示一个按钮：按钮会显示数量，点击后只显示相应的故事。最后一个按钮
会像 `api.clearStatuses()` 一样移除状态，但保留变更检测和审查的状态。

```ts file=addons/lint-status/manager.ts
import { addons, experimental_getStatusStore } from '@soroe/soroe/manager';

addons.register('acme/lint', () => {
  experimental_getStatusStore('acme/lint').set([
    {
      storyId: 'button--primary',
      typeId: 'acme/lint',
      value: 'status-value:warning',
      title: 'Lint',
      description: 'Two lint warnings',
    },
  ]);
});
```

### 搜索 {#search}

_0.1.0-beta.2 之后新增（[更新内容](../whats-new.md)）。_

`experimental_setSearchSource(source)` 在[搜索窗口](../get-started/browse-stories.md#search-in-docs-and-descriptions)中加入一个显示插件自己的结果的分区。Storybook 没有这个函数。
只能有一个来源，后一次调用会替换前一次。它所用的文件由插件预设的 [`experimental_searchFiles`](./writing-presets.md#adding-files-for-the-search) 生成：

```ts file=addons/synonyms/manager.ts
import { experimental_setSearchSource, type SearchFinding } from '@soroe/soroe/manager';

const SYNONYMS = new Map([
  ['modal', 'dialog'],
  ['dropdown', 'select'],
]);

let components: Promise<SearchFinding[]> | undefined;
async function load(): Promise<SearchFinding[]> {
  const response = await fetch('./soroe-search/synonyms.json');
  return response.json();
}

experimental_setSearchSource({
  title: () => 'Synonyms',
  loading: () => 'Getting ready…',
  find: async (query) => {
    const meant = SYNONYMS.get(query.toLowerCase());
    if (meant === undefined) return [];
    components ??= load();
    return (await components).filter(({ name }) => name.toLowerCase().includes(meant));
  },
  isFirst: () => true,
});
```

- `title()` 是分区的标题。在得到第一批结果之前，`loading()` 显示在标题旁边。
- `find(query)` 返回结果，最匹配的在前，形式与预设的 `parts` 相同。它在输入停顿时被调用。如果它失败，该分区会消失，按文字搜索仍然可用。
- `isFirst(query, titles)` 决定该分区是否排在按文字搜索的结果之上。`titles` 是那些结果中前几个的标题。排在下面的分区只在按文字搜索的结果少于五个时显示。
- `refresh()` 可以省略。开发服务器中的源文件发生变化时会调用它。

最多显示五个结果。

### 构建 UI {#building-ui}

`render` 函数返回 DOM。`h(tag, attributes, ...children)` 创建元素；`toolButton`、`toolSelect`（打开取值列表的按钮）、`toolMenu`（复选框列表）、`toolSeparator` 和 `icon` 与
内置工具栏的外观一致。

- `toolButton({ icon, label, onClick, pressed, disabled })`：`label` 是按钮的名称和提示。只有可以开启和关闭的工具才需要传入 `pressed`。
- `toolMenu({ icon, label, items, onToggle, disabled }, ...children)`：`children` 显示在复选框下方。

面板或页面的内容可以使用 `@soroe/soroe/ui` 中的部件（_0.1.0-beta.2 之后新增_）。它们与 Soroe 自身界面使用的部件相同，会跟随目录的主题，也可以在预览中
使用：

- 按钮和链接：`button`、`buttonLink`、`iconButton`、`tool`、`toolLink`
- 输入：`textField`、`textArea`、`selectField`、`fileField`、`switchField`、`choice` 和 `choices`（复选框和单选按钮）、`setInvalid`
- 标签页：`tabList`、`tab`、`selectTab`
- 文本和数据：`table`、`tableSection`、`disclosure`、`badge`、`kbd`、`muted`、`empty`、`errorBox`、`panelHeader`、`icon` 与 `drawing`

两个链接、`iconButton`、`fileField`、标签页、`table`、`tableSection`、`disclosure` 和 `kbd` 在 0.1.0-beta.3 之后新增，
`button` 的属性 `emphasis`（`strong` 或 `quiet`）、`tone: 'danger'` 和 `size`（`s` 或 `l`）也是。在 0.1.0-beta.3 中，它们是 `tone: 'primary'` 和 `quiet`。每个函数都返回一个元素，因此可以像其他子元素一样传给 `h`：

```ts nocheck
import { button, textField } from '@soroe/soroe/ui';

const name = textField({ 'aria-label': 'Name' });
h('div', {}, name, button({ onClick: () => save(name.value) }, 'Save'));
```

如果要使用框架，请创建一个元素，并自行挂载到其中。

## 预览 {#preview}

从 `@soroe/soroe/preview-api` 导入（在 Storybook 中为 `storybook/preview-api`）。预览模块导出与预览文件相同的注解：`decorators`、`parameters`、
`globalTypes`、`initialGlobals`、`loaders`、`beforeEach`、`afterEach`、`beforeAll`、`argTypes`、`tags`。

- **Hook**，用于装饰器和 render 函数：`useArgs`、`useGlobals`、`useParameter`、`useStoryContext`、`useChannel`、`useEffect`、`useMemo`、
  `useCallback`、`useRef`、`useState`、`useReducer`。
- **`makeDecorator({ name, parameterName, wrapper, skipIfNoParametersOrOptions })`**，与 Storybook 相同：`withX` 作为装饰器使用（读取
  `parameters[parameterName]`，设置 `disable: true` 时跳过），`withX(options)` 则返回一个装饰器。
- **通道**：`addons.getChannel()`，带有 `emit`、`on`、`off` 和 `once`。事件会同时到达管理器和预览。传递的数据必须可以进行结构化克隆（不能包含函数
  或 DOM 节点）。
- 要在可移植故事中应用插件的预览，请将其传给 `setProjectAnnotations([addonPreview, preview])`。

此外还有 `onStoryRendered`、`onStoryFinished`、`onStoryCleanup`、`onDocsRendered` 和 `definePreviewAddon({ setup })`，它们是 Soroe 特有的。在通道上监听
`STORY_RENDERED` 等事件效果相同，并且在 Storybook 中也能使用。
`onDocsRendered` 会收到页面的索引条目及其参数。`storyFrame(id)` 也是 Soroe 特有的，返回一个 iframe，用当前的全局变量显示故事；
`storyFrame(id, { until: 2 })` 会让 play 函数在两个交互之后停下；`storyFrame(id, { args })` 可以[给故事传入其他 args](#args-of-a-story-frame)。`walkPlay(iframe, id, visit)` 在页面上的 iframe 中运行故事的 play 函数，
在第一个交互之前以及每个交互之后调用 `visit`，并传入已运行交互的标签（`done`）和故事的 `document`。返回的 Promise 的值说明它是如何结束的（_0.1.0-alpha.9 之后_；之前没有值）：

| `status`    | 含义                                                                                                     |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| `'passed'`  | play 函数运行到了最后                                                                                    |
| `'failed'`  | 故事无法渲染，或 play 函数抛出了错误。`error` 是错误消息。交互失败时，`visit` 也会收到失败时的页面       |
| `'stopped'` | 在 play 函数结束之前就停止了，`error` 说明原因：iframe 已从页面移除、故事耗时过长，或 `visit` 抛出了错误 |

```ts nocheck
const end = await walkPlay(iframe, id, visit);
if (end.status !== 'passed') console.warn(end.error);
```

`loadStory(id)` 同样是 Soroe 特有的，它加载一个故事，让另一个故事可以把它作为自身的一部分来渲染。结果中有该故事的 `component`、`args`、`argTypes` 和 `parameters`，
以及 `prepare(context)`（运行它的加载器和 `beforeEach`）和 `render(changes, context, loaded)`（带上它的装饰器，并把 `changes` 覆盖在它的 args 上进行渲染）。
`createElement(type, props)` 用目录自己的 JSX 渲染器创建元素（React、Preact 或 hono/jsx；其他渲染器会抛出错误）。

### 故事 iframe 的 args {#args-of-a-story-frame}

_0.1.0-alpha.9 之后新增（[更新内容](../whats-new.md)）。_

`storyFrame(id, { args })` 显示故事时会替换它的部分 args。之后可以用 `updateFrameArgs(iframe, changes)` 更改；`resetFrameArgs(iframe, names?)` 恢复故事自身的
args，可以恢复全部，也可以只恢复指定名称的：

```ts nocheck
import { resetFrameArgs, storyFrame, updateFrameArgs } from '@soroe/soroe/preview-api';

const frame = storyFrame('button--primary', { args: { label: 'Send' } });
document.body.append(frame);

updateFrameArgs(frame, { label: 'Sent', disabled: true });
resetFrameArgs(frame, ['disabled']);
```

- 随时都可以调用，包括 iframe 加载之前；iframe 重新加载后，args 仍然保留。
- 传入的 arg 会整个替换故事自身的值：对象和列表不会合并。传入 `undefined` 会移除该 arg。
- args 必须可以结构化克隆，因此传入函数或元素会抛出错误。
- 更改 args 会重新渲染故事，但不会运行 play 函数。

## 事件 {#events}

`@soroe/soroe/core-events` 导出 Storybook 的事件名称，值也相同：`STORY_CHANGED`、`STORY_PREPARED`、`STORY_RENDERED`、`STORY_FINISHED`、
`STORY_ERRORED`、`DOCS_RENDERED`、`STORY_ARGS_UPDATED`、`GLOBALS_UPDATED`、`SET_GLOBALS`（预览就绪时触发一次，带有 `{ globals, globalTypes }`）、
`UPDATE_STORY_ARGS`、`RESET_STORY_ARGS`、`UPDATE_GLOBALS`、`FORCE_RE_RENDER`、`FORCE_REMOUNT`、`SELECT_STORY`、`SHARED_STATE_CHANGED`、
`SHARED_STATE_SET`。

请在自己的事件前加上插件的 id（`acme/notes/highlight`）。

## 与 Storybook 的区别 {#differences-from-storybook}

- 在默认 UI 中，`render` 返回的是 DOM 而不是 React 元素，hook 也是 Soroe 自己的实现。React 插件可以在[兼容模式](./storybook-addons.md)下运行。
- 管理器的 hook 不能用 `useState` 保存组件状态；请把状态保存在 `useAddonState` 或自己的变量中。
- 内部 API 方法（`getElements`、`expandAll` 等）和 `storybook/internal/components` 在默认 UI 中不可用。

<!-- translated from: 3f0f6dcff1e2 -->
