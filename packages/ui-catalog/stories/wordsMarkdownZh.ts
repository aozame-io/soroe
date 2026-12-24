/** The Chinese of the texts in the Markdown stories (./wordsZh.ts has the others). */
import { COMMENT, GUIDE, NOTE, TABLE } from './markdownTexts';

export const zhMarkdown = {
  [GUIDE]: `# 泡茶

好茶需要**新鲜的水**和一点耐心。下面的时间适用于*散茶*；
茶包大约早一分钟泡好。

## 需要准备

- 茶壶或带盖的杯子
- 刚烧开的水
- 每杯 2 g 茶叶

## 步骤

1. 用热水温壶，然后倒掉
2. 放入茶叶，倒入热水
3. 等待，然后用滤网倒出

> 仍在沸腾的水会让绿茶发苦。先静置一分钟。

在命令行设置计时器：

\`\`\`sh
sleep 180 && echo "茶泡好了"
\`\`\`

更多内容见[茶的指南](https://example.com/tea)，在应用中也可以按 \`Ctrl\` + \`T\`。`,
  [TABLE]: `## 本周

| 茶 | 水温 | 分钟 |
| :-- | :-: | --: |
| 绿茶 | 80 °C | 2 |
| 红茶 | 95 °C | 4 |
| 花草茶 | 100 °C | 5–7 |

- [x] 订购绿茶
- [x] 清洗茶壶
- [ ] 试试~~乌龙茶~~花草茶`,
  [COMMENT]: `# 谢谢！
这个方法对我有用。
有一点：第 2 步里的链接失效了。

<script>alert('hello')</script>
<img src="x" onerror="alert('hello')">

[点击这里](javascript:alert('hello'))看看我的意思。
![我的杯子的照片](https://example.com/cup.jpg)`,
  [NOTE]: `开会用的茶

- 订购**绿茶**
- 问问谁要加*牛奶*
- 把杯子洗干净`,
  Note: '备注',
  Comment: '评论',
  'Markdown works here.': '这里可以写 Markdown。',
  'Write a comment first.': '请先写评论。',
  'Lists and links work here.': '这里可以用列表和链接。',
  'Write here': '写在这里',
};
