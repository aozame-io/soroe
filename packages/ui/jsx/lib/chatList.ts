/** What `ChatMessages` and the `ChatMessage`s in it have to do with each other. */
import { createContext, useEffect, useMemo, useRef, useState } from '#jsx';

import type { Follow } from './chatFollow';

/** What a message asks of the list it is in. */
type ChatList = {
  /** Reads it to screen readers, once. */
  say: (text: string) => void;
  /** Whether the list has been drawn before: what is there at first is not read. */
  isDrawn: () => boolean;
  /** Takes a new message in, and says whether it came before the ones that were there. */
  isOlder: (message: Element) => boolean;
  toEnd: () => void;
};
export const ChatListContext = /* @__PURE__ */ createContext<ChatList | undefined>(undefined);

/** The list for its messages, and what is to be read to screen readers. */
export function useChatList(
  followRef: { readonly current: Follow | undefined },
  isLoading: boolean,
): readonly [ChatList, string] {
  const isDrawnRef = useRef(false);
  /** The newest message there is. */
  const newestRef = useRef<Element | undefined>(undefined);
  const [said, setSaid] = useState('');
  useEffect(() => {
    // The first messages, which `loading` waits for, are as those that are there at once
    if (isLoading && newestRef.current?.isConnected !== true) {
      isDrawnRef.current = false;
      return undefined;
    }
    // After the effects of the messages that are there at first, in whatever order they run
    const drawn = setTimeout(() => {
      isDrawnRef.current = true;
    }, 0);
    return () => clearTimeout(drawn);
  }, [isLoading]);
  const list = useMemo<ChatList>(
    () => ({
      say: setSaid,
      isDrawn: () => isDrawnRef.current,
      isOlder: (message) => {
        const newest = newestRef.current;
        const isOlder =
          newest?.isConnected === true &&
          (message.compareDocumentPosition(newest) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
        if (!isOlder) newestRef.current = message;
        return isOlder;
      },
      toEnd: () => followRef.current?.toEnd(),
    }),
    [followRef],
  );
  return [list, said];
}
