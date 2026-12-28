import { useTranslation } from 'react-i18next';

import { Button } from './Button';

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
    <div className="quantity" role="group" aria-label={t('seats')}>
      <Button
        label={t('oneLess')}
        size="small"
        disabled={value <= min}
        onClick={() => onChange?.(value - 1)}
      />
      <output>{value}</output>
      <Button
        label={t('oneMore')}
        size="small"
        disabled={value >= max}
        onClick={() => onChange?.(value + 1)}
      />
    </div>
  );
}
