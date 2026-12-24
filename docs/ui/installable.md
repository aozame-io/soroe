# Installable web apps

_Added after 0.1.0-alpha.8 ([what's new](../whats-new.md))._

A web app can be put on the home screen or in the Dock, and open without a connection. Such an app has three things to tell its
user: that it can be installed, that a new version has arrived, and that there is no connection. This page shows how to say
them with the components.

The components only show it. Your app finds out the state and passes it in, so the samples take it as props. The
[catalog](https://aozame-io.github.io/soroe/demo/ui/) has them under "Examples / Installable app".

## Offer to install

Browsers install an app in two ways, and inside another app there is mostly none:

- **Chrome, Edge and Samsung Internet** tell the page that the app can be installed, with the event `beforeinstallprompt`. Keep
  the event, and call its `prompt()` when your button is pressed. The browser then asks the user
- **An iPhone or iPad, and Safari on a Mac** have it only in a menu. No page can open that menu, so show the steps
  with `InstallSteps`: `ios` for every browser on an iPhone or iPad, `mac` for Safari 17 or later on macOS 14 or later
- **A page that opened inside another app**, such as LINE or Instagram, usually cannot be installed. `browser` shows how to open
  it in the browser first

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

- Offer it once, where it helps, such as after the first order. Keep the answer in `onLater`, and do not ask someone again who said no
- Show nothing when the page is open as an app already: `matchMedia('(display-mode: standalone)').matches` is true then
- Show nothing where you know no way. Firefox, for example, has it in its own menu on Android, and does not tell the page

The steps alone, in the language of the [`UiProvider`](./languages.md):

```tsx file=src/Steps.tsx live
import { InstallSteps } from '@soroe/ui/react';

export default function Steps() {
  return <InstallSteps way="ios" />;
}
```

To say them in your own words, or in another language, give `installSteps` in the [`words`](./languages.md) of the provider. `{share}` in a
step is where the sign of the share button is drawn.

<!-- props: InstallSteps -->

## A new version has arrived

An open page runs the version it was loaded with, and an installed app may stay open for days. Say that a new version is there, and
let the user choose the moment.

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

- Never load the page again by yourself: what is typed and not saved would be lost
- `onUpdate` loads the page again. If your service worker waits for the old windows to close, first tell it to take over, and set
  `busy` until it has
- The hint stays until it is pressed
- With `Toasts` in your app, `useToast` does the same: `toast('A new version is here.', { action: { label: 'Reload', onPress: onUpdate } })`

## No connection

Say it above the content, for as long as it lasts, and leave the page as it is.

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

- Leave the `<div role="status">` on the page while it is empty: a screen reader only reads what appears in an element it
  already knows
- `navigator.onLine` and the events `online` and `offline` of the window tell the state. `false` is sure. `true` only means that there
  is some network, so a request can still fail
- For a page that cannot be shown at all, there is [`ErrorPage`](./components/feedback.md#a-page-that-cannot-be-shown) with `kind="offline"`

## What is checked

The samples were tried in Chrome on Linux, with the state set by hand.

**Not checked yet:** the steps on a real iPhone, iPad or Mac. They follow Apple's guides as they were in December 2026. The names in
the menus of other apps come from guides on the web. They differ from app to app and change, so the steps name the usual ones.
