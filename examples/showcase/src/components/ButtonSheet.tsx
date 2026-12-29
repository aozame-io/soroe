import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, type ButtonProps } from './Button';

const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'] as const;
const SIZES = ['small', 'medium', 'large'] as const;
/** The `state-*` classes are what the pseudo-states addon puts hover, focus and pressed on. */
const STATES = {
  Default: {},
  Hover: {},
  Focus: {},
  Pressed: {},
  Loading: { loading: true },
  Disabled: { disabled: true },
} satisfies Record<string, Partial<ButtonProps>>;

function VariantNames() {
  return ['', ...VARIANTS].map((name) => (
    <span key={name} className="sheet__name sheet__name--column">
      {name}
    </span>
  ));
}

/** Every state of every variant. */
export function ButtonStates(props: ButtonProps) {
  const { t } = useTranslation();
  return (
    <div className="sheet__grid">
      <VariantNames />
      {Object.entries(STATES).map(([state, forced]) => (
        <Fragment key={state}>
          <span className="sheet__name">{t(`state${state}`)}</span>
          {VARIANTS.map((variant) => (
            <div key={variant} className={`state-${state.toLowerCase()}`}>
              <Button {...props} variant={variant} size="medium" {...forced} />
            </div>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

/** One button to play with, then every variant in every size and state. All of them take the props. */
export function ButtonSheet(props: ButtonProps) {
  const { t } = useTranslation();
  return (
    <div className="sheet">
      <div className="sheet__stage">
        <Button {...props} />
      </div>
      <section aria-label={t('sizes')}>
        <h2>{t('sizes')}</h2>
        <div className="sheet__grid">
          <VariantNames />
          {SIZES.map((size) => (
            <Fragment key={size}>
              <span className="sheet__name">{size}</span>
              {VARIANTS.map((variant) => (
                <div key={variant}>
                  <Button {...props} variant={variant} size={size} />
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </section>
      <section aria-label={t('states')}>
        <h2>{t('states')}</h2>
        <ButtonStates {...props} />
      </section>
    </div>
  );
}
