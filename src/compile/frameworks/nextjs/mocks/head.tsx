/** `next/head`: React 19 hoists `<title>`, `<meta>` and `<link>` into the document head by itself. */
import type { ReactNode } from 'react';

export default function Head({ children }: { children?: ReactNode }): ReactNode {
  return children;
}
