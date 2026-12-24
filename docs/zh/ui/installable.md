# 可安装的网页应用

_0.1.0-alpha.8 之后新增（[更新内容](../whats-new.md)）_

网页应用可以添加到主屏幕或程序坞，没有网络也能打开。这样的应用有三件事要告诉用户：可以安装、有新版本、当前离线。本页说明如何用组件来提示。

组件只负责显示。状态由你的应用取得后传入，所以示例都通过 props 接收。[组件目录](https://aozame-io.github.io/soroe/demo/ui/)的“示例 / 可安装的应用”里有这些示例。

## 建议安装 {#offer-to-install}

浏览器安装应用的方式有两种，而在其他应用里打开的页面通常没有安装方式：

- **Chrome、Edge 和 Samsung Internet** 通过 `beforeinstallprompt` 事件告诉页面可以安装。把事件保存下来，在用户按下你的按钮时调用它的 `prompt()`，然后由浏览器询问用户
- **iPhone 和 iPad，以及 Mac 上的 Safari** 只在菜单里提供安装。页面无法打开这个菜单，所以用 `InstallSteps` 显示步骤：iPhone 和 iPad 上的任何浏览器用 `ios`，macOS 14 及以上的 Safari 17 及以上用 `mac`
- **在 LINE、Instagram 等其他应用里打开的页面** 通常无法安装。用 `browser` 显示如何先在浏览器中重新打开

```tsx file=src/InstallHint.tsx
import { Button, Dialog, DialogActions, InstallSteps, Notice } from '@soroe/ui/react';

type Props = {
  way: 'prompt' | 'ios' | 'mac' | 'browser';
  onInstall: () => void;
  onLater: () => void;
};

export function InstallHint({ way, onInstall, onLater }: Props) {
  return (
    <>
      <Notice
        title="Use it as an app"
        onClose={onLater}
        actions={
          way === 'prompt' ? (
            <Button onClick={onInstall}>Install</Button>
          ) : (
            <Button opens="install-steps">Show how</Button>
          )
        }
      >
        It opens in a window of its own, also without a connection.
      </Notice>
      {way === 'prompt' ? null : (
        <Dialog id="install-steps" title="Use it as an app">
          <InstallSteps way={way} />
          <DialogActions>
            <Button closes="install-steps">Close</Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
```

- 只在有用的时候建议一次，例如第一次下单之后。在 `onLater` 中保存用户的回答，不要再问已经拒绝的人
- 页面已经作为应用打开时，什么都不要显示。这时 `matchMedia('(display-mode: standalone)').matches` 为 true
- 不知道安装方法时，什么都不要显示。例如 Android 上的 Firefox 在自己的菜单里提供安装，不会告诉页面

只显示步骤，语言跟随 [`UiProvider`](./languages.md)：

```tsx file=src/Steps.tsx live
import { InstallSteps } from '@soroe/ui/react';

export default function Steps() {
  return <InstallSteps way="ios" />;
}
```

要使用自己的说法或其他语言，请在提供者的 [`words`](./languages.md) 中传入 `installSteps`。步骤中 `{share}` 的位置会画出共享按钮的图标。

<!-- props: InstallSteps -->

## 有新版本 {#a-new-version-has-arrived}

打开的页面一直运行加载时的版本，而安装的应用可能连续打开好几天。告诉用户有新版本，由用户选择更新的时机。

```tsx file=src/UpdateHint.tsx
import { Button, Notice, NoticeArea } from '@soroe/ui/react';

type Props = { ready: boolean; busy?: boolean; onUpdate: () => void };

export function UpdateHint({ ready, busy = false, onUpdate }: Props) {
  return (
    <NoticeArea>
      {ready ? (
        <Notice
          title="A new version is here"
          actions={
            <Button busy={busy} onClick={onUpdate}>
              Reload
            </Button>
          }
        >
          Save what you are writing first.
        </Notice>
      ) : null}
    </NoticeArea>
  );
}
```

- 不要自行重新加载页面：正在输入而没有保存的内容会丢失
- `onUpdate` 重新加载页面。如果你的 Service Worker 会等旧窗口关闭，请先通知它接管，并在接管完成之前设置 `busy`
- 提示会一直显示到按下按钮为止
- 应用里有 `Toasts` 时，也可以用 `useToast`：`toast('A new version is here.', { action: { label: 'Reload', onPress: onUpdate } })`

## 没有网络连接 {#no-connection}

离线期间，一直在内容上方提示，页面保持原样。

```tsx file=src/OfflineHint.tsx
import { Notice } from '@soroe/ui/react';

export function OfflineHint({ online }: { online: boolean }) {
  return (
    <div role="status">
      {online ? null : (
        <Notice tone="warning">
          You are offline. What you see may be old, and changes cannot be saved.
        </Notice>
      )}
    </div>
  );
}
```

- `<div role="status">` 为空时也要留在页面上：屏幕阅读器只会读出它已经知道的元素里新出现的内容
- 通过 `navigator.onLine` 以及 window 的 `online` 和 `offline` 事件可以知道状态。`false` 是确定的；`true` 只表示有某个网络，请求仍然可能失败
- 页面完全无法显示时，使用 `kind="offline"` 的 [`ErrorPage`](./components/feedback.md#a-page-that-cannot-be-shown)

## 检查了什么 {#what-is-checked}

示例在 Linux 上的 Chrome 中试过，状态由手动切换。

**尚未检查：** 没有在真正的 iPhone、iPad 或 Mac 上试过这些步骤。步骤依据 2026 年 12 月的 Apple 指南。其他应用菜单里的名称来自网上的说明；它们因应用而异，也会变化，所以步骤里写的是常见的名称。

<!-- translated from: 727e5587f8e2 -->
