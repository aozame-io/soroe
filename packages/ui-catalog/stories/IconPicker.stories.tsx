/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import {
  IconPicker,
  IconPickerButton,
  ja,
  PickedIcon,
  Stack,
  UiProvider,
  type IconPickerProps,
  type IconValue,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * The icons of `@soroe/icons` to choose from, with a search by name, a style and a color: for what the
 * users of an app make themselves, such as a folder, a label or a project.
 *
 * - `onChange` gives one value, `{ name, iconStyle, color }`. It is plain text to keep, and
 *   `PickedIcon` draws it
 * - The colors that come along are read on light and on dark. Give your own in `colors`, and take away
 *   the button for any other with `onlyColors`
 * - `icons` and `iconStyles` leave only some to choose from
 * - The names and the search words come in English, Japanese and Chinese. They load with the drawings
 *   when a picker first shows; an app without one never loads them
 * - `IconPickerButton` opens the picker beside a button that shows the chosen icon
 */
const meta: Meta<IconPickerProps> = {
  title: 'Components/IconPicker',
  component: IconPicker,
  subcomponents: { IconPickerButton, PickedIcon },
  args: { onChange: fn(), onPick: fn() },
  argTypes: { value: { control: false } },
};
export default meta;

type Story = StoryObj<IconPickerProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await canvas.findByRole('button', { name: 'Arrow up' });
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Search icons' }), 'favorite');
    const found = await canvas.findByRole('group', { name: 'Search results' });
    await expect(found.querySelector('button')).toHaveAccessibleName('Heart');
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).toHaveBeenLastCalledWith({
      name: 'HeartIcon',
      iconStyle: 'line',
      color: 'currentColor',
    });
    await userEvent.click(canvas.getByRole('radio', { name: 'Solid' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'Red' }));
    await expect(args.onChange).toHaveBeenLastCalledWith({
      name: 'HeartIcon',
      iconStyle: 'solid',
      color: '#e03e3e',
    });
  }),
};

/** An icon is chosen already: the picker opens where it is, in its style and its color. */
export const Chosen: Story = {
  args: { defaultValue: { name: 'FolderIcon', iconStyle: 'duotone', color: '#3178d8' } },
  play: inEnglish(async ({ canvas }) => {
    const folder = await canvas.findByRole('button', { name: 'Folder' });
    await expect(folder).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(folder).toBeVisible());
  }),
};

/** In Japanese, by the language of the provider: the names, the groups and the search. */
export const Japanese: Story = {
  render: (args) => (
    <UiProvider locale="ja" words={{ ja }}>
      <IconPicker {...args} />
    </UiProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole('button', { name: '上矢印' });
    await userEvent.type(canvas.getByRole('searchbox'), 'お気に入り');
    await waitFor(() => expect(canvas.getByRole('button', { name: '星' })).toBeVisible());
    await expect(canvas.queryByRole('button', { name: '上矢印' })).toBeNull();
  },
};

/** Only some icons, two styles, and the colors of the brand. */
export const FewToChooseFrom: Story = {
  args: {
    icons: ['StarIcon', 'HeartIcon', 'FlagIcon', 'BookmarkIcon', 'TagIcon', 'ZapIcon'],
    iconStyles: ['solid', 'line'],
    colors: [
      { value: '#0e8a8a', title: 'Lagoon' },
      { value: '#c9660a', title: 'Amber' },
    ],
    onlyColors: true,
    style: { height: 'auto' },
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findAllByRole('button')).toHaveLength(6);
    await expect(canvas.getAllByRole('radio')).toHaveLength(5);
  }),
};

function Folder() {
  const [icon, setIcon] = useState<IconValue>({
    name: 'FolderIcon',
    iconStyle: 'solid',
    color: '#c9660a',
  });
  return (
    <Stack row gap="s">
      <IconPickerButton label="Icon of the folder" value={icon} onChange={setIcon} />
      <span>Travel</span>
    </Stack>
  );
}

/** Before the name of a folder: the button shows the chosen icon, and a press on another closes the picker. */
export const BesideAName: Story = {
  render: () => <Folder />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const opener = canvas.getByRole('button', { name: 'Icon of the folder' });
    await userEvent.click(opener);
    await userEvent.click(await canvas.findByRole('button', { name: 'Globe' }));
    await waitFor(() => expect(canvas.queryByRole('searchbox')).toBeNull());
    await waitFor(() => expect(opener.querySelector('path')).not.toBeNull());
  }),
};

const KEPT: [name: string, icon: IconValue][] = [
  ['Travel', { name: 'GlobeIcon', iconStyle: 'solid', color: '#3178d8' }],
  ['Favorites', { name: 'StarIcon', iconStyle: 'duotone', color: '#c9660a' }],
  ['Photos', { name: 'CameraIcon', iconStyle: 'line' }],
];

/** Icons that were chosen and kept, drawn by `PickedIcon` from their values, as large as the text. */
export const DrawnAgain: Story = {
  render: () => (
    <Stack gap="s">
      {KEPT.map(([name, icon]) => (
        <span key={name}>
          <PickedIcon {...icon} /> {name}
        </span>
      ))}
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('svg path')).not.toHaveLength(0));
  },
};
