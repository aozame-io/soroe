# 卡片和票券

像能拿在手里的卡片：信用卡、会员卡、票券。拖动时它跟着手指转动，快速一划就会翻面。光会像照在真卡片上一样移动。

```tsx file=src/Pass.tsx live=330
import { MemberCard } from '@soroe/ui/react';

export default function Pass() {
  return (
    <MemberCard
      organization="Harbor Climbing"
      holder="Mika Sato"
      number="2048-1177"
      rank="Gold"
      details={[{ label: 'Since', value: '2021' }]}
      finish="holo"
      color="#0b4a4f"
    >
      Show it at the door, together with your ID.
    </MemberCard>
  );
}
```

- 松开后，它会停在正面或背面朝前的位置。快速一划或按一下就会翻面
- 鼠标移到上面时它会稍微倾斜。手指上下移动时，页面照常滚动
- 下方的按钮也能翻面，供使用键盘、屏幕阅读器的人和无法拖动的人使用。加上 `withoutButton` 后按钮会消失，请提供其他方式
- 屏幕阅读器只读出看得见的那一面
- 对在系统中设置了减少动态效果的人，不会有摆动，会立即显示另一面

## 外观 {#what-it-looks-like}

所有卡片的外观都使用相同的 props：

- `color`：卡片的颜色。文字会自动变成黑色或白色。请选择深色或浅色：介于两者之间时，小字很难看清
- `image`：铺满正面的图片，在票券上则位于顶部
- `finish`：材质。`gloss` 像塑料，`matte` 像纸，`metal` 是金属，`holo` 带有彩虹的颜色
- `appears`：第一次出现在屏幕上时转着进入。适合刚添加的一张卡片，用在列表里就太多了
- `still`：只用于显示，适合卡片列表

卡片与所在位置同宽，最宽 22rem，形状与银行卡相同。内容放不下时，它会变高。

## 支付卡 {#payment-card}

`PaymentCard` 显示已保存的卡片，或正在输入的卡片。应用可以用 `side` 让它翻面，下面的例子在输入安全码时翻面。

```tsx file=src/Pay.tsx live=460
import { FormField, PaymentCard, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Pay() {
  const [number, setNumber] = useState('');
  const [code, setCode] = useState('');
  const [side, setSide] = useState<'front' | 'back'>('front');
  return (
    <form>
      <PaymentCard
        issuer="Northlight Bank"
        number={number}
        code={code}
        side={side}
        onSideChange={setSide}
      />
      <FormField label="Card number">
        {(control) => (
          <TextField
            {...control}
            inputMode="numeric"
            value={number}
            onFocus={() => setSide('front')}
            onChange={(e) => setNumber(e.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Security code">
        {(control) => (
          <TextField
            {...control}
            inputMode="numeric"
            value={code}
            onFocus={() => setSide('back')}
            onChange={(e) => setCode(e.currentTarget.value)}
          />
        )}
      </FormField>
    </form>
  );
}
```

- 它只用于显示：不保存也不发送卡号，也不检查卡号是否正确
- 已保存的卡片请传 `last4`。完整卡号应交给处理支付的公司，安全码绝不能保存
- 在真实的支付中，输入框常常来自那家公司，放在你的页面无法读取的框架里。这时卡片无法跟随输入，请在之后用 `last4` 显示
- `logo` 最初是空的。Visa、Mastercard 等标志归各公司所有，使用时有各自的规定

<!-- props: PaymentCard -->

## 会员卡 {#member-card}

`MemberCard` 用于会员、学生和员工。供扫描的内容用 `code` 放在背面，可以是 [`QrCode` 或 `Barcode`](./codes.md)，也可以是自己的图片。它在深色主题下也放在白底上，光不会从上面经过。

<!-- props: MemberCard -->

## 票券 {#ticket}

`Ticket` 的下方有票根。`used` 会撕下票根，并在票券上盖章。

```tsx file=src/Concert.tsx live=300
import { Button, Ticket } from '@soroe/ui/react';
import { useState } from 'react';

export default function Concert() {
  const [used, setUsed] = useState(false);
  return (
    <div>
      <Ticket
        kind="Admit one"
        title="Northern Lights Live"
        details={[
          { label: 'Doors', value: '18:30' },
          { label: 'Seat', value: 'A 12' },
        ]}
        stub="NL-0731-A12"
        color="#f6efe2"
        used={used}
      />
      <Button onClick={() => setUsed(!used)}>{used ? 'New ticket' : 'Let in'}</Button>
    </div>
  );
}
```

`used` 只改变外观。这张票是否还能入场，应在扫描代码时由你的服务器判断。

<!-- props: Ticket -->

## 你自己的卡片 {#your-own-card}

`TiltCard` 是没有任何内容的卡片：正面和 `back` 都可以放任何内容。没有背面时，它会倾斜并弹回，但不会翻面。

```tsx file=src/Library.tsx live=300
import { TiltCard } from '@soroe/ui/react';

export default function Library() {
  return (
    <TiltCard label="Library card" color="#12355b" back="Return it at any desk.">
      <strong>City Library</strong>
      <span>Borrow up to ten books</span>
    </TiltCard>
  );
}
```

卡片上的链接和按钮照常可用：按它们不会让卡片翻面。

<!-- props: TiltCard -->

<!-- translated from: 8379b82eaad8 -->
