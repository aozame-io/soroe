/** @jsxImportSource #jsx */
/** A picture that is cut and an avatar that is set, with what they report. */
import { AvatarUpload, ImageCrop, useImageCrop } from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

type Saved = { type: string; size: number };

/** The three frameworks all take a function too, which the type of the page does not say. */
type Update = (change: (before: Saved[]) => Saved[]) => void;

export function createCropGallery(useState: UseState) {
  return function CropGallery() {
    const [file, setFile] = useState<Blob | null>(null);
    const [saved, setSaved] = useState<Saved[]>([]);
    const [removed, setRemoved] = useState(0);
    const crop = useImageCrop(file, { ratio: 0.5 });
    // What the test calls: a file cannot be handed to a page in another way
    Object.assign(globalThis, { cropGallery: { setFile, controls: crop.controls } });
    const { status, error, width, height, ratio, canUndo } = crop.state;
    return (
      <section id="crop">
        <div style={{ width: '200px' }}>
          <ImageCrop crop={crop} label="Cover" />
        </div>
        <AvatarUpload
          name="Aiko Tanaka"
          onSave={(picture) =>
            (setSaved as unknown as Update)((before) => [
              ...before,
              { type: picture.type, size: picture.size },
            ])
          }
          onRemove={() => setRemoved(removed + 1)}
        />
        <output>
          {JSON.stringify({
            status,
            error,
            width,
            height,
            ratio,
            canUndo,
            crop: crop.state.crop,
            saved,
            removed,
          })}
        </output>
      </section>
    );
  };
}
