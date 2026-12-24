/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useState } from '#jsx';

import { Guide } from './guide';
import type { GuideDraft } from './guideDrafts';
import { GuideEditorPanel } from './guideEditorPanel';

export type GuideEditorProps = {
  /** What it is so far: `[]` for a new one. All of it can be kept as JSON, and given to a `Guide`. */
  steps: readonly GuideDraft[];
  /** Called with every change, also while somebody types. Keeping it is up to the app. */
  onChange: (steps: GuideDraft[]) => void;
  open: boolean;
  onClose: () => void;
};

function Editor({ steps, onChange, onClose }: Omit<GuideEditorProps, 'open'>) {
  const [at, setAt] = useState(0);
  const [isTried, setIsTried] = useState(false);
  if (isTried)
    return (
      <Guide
        open
        steps={steps}
        step={at}
        onStep={setAt}
        onEnd={(_, step) => {
          setAt(step);
          setIsTried(false);
        }}
      />
    );
  return (
    <GuideEditorPanel
      steps={steps}
      onChange={onChange}
      at={Math.max(0, Math.min(at, steps.length - 1))}
      onAt={setAt}
      onTry={() => setIsTried(true)}
      onClose={onClose}
    />
  );
}

/**
 * Makes the steps of a `Guide` on the screen itself, without writing code: press what a step is about,
 * write what to say, and try it. For the people in your team who write guides, not for everybody.
 */
export function GuideEditor({ open, ...editor }: GuideEditorProps) {
  return open ? <Editor {...editor} /> : null;
}
