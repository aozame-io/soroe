/** @jsxImportSource #jsx */
/** An app in a provider, with a switch inside that changes the language and the theme. */
import {
  Button,
  Calendar,
  DateField,
  ja,
  UiProvider,
  Slider,
  Switch,
  useUi,
} from '../../jsx/index';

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
function ChooseUi() {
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
        <ChooseUi />
        <Still />
        <Calendar today="2026-12-22" value={DAY} onChange={nothing} />
        <DateField aria-label="Provided" value={DAY} onChange={nothing} />
        <DateField aria-label="Own" native value={DAY} onChange={nothing} />
        <Slider aria-label="Provided amount" value={70} onChange={nothing} />
        <UiProvider theme="light">
          <p id="inner">Always light</p>
        </UiProvider>
      </UiProvider>
      <UiProvider tokens={{ accent: { light: '#0f7b4d', dark: '#ffe45e' }, radius: 10 }}>
        <Button id="own" tone="primary">
          Own
        </Button>
        <UiProvider theme="dark" tokens={{ danger: '#ffd0d0' }}>
          <Button id="own-dark" tone="primary">
            Own, dark
          </Button>
          <Button id="own-danger" tone="danger">
            Own danger
          </Button>
          <Switch checked onChange={nothing}>
            Own switch
          </Switch>
        </UiProvider>
      </UiProvider>
    </section>
  );
}
