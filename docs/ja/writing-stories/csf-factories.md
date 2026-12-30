# CSF Factories

CSF Factories は、プレビュー、meta、ストーリーを上から順に作っていくストーリーの書き方です。`definePreview()` がプレビューを、
そのプレビューの `preview.meta()` が meta を、meta の `meta.story()` がストーリーを作ります。型はこの順に伝わるので、`Meta` や `StoryObj` の
注釈が無くても、ストーリーはコンポーネントの props とプレビューの設定に照らして型検査されます。API は Storybook の
CSF Factories（CSF Next）と同じです。

## プレビュー {#preview}

プレビューファイルを `definePreview` で書きます。

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe';

export default definePreview({
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});
```

アドオンは `addons: [...]` で渡せます。渡したアドオンのプレビュー側には型が付き、単体テストでも適用されます。アドオンのアノテーションは、プレビュー自身の
ものより先に合成されます。

## meta とストーリー {#meta-and-stories}

ストーリーファイルでプレビューをインポートし、そこから組み立てます。デフォルトエクスポートは要りません。

```tsx file=src/components/Button.stories.tsx
import { expect, fn } from '@soroe/soroe/test';

import preview from '../../.soroe/preview';
import { Button } from './Button';

const meta = preview.meta({
  component: Button,
  args: { label: 'Save', onClick: fn() },
});

export const Primary = meta.story({ args: { primary: true } });

export const Secondary = meta.story();

// Starts from Primary's annotations and changes the size
export const PrimaryLarge = Primary.extend({ args: { size: 'large' } });

export const Clicked = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onClick).toHaveBeenCalled();
  },
});
```

meta が渡していない必須の props は、ストーリーで渡します。上の例で meta に `label` が無ければ、`meta.story()` は型エラーになります。

`meta.story()` には、`meta.story(() => <Button label="Hi" />)` のように render 関数だけを渡すこともできます。

`.extend()` のマージのしかたは Storybook と同じです。args は浅く、parameters は深くマージし（配列は置き換え）、デコレーター・
ローダー・`beforeEach`・タグは後ろに足します。

## ストーリーに付けるテスト {#tests-attached-to-a-story}

`<Story>.test(name, fn)` は、ストーリーの描画後に、play 関数と同じコンテキストで動くテストを追加します。テストはサイドバーで
ストーリーの下に出て（`test-fn` タグ付き）、`soroe test`、Vitest、bun test で実行されます。ドキュメントページには出ません。

```tsx file=src/components/LoginForm.stories.tsx
import { expect, fn } from '@soroe/soroe/test';

import preview from '../../.soroe/preview';
import { LoginForm } from './LoginForm';

const meta = preview.meta({ component: LoginForm, args: { onSubmit: fn() } });

export const Default = meta.story();

Default.test('rejects an invalid email', async ({ args, canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText('Email'), 'nope');
  await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
  await expect(canvas.getByRole('alert')).toBeVisible();
  await expect(args.onSubmit).not.toHaveBeenCalled();
});

Default.test('submits valid credentials', async ({ args, canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
  await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
  await expect(args.onSubmit).toHaveBeenCalledOnce();
});
```

## props ではない args {#args-that-are-not-props}

コンポーネントが受け取らない args がストーリーに必要なとき（`render` 関数で使う値など）は、`.type<{ args: … }>()` で宣言します。

```ts file=src/components/Alert.stories.ts
import preview from '../../.soroe/preview';

type Args = { message: string; tone: 'info' | 'error' };

const meta = preview.type<{ args: Args }>().meta({
  title: 'HTML/Alert',
  args: { message: 'Saved', tone: 'info' },
  render: ({ message, tone }) => `<p role="status" data-tone="${tone}">${message}</p>`,
});

export const Info = meta.story();
export const Failure = meta.story({ args: { tone: 'error', message: 'Failed' } });
```

## 合成後のストーリーを読む {#reading-the-composed-story}

`<Story>.composed` は、meta とプレビューをマージした後のストーリーで、最終的な `args`、`argTypes`、`parameters`、`tags` などを
持ちます。`<Story>.input` には、自分で書いたままの内容が入っています。カタログの外でストーリーを描画するには、
[ポータブルストーリー](../api/portable-stories.md)を使ってください。

## テストでストーリーを実行する {#running-a-story-in-a-test}

`<Story>.run()` は、ストーリーを描画して最後まで実行します。順番は、ローダー、`beforeEach`、play 関数、`afterEach` です。DOM と
レンダラーが必要で、レンダラーは一度だけ渡します。

```ts file=src/components/Alert.test.ts
import { expect, test } from 'bun:test';

import { setProjectAnnotations } from '@soroe/soroe';
import * as renderer from '@soroe/soroe/vanilla';

import preview from '../../.soroe/preview';
import { Failure } from './Alert.stories';

setProjectAnnotations(preview, { renderer });

test('a failure says so', async () => {
  await Failure.run();
  expect(document.body.textContent).toContain('Failed');
});
```

`run()` には `args` や `canvasElement` など、置き換えたいコンテキストの一部を渡せます
（[ポータブルストーリー](../api/portable-stories.md#running-a-story)）。

## 書き方を混ぜる {#mixing-styles}

ファクトリーのストーリーと CSF 3 のオブジェクトのストーリーは、同じプロジェクトに置けます。1 つのファイルではどちらかに揃えて
ください。CSF 3 からの書き換えは機械的にできます。`satisfies Meta<…>` とデフォルトエクスポートを `preview.meta(…)` に、
`export const X: Story = {…}` を `export const X = meta.story({…})` に置き換えます。

<!-- translated from: 7599fc9505e2 -->
