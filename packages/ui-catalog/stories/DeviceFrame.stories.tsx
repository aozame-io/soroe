/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  DeviceFrame,
  devices,
  Select,
  Stack,
  Switch,
  type DeviceAngle,
  type DeviceFrameProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { ShopScreen } from './deviceScreen';
import { inEnglish } from './language';

/**
 * A phone, a tablet, a laptop or a monitor drawn around a picture or a part of your app: for the page
 * that shows your app, or for a look at how it is on a phone.
 *
 * - `device` is the id of one in the list, which has 83, or the size of a screen
 * - What is in it is laid out on a screen as large as the real one, then made smaller with the device
 * - `angle` shows it from another side. With `onAngle`, the user turns it by dragging or with the arrow keys
 */
const meta: Meta<DeviceFrameProps> = {
  title: 'Components/DeviceFrame',
  component: DeviceFrame,
  args: { device: 'iphone18pro', width: 260, children: <ShopScreen /> },
  argTypes: { children: { control: false }, onAngle: { control: false } },
};
export default meta;

/** A part of the app on a phone. */
export const Default: StoryObj<DeviceFrameProps> = {
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector('[class*="device-frame"]');
    const fit = frame?.firstElementChild;
    const [outer, inner] = [frame?.getBoundingClientRect(), fit?.getBoundingClientRect()];
    // The style sheet alone made it as wide as it was told, or less where the window is narrow
    await expect(outer?.width).toBeLessThanOrEqual(260);
    await expect(inner?.width).toBeCloseTo(outer?.width ?? 0, 0);
    await expect(inner?.height).toBeCloseTo(outer?.height ?? 0, 0);
  },
};

/** The same app on four screens. */
export const Kinds: StoryObj<DeviceFrameProps> = {
  render: () => (
    <Stack row gap="xl" align="end">
      <DeviceFrame device="macbookair13" width={480}>
        <ShopScreen />
      </DeviceFrame>
      <DeviceFrame device="ipadair11" width={240}>
        <ShopScreen />
      </DeviceFrame>
      <DeviceFrame device="pixel11" width={130}>
        <ShopScreen />
      </DeviceFrame>
      <DeviceFrame device="monitorfhd" width={420}>
        <ShopScreen />
      </DeviceFrame>
    </Stack>
  ),
};

/** On its side, what was above the screen is on the left. */
export const Landscape: StoryObj<DeviceFrameProps> = {
  args: { landscape: true, width: 520 },
};

/** Seen from another side. */
export const Angled: StoryObj<DeviceFrameProps> = {
  args: { angle: 'corner' },
};

function Turned(props: DeviceFrameProps) {
  const [angle, setAngle] = useState<DeviceAngle>({ x: 0, y: 25 });
  return <DeviceFrame {...props} angle={angle} onAngle={setAngle} />;
}

/** Drag it, or use the arrow keys. A double click or Home shows the front again. */
export const Turnable: StoryObj<DeviceFrameProps> = {
  render: (args) => <Turned {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const pad = canvas.getByRole('slider', { name: 'Turn iPhone 18 Pro' });
    pad.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowUp}');
    await waitFor(() => expect(pad).toHaveAttribute('aria-valuetext', 'Turned 30°, tipped 5°'));
  }),
};

function Picker() {
  const [id, setId] = useState('iphone18pro');
  const [isLandscape, setIsLandscape] = useState(false);
  const device = devices.find((one) => one.id === id) ?? { width: 390, height: 844 };
  return (
    <Stack>
      <Select aria-label="Device" value={id} onChange={(e) => setId(e.currentTarget.value)}>
        {devices.map(({ id: value, name }) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </Select>
      <Switch checked={isLandscape} onChange={() => setIsLandscape(!isLandscape)}>
        Landscape
      </Switch>
      <DeviceFrame device={device} landscape={isLandscape} width={320}>
        <ShopScreen />
      </DeviceFrame>
    </Stack>
  );
}

/** `devices` is the list, for a menu of your own. */
export const PickDevice: StoryObj<DeviceFrameProps> = {
  render: () => <Picker />,
};
