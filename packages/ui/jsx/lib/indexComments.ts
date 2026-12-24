/** Comments on a file: what every viewer shares (./commentArea.tsx). */
export { CommentArea, type CommentAreaProps } from './commentArea';
export {
  CommentOffer,
  CommentPin,
  CommentToggle,
  type CommentOfferProps,
  type CommentPinProps,
  type CommentSpot,
  type CommentToggleProps,
} from './commentMarks';
export type { CommentEntry, CommentPlace, Comments, CommentThread } from './commentTypes';
export { findQuote, quoteAt, type Quote } from './quotes';
export { isSameQuote, seekValues, valueQuote, type Beside, type Sought } from './valueQuotes';
export { useComments, type CommentsState } from './useComments';
