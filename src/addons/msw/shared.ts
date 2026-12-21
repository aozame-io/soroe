/** Event the msw addon's preview sends for every request a handler answered or let through. */
export const REQUEST_EVENT = 'msw/request';

export type RequestLog = {
  storyId: string;
  method: string;
  url: string;
  /** Status of the mocked response, `passthrough`, or `unhandled` (no handler matched). */
  status: number | 'passthrough' | 'unhandled';
  time: number;
};
