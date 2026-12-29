import { NumberField } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';

export type QuantityPickerProps = {
  /** How many are chosen now */
  value: number;
  min?: number;
  max?: number;
  onChange?: (value: number) => void;
};

/** How many seats the team needs. The page around it keeps the number. */
export function QuantityPicker({ value, min = 1, max = 9, onChange }: QuantityPickerProps) {
  const { t } = useTranslation();
  return (
    <NumberField
      className="quantity"
      aria-label={t('seats')}
      decreaseLabel={t('oneLess')}
      increaseLabel={t('oneMore')}
      value={value}
      min={min}
      max={max}
      onChange={(event) => {
        const { valueAsNumber: next } = event.target;
        // Empty while someone types: the last number stays
        if (next >= min && next <= max) onChange?.(next);
      }}
    />
  );
}
