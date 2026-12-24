/** @jsxImportSource #jsx */
import { LaptopIcon, SmartphoneIcon } from '@soroe/icons';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Heading,
  SettingRow,
  Stack,
  useToast,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { TwoStepSetup } from './twoStep';

type Device = { id: string; title: string; where: string; phone?: boolean; here?: boolean };

const DEVICES: readonly Device[] = [
  { id: 'mac', title: 'Chrome on macOS', where: 'Tokyo, Japan. Active now.', here: true },
  {
    id: 'phone',
    title: 'Safari on iPhone',
    where: 'Tokyo, Japan. Last active yesterday.',
    phone: true,
  },
  { id: 'win', title: 'Edge on Windows', where: 'Osaka, Japan. Last active 12 days ago.' },
];

type Passkey = { id: string; title: string; added: string };

const PASSKEYS: readonly Passkey[] = [
  { id: 'mac', title: 'MacBook Air', added: 'Added on December 2, 2026.' },
];

function Passkeys() {
  const toast = useToast();
  const [keys, setKeys] = useState(PASSKEYS);
  const [asked, setAsked] = useState<Passkey>();
  return (
    <Card
      title="Passkeys"
      level={2}
      actions={
        <Button
          onClick={() => {
            // A real app asks the browser here: navigator.credentials.create(...)
            setKeys((all) => [
              ...all,
              { id: String(all.length), title: 'This device', added: 'Added today.' },
            ]);
            toast('The passkey is added.', { tone: 'success' });
          }}
        >
          Add a passkey
        </Button>
      }
    >
      {keys.length === 0 ? (
        <SettingRow
          title="No passkeys yet"
          description="A passkey signs you in with your fingerprint, your face or the lock of your device."
        />
      ) : null}
      {keys.map((key) => (
        <SettingRow key={key.id} title={key.title} description={key.added}>
          <Button opens="remove-passkey" onClick={() => setAsked(key)}>
            Remove…
          </Button>
        </SettingRow>
      ))}
      <ConfirmDialog
        id="remove-passkey"
        title="Remove the passkey?"
        description="You can no longer sign in with it. Your password still works."
        confirmLabel="Remove"
        tone="danger"
        onConfirm={() => setKeys((all) => all.filter(({ id }) => id !== asked?.id))}
      />
    </Card>
  );
}

/** Where the account is signed in. This device is marked, and cannot be signed out from here. */
function Devices() {
  const toast = useToast();
  const [devices, setDevices] = useState(DEVICES);
  return (
    <Card
      title="Devices signed in"
      level={2}
      actions={
        devices.length > 1 ? <Button opens="sign-out-others">Sign out all others…</Button> : null
      }
    >
      {devices.map((device) => (
        <SettingRow
          key={device.id}
          title={
            <Stack row gap="s">
              {device.phone === true ? <SmartphoneIcon /> : <LaptopIcon />}
              {device.title}
              {device.here === true ? <Badge tone="success">This device</Badge> : null}
            </Stack>
          }
          description={device.where}
        >
          {device.here === true ? null : (
            <Button
              onClick={() => {
                setDevices((all) => all.filter(({ id }) => id !== device.id));
                toast('The device is signed out.');
              }}
            >
              Sign out
            </Button>
          )}
        </SettingRow>
      ))}
      <ConfirmDialog
        id="sign-out-others"
        title="Sign out all other devices?"
        description="They have to sign in again. This device stays signed in."
        confirmLabel="Sign out the others"
        onConfirm={() => {
          setDevices((all) => all.filter(({ here }) => here === true));
          toast('All other devices are signed out.', { tone: 'success' });
        }}
      />
    </Card>
  );
}

export function Security({ setup }: { setup?: 'scan' | 'keep' | undefined }) {
  const toast = useToast();
  const [isOn, setIsOn] = useState(false);
  return (
    <Stack gap="xl">
      <Heading level={1}>Security</Heading>
      <Card>
        <SettingRow
          title={
            <Stack row gap="s">
              Two-step verification
              {isOn ? <Badge tone="success">On</Badge> : <Badge>Off</Badge>}
            </Stack>
          }
          description="After your password, a code from an authenticator app on your phone."
        >
          {isOn ? (
            <Button opens="two-step-off">Turn off…</Button>
          ) : (
            <Button tone="primary" opens="two-step">
              Turn on…
            </Button>
          )}
        </SettingRow>
      </Card>
      <Passkeys />
      <Devices />
      <TwoStepSetup
        first={setup}
        onDone={() => {
          setIsOn(true);
          toast('Two-step verification is on.', { tone: 'success' });
        }}
      />
      <ConfirmDialog
        id="two-step-off"
        title="Turn off two-step verification?"
        description="Your account is then protected by your password alone. The backup codes stop working."
        confirmLabel="Turn off"
        tone="danger"
        onConfirm={() => setIsOn(false)}
      />
    </Stack>
  );
}
