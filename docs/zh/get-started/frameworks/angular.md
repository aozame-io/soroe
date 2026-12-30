# Angular

Angular 组件先由 Bun 打包器插件处理源码，再由 Angular 自己的 JIT 编译器在浏览器中编译。请将插件添加到项目根目录的 `bunfig.toml`，
开发服务器和 `soroe build` 都从那里读取：

```toml
[serve.static]
plugins = ["@soroe/soroe/plugins/angular"]
```

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'angular', stories: ['src/**/*.stories.ts'] });
```

Soroe 使用项目中安装的 Angular 包：`@angular/core`、`@angular/common`、`@angular/compiler` 和 `@angular/platform-browser`，
需要 20 或更高版本，并在 Angular 20、21 和 22 上做过测试。不使用 Angular CLI 及其构建器，因此无需安装其他东西。

独立组件和在 NgModule 中声明的组件都能运行，信号 API（`input()`、`model()`、`output()`、`viewChild()` 等）、`templateUrl`、
`styleUrl` 和 `styleUrls`（[安装编译器后](../../configure/styling-and-css.md)也可使用 Sass、Less 或 Stylus）、通过构造函数或
`inject()` 注入的服务、管道和指令也都支持。

```ts nocheck
// src/rating.component.ts
import { Component, input, model, output } from '@angular/core';

@Component({
  selector: 'app-rating',
  templateUrl: './rating.component.html',
  styleUrl: './rating.component.css',
})
export class RatingComponent {
  /** The text before the stars. */
  label = input('Rating');
  /** The picked rating. Two-way: `[(value)]`. */
  value = model(3);
  /** Emits the new rating when a star is picked. */
  rate = output<number>();

  pick(star: number) {
    this.value.set(star);
    this.rate.emit(star);
  }
}
```

```html
<!-- src/rating.component.html -->
<span>{{ label() }}</span>
@for (star of [1, 2, 3, 4, 5]; track star) {
<button type="button" [attr.aria-pressed]="star <= value()" (click)="pick(star)">
  {{ star }} ★
</button>
}
```

```css
/* src/rating.component.css */
button[aria-pressed='false'] {
  opacity: 0.5;
}
```

## 故事 {#stories}

故事的写法与 `@storybook/angular` 相同。没有 `render` 时，会把 args 中属于组件输入和输出的部分绑定后渲染，这里是
`<app-rating [label]="label" [value]="value" (rate)="rate($event)">`。两者都不是的 args 会设置到组件实例上。

```ts nocheck
// src/rating.stories.ts
import { argsToTemplate, type Meta, type StoryObj } from '@soroe/soroe/angular';
import { fn } from '@soroe/soroe/test';

import { RatingComponent } from './rating.component';

const meta: Meta<RatingComponent> = {
  title: 'Components/Rating',
  component: RatingComponent,
  tags: ['autodocs'],
  args: { label: 'Rating', value: 3, rate: fn() },
};
export default meta;

type Story = StoryObj<RatingComponent>;

export const Default: Story = {};

export const WithTemplate: Story = {
  render: (args) => ({
    props: args,
    template: `<p>How was it?</p><app-rating ${argsToTemplate(args)}></app-rating>`,
  }),
};
```

`render` 函数返回一个对象：

| 键                  | 内容                                                             |
| ------------------- | ---------------------------------------------------------------- |
| `props`             | 模板读取的值，以及事件绑定调用的函数                             |
| `template`          | 故事自己的模板。省略时，模板由组件生成                           |
| `moduleMetadata`    | 该故事使用的 `declarations`、`imports`、`providers` 和 `schemas` |
| `applicationConfig` | 传给 `bootstrapApplication` 的内容，例如整个故事的 `providers`   |
| `styles`            | 用于故事模板的 CSS                                               |

`argsToTemplate(args)` 为你自己写的模板生成绑定。它会略过值为 `undefined` 的 args，因此输入保持默认值。可用
`{ include: [...] }` 和 `{ exclude: [...] }` 选择 args。

修改控件时，新的 args 会发送给正在运行的组件，因此组件自身保存的状态会保留。模板、模块元数据或应用配置发生变化时，
故事会重新开始渲染。

## 装饰器 {#decorators}

`@soroe/soroe/angular` 导出 `@storybook/angular` 的三个装饰器：

```ts nocheck
// src/user-card.stories.ts
import { provideRouter } from '@angular/router';
import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
} from '@soroe/soroe/angular';

import { UserCardComponent } from './user-card.component';
import { UserCardModule } from './user-card.module';

const meta: Meta<UserCardComponent> = {
  component: UserCardComponent,
  decorators: [
    // What the story's component needs around it
    moduleMetadata({ imports: [UserCardModule] }),
    // Providers for the application: the router, HTTP, a store
    applicationConfig({ providers: [provideRouter([])] }),
    // Wraps the story's template: a function of the template, or a component
    componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`),
  ],
};
export default meta;
```

带有 `BrowserModule` 的模块（例如 `BrowserAnimationsModule`）只能由应用导入。写在 `moduleMetadata` 中时，它的 providers 会改为
交给应用，并给出指向 `applicationConfig` 的警告。

## 工作区设置 {#workspace-settings}

项目中有 `angular.json` 时，会应用构建选项中的以下各项：

| 选项                                    | 在目录中                                                 |
| --------------------------------------- | -------------------------------------------------------- |
| `styles`                                | 在 preview 文件之前加载到画布上                          |
| 含 `zone.js` 的 `polyfills`             | 加载 zone.js，并用它做变更检测                           |
| `polyfills`（文件）                     | 在 `styles` 之前加载到画布上                             |
| `assets`（文件夹）                      | 作为[静态文件](../../configure/images-and-assets.md)提供 |
| `stylePreprocessorOptions.includePaths` | Sass 在这里查找 `@use` 和 `@import`                      |

这些选项来自带有 `@storybook/angular` 目标（例如 `@storybook/angular:start-storybook`）的项目。该目标的选项会与其 `browserTarget`
所指构建的选项合并，相同的选项以该目标为准。没有这种目标的工作区，则读取其中的第一个应用。要读取其他项目，请写
`framework: { name: '@storybook/angular', options: { project: 'docs' } }`。

页面上没有 zone.js 时，故事以无 zone 的变更检测运行。与 Storybook 一样，带有 `@storybook/angular` 目标的项目在 Angular 20 中，
即使 `polyfills` 没有列出 zone.js 也会加载它；可以用 `experimentalZoneless` 更改是否加载。

zone.js 无法跟踪浏览器原生的 `await`。因此使用 zone.js 时，Soroe 会像 Angular CLI 一样，用项目中安装的 TypeScript 改写项目的 `async` 函数。
包中的 `async` 函数保持不变。

## 参数表 {#args-table}

[参数表](../../writing-docs/autodocs.md#docgen)和控件从组件的源码读取：输入、输出、属性、方法和查询，按 Storybook 显示的分区排列，
并带有类型、默认值和 JSDoc 注释。不需要 Compodoc。字面量联合类型和 `enum` 会得到单选或下拉控件。

已经在运行 Compodoc 的项目可以像在 Storybook 中一样，在 preview 文件里把它的输出交过来。此时表格的行由它生成：

```ts nocheck
// .soroe/preview.ts
import { setCompodocJson } from '@soroe/soroe/angular';

import docJson from '../documentation.json';

setCompodocJson(docJson);
```

## 从 `@storybook/angular` 迁移 {#coming-from-storybookangular}

在 `bunfig.toml` 中加入 [Storybook 兼容插件](../../migration.md)后，来自 `@storybook/angular` 和 `@storybook/angular-vite` 的导入会
解析到 `@soroe/soroe/angular`，配置中的 `framework: '@storybook/angular'` 会选择 Angular 渲染器。故事文件无需修改。

```toml
[serve.static]
plugins = ["@soroe/soroe/plugins/angular", "@soroe/soroe/storybook-compat"]
```

## 保存组件 {#saving-a-component}

保存组件、它的模板或样式会重新加载画布。Angular 会保留它编译过的类，因此无法就地替换。

## 尚未支持 {#not-supported-yet}

- 预先（AOT）编译。故事使用 JIT 编译器运行，因此构建出的目录中包含 `@angular/compiler`，模板是在打开故事时检查，
  而不是在构建目录时检查。
- 组件内联 `styles` 中的 Sass 或 Less（`inlineStyleLanguage`）。请使用 `styleUrl`。
- 带 `glob` 的 `assets` 条目。只提供整个文件夹。
- `tsconfig.json` 中不带扩展名的 `extends`（`"extends": "../../tsconfig.base"`）。Bun 不会从中读取 `paths` 和 `experimentalDecorators`。
  请写成 `../../tsconfig.base.json`。
- 没有 PostCSS 配置的 Tailwind。Angular CLI 会自行查找 `tailwind.config.js`；在这里，请添加包含该插件的
  [PostCSS 配置](../../configure/styling-and-css.md#postcss)。
- Nx 工作区（`project.json`）。请把样式放到 [preview 文件](../../configure/index.md)中。
- 替你运行 Compodoc（Storybook 构建器的 `compodoc: true`）。使用 Soroe 自己的 docgen，或你传给 `setCompodocJson` 的 JSON。
- Compodoc JSON 中的组件说明。使用类的 JSDoc 注释。
- Angular 的 [portable stories](../../api/portable-stories.md) 和 [Vitest 插件](../../writing-tests/integrations/vitest.md)。

以下几点是有意与 Storybook 不同：

- 参数表只在输入确实必填时（`input.required()`、`@Input({ required: true })`）才标为必填。使用 Compodoc 时，Storybook 会把所有
  非可选成员都标为必填。
- 私有和受保护的成员以及生命周期钩子（`ngOnInit` 等）不出现在参数表中。

<!-- translated from: dd6485ae408f -->
