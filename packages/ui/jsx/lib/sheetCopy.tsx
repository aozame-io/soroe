/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useWords } from './context';
import { CopyButton } from './copyButton';
import { copiedCells, isTooLargeToCopy, type SheetArea } from './sheetNav';

type SheetCopyProps = {
  /** What is chosen. */
  area: SheetArea | undefined;
  text: (row: number, column: number) => string;
};

/** The button that copies what is chosen in a `SheetView`, or why it cannot be copied. */
export function SheetCopy({ area, text }: SheetCopyProps) {
  const words = useWords();
  const isTooLarge = area !== undefined && isTooLargeToCopy(area);
  return (
    <>
      {area === undefined || isTooLarge ? null : (
        <CopyButton text={() => copiedCells(area, text)} />
      )}
      <span role="status">{isTooLarge ? words.tooManyCells : null}</span>
    </>
  );
}
