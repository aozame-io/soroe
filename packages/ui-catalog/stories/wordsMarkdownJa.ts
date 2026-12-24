/** The Japanese of the texts in the Markdown stories (./wordsJa.ts has the others). */
import { COMMENT, GUIDE, NOTE, TABLE } from './markdownTexts';

export const jaMarkdown = {
  [GUIDE]: `# お茶のいれ方

おいしいお茶には、**くみたての水**と少しの待ち時間が要ります。下の時間は*茶葉*のものです。
ティーバッグなら 1 分ほど早く出ます。

## 用意するもの

- 急須か、ふた付きのカップ
- 沸かしたてのお湯
- 1 杯につき茶葉 2 g

## 手順

1. 急須をお湯で温め、そのお湯を捨てる
2. 茶葉とお湯を入れる
3. 待ってから、茶こしを通して注ぐ

> 沸騰したままのお湯でいれると、緑茶は苦くなります。1 分置いてから使います。

コマンドラインでタイマーをかけます。

\`\`\`sh
sleep 180 && echo "お茶が入りました"
\`\`\`

詳しくは[お茶のガイド](https://example.com/tea)へ。アプリでは \`Ctrl\` + \`T\` でも開けます。`,
  [TABLE]: `## 今週

| お茶 | お湯 | 分 |
| :-- | :-: | --: |
| 緑茶 | 80 °C | 2 |
| 紅茶 | 95 °C | 4 |
| ハーブティー | 100 °C | 5–7 |

- [x] 緑茶を注文する
- [x] 急須を洗う
- [ ] ~~烏龍茶~~ハーブのブレンドを試す`,
  [COMMENT]: `# ありがとうございます！
この方法でうまくいきました。
1 つだけ。手順 2 のリンクが切れています。

<script>alert('hello')</script>
<img src="x" onerror="alert('hello')">

どういうことかは[ここをクリック](javascript:alert('hello'))してください。
![私のカップの写真](https://example.com/cup.jpg)`,
  [NOTE]: `打ち合わせのお茶

- **緑茶**を注文する
- *牛乳*が要る人を聞く
- カップを洗う`,
  Note: 'メモ',
  Comment: 'コメント',
  'Markdown works here.': 'Markdown で書けます。',
  'Write a comment first.': '先にコメントを書いてください。',
  'Lists and links work here.': 'リストとリンクが使えます。',
  'Write here': 'ここに書きます',
};
