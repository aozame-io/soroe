# 运行代码 {#running-code}

`CodeRunner` 运行以文本形式存在的 JavaScript，例如用户写的代码或 AI 给出的代码，并显示它的控制台、返回的值和错误。代码在与应用隔开的 sandbox 中运行。

```tsx file=src/Example.tsx live=240
import { CodeRunner } from '@soroe/ui/react';

const CODE = `const prices = [120, 80, 200];
console.log('Prices', prices);
return prices.reduce((sum, price) => sum + price, 0);`;

export default function Example() {
  return <CodeRunner title="The sum of the prices" code={CODE} />;
}
```

- 代码会等待按钮。加上 `auto` 时，一显示就运行，并在 `code` 或 `html` 改变后稍等片刻再次运行
- 最外层可以使用 `await`。用 `return` 返回值；只有一个表达式的代码（如 `1 + 1`）返回它的值
- `values` 是交给代码的变量：`values={{ rate: 0.1 }}`。它们会被复制，所以不能传函数和元素
- 只运行 JavaScript。不会把 TypeScript 和 JSX 转换成 JavaScript
- 这个组件不显示代码。请在它上面放一个 `CodeBlock`，代码可以修改时放一个 `TextArea`

<!-- props: CodeRunner -->

## 在 Worker 中，还是在页面中 {#in-a-worker-or-in-a-page}

没有 `html` 时，代码在 Worker 中运行：没有 `document`，能看到的只有控制台。

有 `html` 时，代码在它自己的页面中运行，并显示这个页面。`html` 是代码开始时页面里的内容，空页面写 `''`。代码结束后页面仍然保留，所以按钮和定时器在下一次运行之前都有效。

```tsx file=src/Counter.tsx live=320
import { CodeRunner } from '@soroe/ui/react';

const HTML = `<style>body { font: 16px var(--soroe-font); color: var(--soroe-text); background: var(--soroe-surface) }</style>
<button>+1</button> <output>0</output>`;
const CODE = `const output = document.querySelector('output');
document.querySelector('button').addEventListener('click', () => {
  output.value = Number(output.value) + 1;
});`;

export default function Counter() {
  return <CodeRunner title="A counter" code={CODE} html={HTML} theme height={64} auto />;
}
```

- `html` 中的脚本不会运行，`onclick` 之类的属性也不会。只有 `code` 会运行
- 指向页面某一部分的链接（`#part`）可以使用。在 Chrome 中，其他链接或表单如果没有用 `preventDefault()` 阻止，页面会被错误提示取代
- `theme` 把浅色或深色，以及供 CSS 使用的 `--soroe-*` 令牌交给页面

## 代码可以做多少事 {#how-much-the-code-may-do}

无论怎样设置，代码都接触不到你的页面、Cookie 和存储。其他事情在你允许之前也都不能做：

| `allow`                                | 代码因此可以做的事                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `network: true`                        | 向任何地址发送请求，并从那里加载图片、样式和模块（`import()`）                                                                                                      |
| `network: ['https://api.example.com']` | 同上，但只限这些源。`https://*.example.com` 表示它下面的所有源，WebSocket 需要另外写 `wss://…`。有 `html` 时，不能从列表中的源使用 `import()`，因为脚本可以绕过列表 |
| `dialogs: true`                        | 显示 `alert`、`confirm` 和 `prompt`（有 `html` 时）。在回答之前，整个应用都会停住                                                                                   |
| `popups: true`                         | 打开新标签页（有 `html` 时）。无论 `network` 怎样设置，新标签页都可以前往任何地址                                                                                   |
| `downloads: true`                      | 保存文件（有 `html` 时）                                                                                                                                            |

下面两项决定一次运行可以花费多少：

- `timeout`：超过这么多毫秒就结束代码（默认 5,000）。`0` 表示从不结束。在 Worker 中，仍在等待的定时器也会在这时结束
- `maxLines`：一次运行中控制台接收的行数（默认 1,000）。其余的会被丢弃

```tsx file=src/Weather.tsx
import { CodeRunner } from '@soroe/ui/react';

export default function Weather({ code }: { code: string }) {
  return (
    <CodeRunner
      title="Your report"
      code={code}
      allow={{ network: ['https://api.example.com'] }}
      timeout={20_000}
      maxLines={200}
    />
  );
}
```

## sandbox 挡不住的事 {#what-the-sandbox-does-not-hold-back}

- **页面中的无限循环。** Worker 随时可以结束。页面则可能与你的应用共用一个线程：在 Firefox 和 Safari 中，带有 `html` 的 `for (;;) {}` 会让整个标签页卡死，按钮和 `timeout` 都无能为力。电脑上的 Chrome 让页面在自己的进程中运行，因此可以结束它。对于来历不明的代码，请不要传 `html`
- **内存和处理器。** 没有浏览器允许页面限制它们。要求过多的代码可能使标签页崩溃
- **页面通往外部的所有途径。** 有 `html` 时，浏览器和这个组件会阻止发往未允许地址的请求，但不是全部：在 Chrome 中，`<link rel="prerender">` 仍会发出一个请求；在任何浏览器中，都可以让它查询名称或建立连接（`<link rel="preconnect">`）。有意为之的代码可以借此向别的服务器传递信息。Worker 没有这些途径。对于不信任的代码，请不要在 `values` 中放入机密；什么都不能外泄时，请不要传 `html`
- **发给你的页面的消息。** 有 `html` 时，代码可以调用你的窗口的 `postMessage`。如果应用监听 `message` 事件，就必须检查 `event.origin`，来自这里的是 `'null'`
- **代码显示的内容。** 它可以画出看起来像登录页的页面。请在周围说明那不是你的页面
- **严格的 Content-Security-Policy。** 应用的规则在里面同样有效。如果规则不允许内联脚本和 `unsafe-eval`，就什么都不会运行，组件会说明这一点（`status: 'blocked'`）

允许 `network` 后，请求没有源（`Origin: null`），所以服务器必须允许任何源，代码才能读取回答。

## 不使用组件 {#without-the-part}

`runCode` 是这个组件所使用的函数。它返回运行的结果，无论代码做了什么都不会抛出异常：

```ts file=src/check.ts
import { runCode } from '@soroe/ui/react';

export async function check(code: string): Promise<boolean> {
  const run = runCode(`${code}\nreturn add(1, 2);`, { timeout: 1000 });
  const { status, value } = await run.result;
  run.stop();
  return status === 'done' && value === 3;
}
```

- `status` 是 `done`、`failed`（`error` 中有消息，浏览器提供时还有行号）、`timeout`、`stopped` 或 `blocked`
- `value` 是代码返回的值的副本。它是什么由代码决定，所以请先检查。`text` 是供人阅读的同一个值
- `onLine` 会收到控制台的每一行
- `run.stop()` 结束仍在运行的东西：定时器，或 `html` 的页面
- 只能在浏览器中使用，不能在服务器上使用

<!-- translated from: ac07a1f653d4 -->
