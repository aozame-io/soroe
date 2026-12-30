/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** One question of the settings pages: a heading, what it changes, and its radio buttons. */
import { Choice, Choices, Link, Muted } from '#ui/jsx';

import type { ComponentSetting } from '../registry';

import s from './settings.module.css';

type SettingChoiceProps = ComponentSetting & {
  /** Shared by the radio buttons of the question. */
  name: string;
};

export function SettingChoice(props: SettingChoiceProps) {
  const { name, label, description, options, value, choose } = props;
  return (
    <section class={s['setting']}>
      <h2>{label}</h2>
      <p>
        <Muted>{description}</Muted>
      </p>
      <Choices role="radiogroup" label={label}>
        {options.map((option) => (
          <Choice
            key={option.value}
            type="radio"
            name={name}
            lang={option.lang}
            value={option.value}
            checked={option.value === value}
            onChange={() => choose(option.value)}
          >
            {option.title}
          </Choice>
        ))}
      </Choices>
    </section>
  );
}

type NothingDeclaredProps = { label: string; description: string; href: string; link: string };

/** Instead of the choices, when the project has declared none: how to do that. */
export function NothingDeclared({ label, description, href, link }: NothingDeclaredProps) {
  return (
    <section class={s['setting']}>
      <h2>{label}</h2>
      <p>
        <Muted>{description}</Muted>
      </p>
      <p>
        <Link href={href} target="_blank" rel="noreferrer">
          {link}
        </Link>
      </p>
    </section>
  );
}
