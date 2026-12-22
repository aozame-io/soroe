/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { DropZone, type DropZoneProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * ファイルを落とす場所です。
 *
 * - 中にブラウザーの「選ぶ」ボタンがあるので、つかんで動かせない人も使える
 * - 落とされたものは `accept` で確かめる。合わないものは `onRefuse` に来るので、`Notice` で伝える
 * - サーバーでも必ず確かめる。種類はファイルの名前から決まるだけ
 * - 場所が無いなら `FileField`。そこにも落とせる
 */
const meta: Meta<DropZoneProps> = {
  title: '部品/DropZone',
  component: DropZone,
  args: {
    title: 'Drop pictures here, or choose them',
    hint: 'PNG or JPEG, up to 5 MB',
    accept: 'image/png,image/jpeg',
    multiple: true,
    onFiles: fn(),
    onRefuse: fn(),
  },
};
export default meta;

export const Default: StoryObj<DropZoneProps> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const picture = new File(['x'], 'cat.png', { type: 'image/png' });
    await userEvent.upload(canvas.getByLabelText(args.title, { selector: 'input' }), picture);
    await expect(args.onFiles).toHaveBeenCalledWith([picture]);
  }),
};
