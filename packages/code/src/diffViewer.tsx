/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo } from '#jsx';

import { CodeViewer } from './codeViewer';
import { DiffBody, type DiffBodyProps, type DiffViewerProps } from './diffBody';
import { diffOf, patchOf } from './diffRows';
import { useLater } from './useLater';

export type { DiffView, DiffViewerProps } from './diffBody';
export type { DiffPlace } from './diffKeys';

const loadNoted = async () => {
  const { NotedDiff } = await import('./notedDiff');
  return (props: DiffBodyProps) => <NotedDiff {...props} />;
};

/**
 * What changed between two texts, or what a patch says: in one column or side by side, in the colors
 * of the language, with the changed words marked. Lines that did not change wait behind a button.
 */
export function DiffViewer(props: DiffViewerProps) {
  const { before = '', after = '', patch, context = 3, name, label, fill = false } = props;
  const diffs = useMemo(
    () => (patch === undefined ? [diffOf(before, after, context)] : patchOf(patch)),
    [before, after, patch, context],
  );
  const drawNoted = useLater(props.comments !== undefined, loadNoted);
  if (diffs !== undefined)
    return drawNoted === undefined ? (
      <DiffBody {...props} diffs={diffs} />
    ) : (
      drawNoted({ ...props, diffs })
    );
  // Not a patch, or one that was cut off: the text is shown as it is
  return (
    <CodeViewer
      {...{ text: patch ?? '', name, fill, className: props.className }}
      {...(label === undefined ? {} : { label })}
      language="diff"
    />
  );
}
