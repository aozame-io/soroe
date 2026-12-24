# Running code

`CodeRunner` runs JavaScript that you have as text, such as what a user wrote or what an AI answered, and shows what comes of it: its
console, what it gave, and its errors. The code runs in a sandbox, away from your app.

```tsx file=src/Example.tsx live=240
import { CodeRunner } from '@soroe/ui/react';

const CODE = `const prices = [120, 80, 200];
console.log('Prices', prices);
return prices.reduce((sum, price) => sum + price, 0);`;

export default function Example() {
  return <CodeRunner title="The sum of the prices" code={CODE} />;
}
```

- The code waits for the button. With `auto` it runs as soon as it is there, and again a moment after `code` or `html` has changed
- `await` works at the top. `return` gives a value back, and so does code that is one expression: `1 + 1`
- `values` are variables for the code: `values={{ rate: 0.1 }}`. They are copied, so functions and elements cannot be handed over
- Only JavaScript runs. TypeScript and JSX are not turned into JavaScript
- The part shows no code. Put a `CodeBlock` above it, or a `TextArea` for code that can be changed

<!-- props: CodeRunner -->

## In a worker, or in a page

Without `html` the code runs in a worker: there is no `document`, and nothing to look at but the console.

With `html` it runs in a page of its own, which is shown. `html` is what is in that page when the code starts, `''` for an empty
one. The page goes on after the code has come to its end, so buttons and timers work until the next run.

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

- Scripts in `html` do not run, and neither do attributes such as `onclick`. Only `code` does
- Links to a part of the page (`#part`) work. In Chrome, any other link or form that you do not stop with `preventDefault()` puts
  an error in the place of the page
- `theme` gives the page light or dark, and the `--soroe-*` tokens for its CSS

## How much the code may do

Whatever you set, the code cannot reach your page, its cookies or its storage. All else is off until you allow it:

| `allow`                                | What the code may do then                                                                                                                                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `network: true`                        | Send requests to any address, and load pictures, styles and modules (`import()`) from there                                                                                                                 |
| `network: ['https://api.example.com']` | The same, for these origins only. `https://*.example.com` stands for all below it, and WebSockets need their own `wss://…`. With `html`, `import()` does not work from a list: a script could get around it |
| `dialogs: true`                        | Show `alert`, `confirm` and `prompt` (with `html`). They hold your whole app until they are answered                                                                                                        |
| `popups: true`                         | Open new tabs (with `html`). A new tab can go to any address, whatever `network` says                                                                                                                       |
| `downloads: true`                      | Save files (with `html`)                                                                                                                                                                                    |

And these say what a run may cost:

- `timeout`: the code is ended after so many milliseconds (5,000). `0` never ends it. In a worker, timers that are still waiting end
  then too
- `maxLines`: the console takes so many lines in one run (1,000). The rest is dropped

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

## What the sandbox does not hold back

- **An endless loop in a page.** A worker can always be ended. A page may share its thread with your app: in Firefox and Safari
  `for (;;) {}` with `html` freezes the whole tab, and neither the button nor `timeout` can help. Chrome on a computer gives the page
  a process of its own, and ends it. For code you do not know, leave `html` out
- **Memory and the processor.** No browser lets a page limit them. Code that asks for too much can bring the tab down
- **Every last way out of a page.** With `html`, the rules of the browser and of this part stop requests to addresses you did not
  allow, but not all of them: in Chrome, `<link rel="prerender">` still sends one, and any browser may be asked to look up a name
  or to open a connection (`<link rel="preconnect">`). Code that wants to can tell another server something this way. A worker has
  none of these. Do not put a secret in `values` for code you do not trust, and leave `html` out where nothing may get out
- **Messages to your page.** With `html`, the code can call `postMessage` on your window. If your app listens to `message` events, it
  has to check `event.origin`, which is `'null'` here
- **What the code shows.** It can draw a page that looks like a sign-in. Make clear around it that it is not yours
- **A strict Content-Security-Policy.** The rules of your app also hold inside. Where they do not allow inline scripts and
  `unsafe-eval`, nothing runs, and the part says so (`status: 'blocked'`)

With `network`, requests have no origin (`Origin: null`), so the server has to allow any origin for the code to read the answer.

## Without the part

`runCode` is what the part uses. It gives back what came of the run, and never throws for what the code did:

```ts file=src/check.ts
import { runCode } from '@soroe/ui/react';

export async function check(code: string): Promise<boolean> {
  const run = runCode(`${code}\nreturn add(1, 2);`, { timeout: 1000 });
  const { status, value } = await run.result;
  run.stop();
  return status === 'done' && value === 3;
}
```

- `status` is `done`, `failed` (`error` has the message, and the line where the browser tells it), `timeout`, `stopped` or `blocked`
- `value` is what the code gave, as a copy. The code decides what it is, so check it. `text` is the same for people to read
- `onLine` gets each line of the console
- `run.stop()` ends what still runs: timers, or the page of `html`
- It works in a browser only, not on a server
