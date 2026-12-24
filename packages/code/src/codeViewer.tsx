/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CodeBody, type CodeViewerProps } from './codeBody';
import { useLater } from './useLater';

export type { CodePlace, CodeViewerProps } from './codeBody';

const loadNoted = async () => {
  const { NotedCode } = await import('./notedCode');
  return (props: CodeViewerProps) => <NotedCode {...props} />;
};

/**
 * Code to read, in the colors of its language: with line numbers, a button that copies it and one that
 * breaks long lines. A file of many thousand lines stays light.
 */
export function CodeViewer(props: CodeViewerProps) {
  const drawNoted = useLater(props.comments !== undefined, loadNoted);
  return drawNoted === undefined ? <CodeBody {...props} /> : drawNoted(props);
}
