/** What a vector picture leaves out, as sentences for the person who saves it. */
export type Skipped =
  | 'Inset shadows'
  | 'Some gradients'
  | 'Background images that repeat'
  | 'Text shadows'
  | 'Vertical text'
  | 'Some list markers'
  | 'Rotated and skewed elements'
  | 'Fields that the browser draws itself'
  | 'Line breaks that a text area adds'
  | 'Images that are not scaled to their box'
  | 'A canvas with pictures from another site'
  | 'Frames, videos and plug-ins'
  | 'Images that could not be read';
