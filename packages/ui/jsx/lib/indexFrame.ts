/** A page inside the page, and the talk between the two. */
export { Frame, type FrameProps } from './frame';
export type { FrameSandbox } from './frameParts';
export { useFrameLink } from './useFrameLink';
export {
  connectFrame,
  connectParent,
  frameLink,
  frameScript,
  isFrameError,
  type FrameCalls,
  type FrameError,
  type FrameErrorCode,
  type FrameLink,
  type FrameLinkEvents,
  type FrameLinkOptions,
  type FrameMethods,
  type FrameRemote,
  type FrameScript,
  type FrameTakes,
  type ParentLink,
  type ParentLinkOptions,
} from './frameChannel';
