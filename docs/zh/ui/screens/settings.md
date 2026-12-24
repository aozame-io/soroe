# 设置页面

_0.0.5 之后新增（[更新内容](../../whats-new.md)）_

账号和团队的设置页面，共九页，全部由组件搭成。可以在
[组件目录](https://aozame-io.github.io/soroe/demo/ui/?path=/story/examples-account-settings--profile)中打开，并从
[`packages/ui-catalog/stories/settings/`](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/settings)
复制文件。示例不会向任何地方发送数据：`shared.ts` 中的 `later` 就是放置应用请求的位置。

## 页面 {#the-pages}

| 页面            | 包含的内容                                   | 保存方式                                 |
| --------------- | -------------------------------------------- | ---------------------------------------- |
| 个人资料        | 头像、姓名、个人简介、网站                   | 用按钮一起保存；头像在自己的对话框中保存 |
| 账号            | 邮箱地址、密码、删除账号                     | 各自的表单或对话框                       |
| 外观            | 主题、语言、文字大小                         | 立即生效                                 |
| 通知            | 全部暂停的开关、各主题的邮件和推送、邮件摘要 | 立即生效                                 |
| 安全            | 两步验证和备用验证码、通行密钥、已登录的设备 | 每一步都会询问或确认                     |
| 隐私与数据      | 谁可以查看个人资料、使用数据、导出数据       | 立即生效；导出文件通过邮件送达           |
| 成员            | 角色、移除成员、邀请                         | 立即生效，可以撤销                       |
| 套餐与账单      | 套餐、付款方式、账单                         | 用先确认的按钮更改                       |
| 应用与 API 密钥 | 已连接的应用、API 密钥                       | 各自的对话框                             |

宽窗口中页面列表位于侧边，上方的搜索也能按页面里的设置名称找到页面。760px 以下没有侧边：页面从页面列表开始，每次进入一个页面，
并带有返回链接。

## 每项设置一行 {#a-row-for-each-setting}

`SettingRow` 是一项设置：标题、会改变什么的说明，以及行尾的控件。连续排列的行之间会有分隔线，所以直接放入 `Card` 即可。
空间不够时，控件会自动移到文字下方。

```tsx file=src/Notifications.tsx live
import { Button, Card, Select, SettingRow, Switch } from '@soroe/ui/react';

export default function Notifications() {
  return (
    <Card>
      <SettingRow title="Weekly summary" description="One email on Monday morning.">
        {(control) => <Switch {...control} defaultChecked />}
      </SettingRow>
      <SettingRow title="First day of the week">
        {(control) => (
          <Select {...control} defaultValue="Monday">
            <option>Monday</option>
            <option>Sunday</option>
          </Select>
        )}
      </SettingRow>
      <SettingRow title="Password" description="Changed 3 months ago.">
        <Button>Change…</Button>
      </SettingRow>
    </Card>
  );
}
```

- 需要标签的控件用函数绘制。标题会成为它的标签，所以点按标题也能切换开关，说明也会一并朗读
- `Button` 自带名称，直接传入即可
- 一行里有两个控件时（例如邮件和推送），各自都要有标签，并放在以该行命名的分组中

<!-- props: SettingRow -->

## 立即生效，还是用按钮保存 {#at-once-or-with-a-button}

一项设置要么立即生效，要么用按钮保存。一个页面只放其中一种，并在页面上写明是哪一种。

- **立即生效**：`Switch`、`Select` 或 `SegmentedControl`。没有按钮，也没有提示条。如果服务器拒绝，控件会恢复原状，并用提示消息说明：
  绝不能显示服务器上没有的状态
- **用按钮保存**：文本框，以及需要一起处理的内容。按下按钮之前不会发送任何数据
- **独立的表单**：密码、邮箱地址、套餐。它们各有自己的按钮，绝不和其他内容一起保存

## 未保存的更改 {#unsaved-changes}

页面上有内容被更改时，`UnsavedBar` 就会出现，页面滚动时它始终停在窗口底部。放在表单内时，它的按钮会提交该表单。

```tsx file=src/TeamName.tsx live=220
import { BusyArea, Card, FormField, Stack, TextField, UnsavedBar } from '@soroe/ui/react';
import { useState } from 'react';

export default function TeamName() {
  const [saved, setSaved] = useState('Our team');
  const [name, setName] = useState(saved);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        // Your request goes here
        setTimeout(() => {
          setSaved(name);
          setBusy(false);
        }, 800);
      }}
    >
      <Stack>
        <BusyArea busy={busy}>
          <Card>
            <FormField label="Name of the team">
              {(control) => (
                <TextField
                  {...control}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </FormField>
          </Card>
        </BusyArea>
        <UnsavedBar open={name !== saved} busy={busy} onReset={() => setName(saved)} />
      </Stack>
    </form>
  );
}
```

- 保存期间使用 `busy`：按钮显示为等待状态，再次按下不会有任何反应。请把字段放在传入相同 `busy` 的
  `BusyArea` 中，使发送的内容与字段显示的内容一致，焦点也留在原来的字段里
- 未能保存时传入 `error`：提示条会说明原因，已输入的内容会保留
- 焦点在提示条内时提示条消失，焦点会回到原来的字段
- 有未保存的更改时离开页面，会先询问：应用内的链接使用 `ConfirmDialog`，关闭标签页时使用浏览器自己的确认（`beforeunload`）。
  示例在 `settingsApp.tsx` 中两种都做了

<!-- props: UnsavedBar -->

## 只显示一次的内容 {#things-that-are-shown-once}

API 密钥和两步验证的备用验证码，只在创建后显示一次。

- 对话框首先用 `Notice` 说明这一点
- 值放在 `CodeBlock` 中，并配有 `CopyButton`，按一下即可复制
- 只有勾选（`I have copied the key`）之后对话框才会关闭，按 Escape 也不会关闭
- 之后的列表只显示密钥的开头，以及创建时间和上次使用时间

## 无法撤销的操作 {#things-that-cannot-be-undone}

- 移除通行密钥、退出其他设备、删除密钥：用 `ConfirmDialog` 确认，按钮上写明它会做什么
- 删除账号：必须输入邮箱地址，文字中还要说明在多长时间内可以取消
- 更改角色：不询问，但提示消息中有撤销按钮

## 状态 {#the-states}

| 状态         | 示例显示的内容                                             |
| ------------ | ---------------------------------------------------------- |
| 加载中       | 页面位置显示 `Skeleton`，并向屏幕阅读器说明 `Loading`      |
| 页面未能加载 | 带 `onRetry` 的 `LoadError`                                |
| 保存中       | 提示条的按钮显示为等待状态，字段被停用                     |
| 已保存       | 提示条消失，提示消息显示 `Saved.`                          |
| 未能保存     | 提示条说明原因。立即生效的设置会恢复原状，并用提示消息说明 |
| 未保存就离开 | 对话框询问，焦点位于留在页面的按钮上                       |

每种状态在[示例 / 账号设置](https://aozame-io.github.io/soroe/demo/ui/?path=/story/examples-account-settings--saving)下
都有各自的 story。

## 示例留给你的部分 {#what-the-sample-leaves-to-you}

- 请求，以及服务器允许什么：示例中所有 `later` 的位置
- 头像的存放位置：`AvatarUpload` 的 `onSave` 会以 `Blob` 传入裁剪并缩小后的图片
- 两步验证的二维码：传给 [`QrCode`](../components/codes.md) 的地址由你的服务器生成，并在旁边以文字形式显示密钥
- 付款：卡号在支付服务的页面上输入，绝不在你自己的表单中输入

<!-- translated from: 38a4348f84ea -->
