/** Pictures, videos, slides and the small window: a part of the index (../index.ts), which has no room for more lines. */
export { Image, type ImageProps, type ImageSource } from './image';
export type { ImageDecode } from './imageDecode';
export { Gallery, type GalleryPicture, type GalleryProps } from './gallery';
export { Carousel, type CarouselProps } from './carousel';
export {
  useMiniWindow,
  type MiniWindowContent,
  type MiniWindowCorner,
  type MiniWindowState,
} from './miniWindow';
export { MiniWindowHost, type MiniWindowHostProps } from './miniWindowHost';
export { MiniWindowSlot, type MiniWindowSlotProps } from './miniWindowSlot';
export {
  Video,
  type VideoAttach,
  type VideoProps,
  type VideoSource,
  type VideoTrack,
} from './video';
