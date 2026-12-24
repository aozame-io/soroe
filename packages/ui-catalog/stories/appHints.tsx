/** @jsxImportSource #jsx */
/** What an installable web app says to its user, to copy: each takes what the app knows as props. */
import { Button, Dialog, DialogActions, InstallSteps, Notice, NoticeArea } from '@soroe/ui/preact';

export type InstallHintProps = {
  /** `prompt`: the browser asks when the button is pressed. `ios`, `mac`: only its own menu has it. `browser`: not from inside this app. */
  way: 'prompt' | 'ios' | 'mac' | 'browser';
  onInstall: () => void;
  /** Not now. The app keeps it, and does not ask again soon. */
  onLater: () => void;
};

export function InstallHint({ way, onInstall, onLater }: InstallHintProps) {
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

export type UpdateHintProps = {
  /** A new version is on the device, and the page still runs the old one. */
  ready: boolean;
  /** The new one is being started, where that takes a moment. */
  busy?: boolean;
  onUpdate: () => void;
};

export function UpdateHint({ ready, busy = false, onUpdate }: UpdateHintProps) {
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

export function OfflineHint({ online }: { online: boolean }) {
  return (
    // Always there, so that a screen reader reads what appears in it
    <div role="status">
      {online ? null : (
        <Notice tone="warning">
          You are offline. What you see may be old, and changes cannot be saved.
        </Notice>
      )}
    </div>
  );
}
