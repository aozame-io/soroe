/**
 * `@soroe/ui/frame`: the two ends of the link between a page and the page in its iframe, without a
 * framework. The page inside may be anything, and need not carry the components.
 */
export {
  FrameError,
  isFrameError,
  type FrameCalls,
  type FrameErrorCode,
  type FrameMethods,
  type FrameRemote,
} from './frameCalls';
export { frameScript, type FrameScript, type FrameTakes } from './frameInject';
export {
  connectFrame,
  frameLink,
  type FrameLink,
  type FrameLinkEvents,
  type FrameLinkOptions,
} from './frameLink';
export { connectParent, type ParentLink, type ParentLinkOptions } from './frameParent';
