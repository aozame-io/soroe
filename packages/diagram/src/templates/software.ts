/** Drawings to begin with: how software is built, and what its parts say to each other. */
import { fromMermaid, fromText, type Template } from './template';

export const SOFTWARE: readonly Template[] = [
  {
    kind: 'software',
    words: {
      en: ['Parts of a system', 'Browser', 'Web', 'API', 'Data', 'Cache', 'Jobs', 'Worker', 'Mail'],
      ja: [
        'システムの構成',
        'ブラウザー',
        'Web',
        'API',
        'データ',
        'キャッシュ',
        'ジョブ',
        'ワーカー',
        'メール',
      ],
      zh: ['系统架构', '浏览器', 'Web', 'API', '数据', '缓存', '任务队列', '后台进程', '邮件'],
    },
    draw: fromMermaid(`flowchart LR
user([$1]):::blue --> web[$2] --> api[$3]:::purple
api --> data[($4)]:::green
api --> cache[($5)]:::green
api --> jobs[[$6]]:::orange --> worker[$7]:::purple
worker --> mail[$8]:::blue`),
  },
  {
    kind: 'software',
    words: {
      en: [
        'From the code to the release',
        'Build',
        'Release',
        'Push',
        'Test',
        'Package',
        'Staging',
        'Good?',
        'yes',
        'Live',
      ],
      ja: [
        'コードから公開まで',
        'ビルド',
        '公開',
        'プッシュ',
        'テスト',
        'パッケージ',
        '検証環境',
        '問題ない？',
        'はい',
        '本番環境',
      ],
      zh: [
        '从代码到发布',
        '构建',
        '发布',
        '推送',
        '测试',
        '软件包',
        '预发布环境',
        '没问题？',
        '是',
        '生产环境',
      ],
    },
    draw: fromMermaid(`flowchart LR
subgraph build [$1]
  push([$3]):::blue --> test[$4] --> pack[($5)]:::green
end
subgraph release [$2]
  staging[$6] --> ask{$7}:::yellow -- $8 --> live([$9]):::green
end
pack --> staging`),
  },
  {
    kind: 'software',
    words: {
      en: [
        'Signing in, step by step',
        'Person',
        'Page',
        'Server',
        'name and password',
        'sign in',
        'session',
        'home page',
      ],
      ja: [
        'ログインのやりとり',
        '利用者',
        'ページ',
        'サーバー',
        '名前とパスワード',
        'ログイン',
        'セッション',
        'ホーム画面',
      ],
      zh: ['登录的交互', '用户', '页面', '服务器', '用户名和密码', '登录', '会话', '主页'],
    },
    draw: fromText(`sequenceDiagram
actor u as $1
participant p as $2
participant s as $3
u->>p: $4
p->>+s: $5
s-->>-p: $6
p-->>u: $7`),
  },
  {
    kind: 'software',
    words: {
      en: [
        'States of an article',
        'Draft',
        'In review',
        'Published',
        'hand in',
        'send back',
        'approve',
        'take down',
      ],
      ja: [
        '記事の状態',
        '下書き',
        'レビュー中',
        '公開中',
        '提出する',
        '差し戻す',
        '承認する',
        '取り下げる',
      ],
      zh: ['文章的状态', '草稿', '审核中', '已发布', '提交', '退回', '通过', '下架'],
    },
    draw: fromMermaid(`stateDiagram-v2
state "$1" as draft
state "$2" as review
state "$3" as live
[*] --> draft
draft --> review: $4
review --> draft: $5
review --> live: $6
live --> [*]: $7
class draft yellow
class review blue
class live green`),
  },
  {
    kind: 'software',
    words: {
      en: ['Classes', 'places', 'has'],
      ja: ['クラス図', '注文する', '含む'],
      zh: ['类图', '下单', '包含'],
    },
    draw: fromMermaid(`classDiagram
class Customer {
  +name: string
  +email: string
  +orders() Order[]
}
class Order {
  +number: int
  +date: Date
  +total() Money
}
class Item {
  +product: string
  +count: int
}
Customer --> Order : $1
Order *-- Item : $2
cssClass "Customer" blue
cssClass "Order" green
cssClass "Item" yellow`),
  },
  {
    kind: 'software',
    words: {
      en: ['Tables of a database', 'places', 'has', 'is in'],
      ja: ['データベースの表', '注文する', '含む', '入っている'],
      zh: ['数据库表', '下单', '包含', '属于'],
    },
    draw: fromMermaid(`erDiagram
customer ||--o{ order : $1
order ||--|{ item : $2
product ||--o{ item : $3
customer {
  int id PK
  text name
  text email
}
order {
  int id PK
  int customer_id FK
  date ordered_on
}
item {
  int order_id FK
  int product_id FK
  int count
}
product {
  int id PK
  text name
  int price
}
class customer blue
class order green
class item yellow
class product purple`),
  },
];
