/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Button, Stack } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { InstallHint, OfflineHint, UpdateHint, type InstallHintProps } from './appHints';
import { inEnglish } from './language';

/**
 * What a web app that can be installed and works offline says to its user. Whole samples to copy, made of
 * `Notice`, `Dialog` and `InstallSteps`: the code is in `packages/ui-catalog/stories/appHints.tsx`.
 *
 * - They take what the app knows as props. Nothing here talks to the browser or to a service worker
 * - Offer to install once, where it helps, and not again to someone who said no
 * - Never load the page again by yourself: what is typed and not saved would be lost
 * - Say that it is offline in the page, and leave the page as it is. For a page that cannot be shown at all there is `ErrorPage` with `kind="offline"`
 */
const meta: Meta = { title: 'Examples/Installable app' };
export default meta;

function Installing({ way }: Pick<InstallHintProps, 'way'>) {
  const [said, setSaid] = useState('');
  const [isLater, setIsLater] = useState(false);
  const later = (): void => {
    setIsLater(true);
    setSaid('Not asked again.');
  };
  return (
    <Stack>
      {isLater ? null : (
        <InstallHint way={way} onInstall={() => setSaid('The browser asks now.')} onLater={later} />
      )}
      <p role="status">{said}</p>
    </Stack>
  );
}

/** Chrome and Edge ask when the button is pressed. */
export const Install: StoryObj = {
  render: () => <Installing way="prompt" />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Install' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('The browser asks now.');
  }),
};

/** On an iPhone the button opens the steps. */
export const InstallFromMenu: StoryObj = {
  render: () => <Installing way="ios" />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show how' }));
    const dialog = canvas.getByRole('dialog', { name: 'Use it as an app' });
    await expect(dialog).toHaveTextContent('Choose “Add to Home Screen”');
  }),
};

function Updating() {
  const [state, setState] = useState<'old' | 'ready' | 'busy' | 'new'>('old');
  const update = (): void => {
    setState('busy');
    // Stands in for the new version that starts. A real page loads again here
    setTimeout(() => setState('new'), 600);
  };
  return (
    <>
      <Button disabled={state !== 'old'} onClick={() => setState('ready')}>
        Let a new version arrive
      </Button>
      <UpdateHint
        ready={state === 'ready' || state === 'busy'}
        busy={state === 'busy'}
        onUpdate={update}
      />
    </>
  );
}

/** It stays until it is pressed: nobody can be sure to reach the button in a few seconds. */
export const NewVersion: StoryObj = {
  render: () => <Updating />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Let a new version arrive' }));
    await expect(await canvas.findByText('A new version is here')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Reload' }));
    await waitFor(() => expect(canvas.queryByText('A new version is here')).toBeNull());
  }),
};

function Connection() {
  const [isOnline, setIsOnline] = useState(true);
  return (
    <Stack>
      <OfflineHint online={isOnline} />
      <Button onClick={() => setIsOnline(!isOnline)}>
        {isOnline ? 'Lose the connection' : 'Connect again'}
      </Button>
    </Stack>
  );
}

/** Above the content, for as long as there is no connection. */
export const Offline: StoryObj = {
  render: () => <Connection />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.click(canvas.getByRole('button', { name: 'Lose the connection' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('You are offline.');
  }),
};
