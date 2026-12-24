/** What the device gives, such as the clipboard: a part of the index (../index.ts), which has no room for more lines. */
export type { CopyContent, CopyError, CopyImage, CopyText } from './clipboard';
export { CopyButton, type CopyButtonProps } from './copyButton';
export { useCopy, type CopyOptions, type CopyState } from './useCopy';
export type { CurrentLocation, LocateOptions, LocationError } from './location';
export { LocationButton, type LocationButtonProps } from './locationButton';
export {
  useCurrentLocation,
  type CurrentLocationOptions,
  type CurrentLocationState,
} from './useCurrentLocation';
