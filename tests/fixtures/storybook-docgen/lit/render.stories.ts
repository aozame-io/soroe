import { html } from 'lit';
import { fn } from 'storybook/test';
import './kitchen';
import { rows } from './data';
const Template = (args) => html`<fx-kitchen label=${args.label}></fx-kitchen>`;
export default { title: 'x/kitchen', component: 'fx-kitchen', args: { label: 'T', items: [{ id: 'a' }], 'fx-select-event': fn() } };
export const Destr = { render: ({ label, items }) => html`<fx-kitchen label=${label} .items=${items} .data=${{ label, x: items }}></fx-kitchen>` };
export const DestrDefault = { render: ({ label = 'z', open = true }) => html`<fx-kitchen label=${label} ?open=${open}></fx-kitchen>` };
export const Rest = { render: ({ label, ...rest }) => html`<fx-kitchen label=${label} .data=${rest}></fx-kitchen>` };
export const Renamed = { render: ({ label: l }) => html`<fx-kitchen label=${l}></fx-kitchen>` };
export const Block = { render: (args) => { const x = args.label; return html`<fx-kitchen label=${x}></fx-kitchen>`; } };
export const Block1 = { render: (args) => { return html`<fx-kitchen label=${args.label}></fx-kitchen>`; } };
export const Method = { render(args) { return html`<fx-kitchen label=${args.label}></fx-kitchen>`; } };
export const Ctx = { render: (args, { globals }) => html`<fx-kitchen label=${globals.x}></fx-kitchen>` };
export const Bracket = { render: (args) => html`<fx-kitchen label=${args['label']} @fx-select=${args['fx-select-event']} @a=${() => args['fx-select-event']('x')}></fx-kitchen>` };
export const Ref = { render: Template };
export const NoArgs = { render: () => html`
    <div>
      <fx-kitchen></fx-kitchen>
    </div>
  ` };
export const Fn = (args) => html`<fx-kitchen label=${args.label}></fx-kitchen>`;
export const Bound = Template.bind({});
export const Str = { render: (args) => `<fx-kitchen label="${args.label}"></fx-kitchen>` };
export const Dom = { render: (args) => { const el = document.createElement('fx-kitchen'); el.label = args.label; return el; } };
export const Order = { args: { 'fx-select-event': fn(), '--fx-color': 'red', count: 1, '--fx-gap': '2px', tone: 'info', disabled: false, camelCase: true, plain: 0, note: null, name: '', 'default-slot': 'a & b `x` ${y}', 'header-slot': '<i>h</i><b>c</b>' } };
export const Slot2 = { args: { items: undefined, 'default-slot': 'Hi' } };
export const Spread = { args: { ...rows, label: 'S' } };
export const Tmpl = { args: { label: `a ${rows}`, name: `plain`, count: -1, size: rows.size, open: !0 } };
/** Doc text. */
export const Named = { name: 'Other name', args: { label: 'a & b' } };
