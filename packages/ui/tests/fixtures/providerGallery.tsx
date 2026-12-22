/** @jsxImportSource #jsx */
/** An app in a provider, with a switch inside that changes the language and the theme. */
import { Calendar, DateField, ja, UiProvider, Slider, useUi } from '../../jsx/index';

const DAY = '2026-12-10';
const nothing = (): void => undefined;
const drawn = { still: 0 };
const tell = (): void => {
  drawn.still += 1;
};
/** How often the part was drawn that knows nothing of the provider. */
Object.assign(globalThis, { drawn });

function Still() {
  tell();
  return <p>Still</p>;
}
function Switch() {
  const { locale, theme, setLocale, setTheme } = useUi();
  return (
    <p>
      <button type="button" id="to-ja" onClick={() => setLocale('ja-JP')}>
        日本語
      </button>
      <button type="button" id="to-ar" onClick={() => setLocale('ar-EG')}>
        العربية
      </button>
      <button type="button" id="to-dark" onClick={() => setTheme('dark')}>
        Dark
      </button>
      <output id="ui">{JSON.stringify([locale, theme])}</output>
    </p>
  );
}

export function ProviderGallery() {
  return (
    <section id="provider">
      <UiProvider locale="en-US" words={{ ja }}>
        <Switch />
        <Still />
        <Calendar today="2026-12-22" value={DAY} onChange={nothing} />
        <DateField aria-label="Provided" value={DAY} onChange={nothing} />
        <DateField aria-label="Own" native value={DAY} onChange={nothing} />
        <Slider aria-label="Provided amount" value={70} onChange={nothing} />
        <UiProvider theme="light">
          <p id="inner">Always light</p>
        </UiProvider>
      </UiProvider>
    </section>
  );
}
