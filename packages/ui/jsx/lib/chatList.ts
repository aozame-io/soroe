import { createContext } from '#jsx';

/** What a message, or a part inside one, asks of the list it is in. */
export type ChatList = {
  /** Reads it to screen readers, once. */
  say: (text: string) => void;
  /** Whether the list has been drawn before: what is there at first is not read. */
  isDrawn: () => boolean;
  toEnd: () => void;
};
export const ChatListContext = /* @__PURE__ */ createContext<ChatList | undefined>(undefined);
