# 图标选择器

`IconPicker` 让应用的用户从 [Soroe 的图标](../icons.md)中选择一个，并选定样式和颜色，用于用户自己创建的文件夹、标签或项目。`IconPickerButton` 是显示所选图标的按钮，按下后在旁边打开选择器。`PickedIcon` 绘制选中的图标。

```tsx file=src/FolderIcon.tsx live=560
import { IconPicker, PickedIcon, type IconValue } from '@soroe/ui/react';
import { useState } from 'react';

export default function FolderIcon() {
  const [icon, setIcon] = useState<IconValue>({ name: 'FolderIcon', color: '#3178d8' });
  return (
    <>
      <p>
        <PickedIcon {...icon} size={24} /> Travel
      </p>
      <IconPicker value={icon} onChange={setIcon} />
    </>
  );
}
```

选择器给出一个值：图标的名称、样式和颜色。它是纯文本，可以原样存入数据库。

```json
{ "name": "FolderIcon", "iconStyle": "solid", "color": "#3178d8" }
```

按下图标时，以及所选图标的样式或颜色改变时，会调用 `onChange`。在选择图标之前，选择器会记住样式和颜色，并用于之后选中的图标。尚未选择时传入 `value={null}`。

<!-- props: IconPicker -->

## 绘制选中的图标 {#drawing}

`PickedIcon` 接收这个值并绘制图标，大小与周围的文字相同，也可以用 `size` 指定。图形在第一个图标显示时加载，在此之前它的位置是空的。图标单独表达含义时请传入 `label`；否则屏幕阅读器会跳过它。

保存的值可能会失效，例如图标改名之后。不存在的图标名称什么也不绘制，不存在的样式则保持主题的样式。

编写应用时就已确定的图标不需要它：从 `@soroe/icons` 导入该图标，应用就只包含一个图形，而不是全部。

<!-- props: PickedIcon -->

## 颜色 {#colors}

第一种颜色是图标周围文字的颜色（`currentColor`），随主题变化。其后的七种颜色介于明暗之间：每种颜色在浅色和深色主题的表面上对比度都不低于 3:1，因此图标在两种主题中保持同样的颜色。最后的按钮打开一个面板，可以调出任何其他颜色，那种颜色的对比度不会被检查。

用 `colors` 传入品牌的颜色。`onlyColors` 会去掉选择其他颜色的按钮。

```tsx file=src/LabelIcon.tsx live=420
import { IconPicker } from '@soroe/ui/react';

const BRAND = [
  { value: '#0e8a8a', title: 'Lagoon' },
  { value: '#c9660a', title: 'Amber' },
];
const ICONS = ['StarIcon', 'HeartIcon', 'FlagIcon', 'BookmarkIcon', 'TagIcon'];

export default function LabelIcon() {
  return (
    <IconPicker
      icons={ICONS}
      iconStyles={['solid', 'line']}
      colors={BRAND}
      onlyColors
      style={{ height: 'auto' }}
    />
  );
}
```

`icons` 只保留您列出的图标。如果图标不需要自己的颜色，请传入 `colors={[]}` 和 `onlyColors`。

## 样式 {#styles}

共有六种：`line`、`solid`、`duotone`、`sharp`、`thin` 和 `bold`。选择器中的所有图标都以当前的样式和颜色显示。值中始终带有样式，因此在 `iconStyle` 不同的[主题](../theming.md)中，图标的外观也不变。如果要由主题决定，请从传给 `PickedIcon` 的值中去掉 `iconStyle`。`iconStyles` 只保留部分样式；只有一种时不显示选择栏。

## 搜索 {#search}

名称和搜索词有英语、日语和中文，依次由选择器的 `locale`、[`UiProvider`](../languages.md) 或页面的语言决定。其他语言使用英语。在日语和中文中，用英语单词也能找到图标，用 `StarIcon` 这样的组件名称也可以。

## 打开选择器的按钮 {#button}

`IconPickerButton` 显示所选的图标，并在弹出层中打开选择器，焦点放在搜索框。按下图标后关闭。更改样式和颜色时不会关闭。`label` 是按钮的名称：请写明图标的用途。

```tsx file=src/ProjectName.tsx live=120
import { IconPickerButton, Stack, type IconValue } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProjectName() {
  const [icon, setIcon] = useState<IconValue | null>(null);
  return (
    <Stack row gap="s">
      <IconPickerButton label="Icon of the project" value={icon} onChange={setIcon} />
      <span>Summer campaign</span>
    </Stack>
  );
}
```

<!-- props: IconPickerButton -->

## 键盘 {#keyboard}

- 在搜索框中，下箭头键移到图标，Enter 选择找到的第一个
- 在图标中，方向键像在网格中一样移动，Home 和 End 移到行的两端，在第一行按上箭头键回到搜索框
- Tab 键只停在一个图标上：起初是选中的图标，之后是最后离开的图标
- 样式和颜色是单选按钮：用方向键选择

## 加载的内容 {#what-is-loaded}

压缩后，图形约 10 KB，名称约 4 到 9 KB。它们不包含在组件中：第一个选择器或 `PickedIcon` 显示时才加载，两者都不使用的应用不会加载它们。如果没有加载成功，选择器会说明，并提供重试按钮。

服务器会为 `PickedIcon` 输出一个空的位置，由浏览器填入图形。在浏览器不运行脚本的地方，例如邮件或只用 hono/jsx 的页面，请按名称从 `@soroe/icons` 中取出图标。

```tsx file=src/ServerIcon.tsx
import * as icons from '@soroe/icons/react';

const all = new Map(Object.entries(icons));

export function ServerIcon({ name, color }: { name: string; color: string }) {
  const Drawn = all.get(name);
  return Drawn === undefined ? null : <Drawn color={color} />;
}
```

**尚未支持**：应用自己的图标，以及最近使用的图标列表。

<!-- translated from: b304d8378b90 -->
