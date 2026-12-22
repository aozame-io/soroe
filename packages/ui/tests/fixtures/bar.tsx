/** @jsxImportSource #jsx */
/** A bar with tabs and menus: the JSX components that keep something open. For `jsx.test.ts`. */
import {
  MenuBody,
  MenuField,
  MenuItem,
  MenuSeparator,
  Tabs,
  ToolButton,
  ToolMenu,
  ToolSelect,
  ToolSeparator,
} from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

const THEMES = [
  { value: '', title: 'Reset' },
  { value: 'light', title: 'Light' },
  { value: 'dark', title: 'Dark' },
];

export function createBar(useState: UseState) {
  return function Bar() {
    const [tab, setTab] = useState<'a' | 'b'>('a');
    const [theme, setTheme] = useState('light');
    const [hover, setHover] = useState(false);
    const [grid, setGrid] = useState(false);
    return (
      <section>
        <Tabs
          label="Views"
          items={[
            { id: 'a', title: 'First' },
            { id: 'b', title: 'Second' },
          ]}
          selected={tab}
          onSelect={setTab}
        />
        <ToolButton icon="grid" label="Grid" active={grid} onClick={() => setGrid(!grid)} />
        <ToolButton icon="close" label="Hide" className="mine" onClick={() => setTab('a')} />
        <ToolSeparator />
        <ToolSelect label="Theme" items={THEMES} value={theme} onChange={setTheme} />
        <ToolMenu
          icon="pointer"
          label="States"
          items={[{ id: 'hover', title: ':hover', checked: hover }]}
          onToggle={(_, on) => setHover(on)}
        >
          <MenuField label="Speed">
            <select aria-label="Speed" />
          </MenuField>
        </ToolMenu>
        <MenuBody>
          <MenuItem title="Show grid" checked={grid} keys="G" onClick={() => setGrid(!grid)} />
          <MenuSeparator />
          <MenuItem title="Reset" icon="reset" onClick={() => setTheme('')} />
        </MenuBody>
        <output id="bar">{JSON.stringify({ tab, theme, hover, grid })}</output>
      </section>
    );
  };
}
