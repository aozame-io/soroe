/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { fullValue } from './barcodeBars';
import { drawBarcode, type BarcodeOptions } from './codeDrawing';
import { CodeView, type CodeViewProps } from './codeView';
import { useWords } from './context';

export type BarcodeProps = CodeViewProps &
  BarcodeOptions & {
    /** What it holds. The last digit of a product code may be left out: it is worked out from the others. */
    value: string;
    /** What it is for, said to screen readers. Else `Barcode` and the value. */
    label?: string;
  };

/** A value as a barcode, for a scanner: products, parcels, member cards, shelves. */
export function Barcode(props: BarcodeProps) {
  const { value, label, kind = 'code_128', barWidth, height, showValue, ...rest } = props;
  const words = useWords();
  return (
    <CodeView
      {...rest}
      drawing={drawBarcode(value, { kind, barWidth, height, showValue })}
      label={label ?? words.barcode(fullValue(value, kind))}
    />
  );
}
