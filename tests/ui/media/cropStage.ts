/** A picture that is cut, drawn for a test: the part, what its hook gives, and the picture fakes. */
import type {
  ImageCrop,
  ImageCropHandle,
  ImageCropOptions,
  ImageCropRatio,
  useImageCrop,
} from '../../../packages/ui/jsx/index';
import { jsx } from '../../../vendor/preact';
import { flush } from '../../dom';
import { all, draw, named } from '../../stage';

type Ui = { ImageCrop: typeof ImageCrop; useImageCrop: typeof useImageCrop };

type CropperProps = {
  file: Blob | string | null;
  options?: ImageCropOptions;
  round?: boolean;
  ratios?: readonly ImageCropRatio[];
};

export type CropStage = {
  /** What the hook gave at the last draw. */
  now: () => ImageCropHandle;
  /** Draws it, and waits until the picture is read. */
  show: (props: CropperProps) => Promise<void>;
  press: (name: string) => Promise<void>;
  /** Moves a slider as a person does. */
  slide: (name: string, value: number) => Promise<void>;
};

export function cropStage(ui: Ui): CropStage {
  let handle: ImageCropHandle | undefined;
  function Cropper({ file, options, round, ratios }: CropperProps) {
    handle = ui.useImageCrop(file, options);
    return jsx(ui.ImageCrop, {
      crop: handle,
      label: 'Cover',
      ...(round === undefined ? {} : { round }),
      ...(ratios === undefined ? {} : { ratios }),
    });
  }
  return {
    now: () => {
      if (handle === undefined) throw new Error('not drawn');
      return handle;
    },
    show: async (props) => {
      draw(Cropper, props);
      // The picture is asked for in an effect, which comes after the draw
      await flush(60);
    },
    press: async (name) => {
      named(name).click();
      await flush();
    },
    slide: async (name, value) => {
      const input = named(name) as HTMLInputElement;
      input.value = String(value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await flush();
    },
  };
}

/** The buttons and sliders that cannot be used now. */
export const off = (): string[] =>
  all('button, input')
    .filter((el) => (el as HTMLButtonElement).disabled)
    .map((el) => el.getAttribute('aria-label') ?? '');
