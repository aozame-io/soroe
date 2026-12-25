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
  /** Whether an element is in a message that is only now taken in, above those that were there. */
  isFromBefore: (inside: Element) => boolean;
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
  /** Those that were taken in. */
  const knownRef = useRef<WeakSet<Element>>(new WeakSet());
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
  const list = useMemo<ChatList>(() => {
    const isAboveNewest = (element: Element): boolean => {
      const newest = newestRef.current;
      return (
        newest?.isConnected === true &&
        (element.compareDocumentPosition(newest) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
      );
    };
    return {
      say: setSaid,
      isDrawn: () => isDrawnRef.current,
      isOlder: (message) => {
        const isOlder = isAboveNewest(message);
        if (!isOlder) newestRef.current = message;
        knownRef.current.add(message);
        return isOlder;
      },
      // The effects of what is inside a message run before its own, so it is not known yet
      isFromBefore: (inside) => {
        if (!isAboveNewest(inside)) return false;
        // oxlint-disable-next-line no-restricted-syntax -- walks from parent to parent
        for (let at: Element | null = inside; at !== null; at = at.parentElement)
          if (knownRef.current.has(at)) return false;
        return true;
      },
      toEnd: () => followRef.current?.toEnd(),
    };
  }, [followRef]);
  return [list, said];
}
