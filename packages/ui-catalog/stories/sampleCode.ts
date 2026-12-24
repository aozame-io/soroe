/** Code for the samples. */

export const BUTTON = `import { useState, type ReactNode } from 'react';

type Props = { children: ReactNode; onSave: () => Promise<void> };

/** Saves, and says when it is done. */
export function SaveButton({ children, onSave }: Props) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');

  async function save() {
    setState('saving');
    await onSave();
    setState('saved');
    // Back to the first words after 3 seconds
    setTimeout(() => setState('idle'), 3000);
  }

  return (
    <button type="button" className={\`save is-\${state}\`} disabled={state === 'saving'} onClick={save}>
      {state === 'saved' ? 'Saved' : children}
    </button>
  );
}
`;

/** A file of many lines, as a generated one is. */
export const manyLines = (count: number): string =>
  Array.from(
    { length: count },
    (_, at) =>
      `export const place${String(at + 1)} = { id: ${String(at + 1)}, name: 'Place ${String(at + 1)}' };`,
  ).join('\n');

export const ANSWER = `Keep the state in one place, and draw the words from it:

\`\`\`tsx
const [state, setState] = useState<'idle' | 'saved'>('idle');

return <button onClick={() => setState('saved')}>{state === 'saved' ? 'Saved' : 'Save'}</button>;
\`\`\`

Then check the types:

\`\`\`sh
bun check   # reads tsconfig.json
\`\`\`
`;
