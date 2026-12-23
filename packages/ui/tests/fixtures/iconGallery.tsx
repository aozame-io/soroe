/** @jsxImportSource #jsx */
/** An icon of another set in each place that takes an icon, beside one of ours. For `provider.test.ts`. */
import { CopyIcon } from '@soroe/icons';

import {
  Button,
  IconButton,
  ListBox,
  Menu,
  MenuBody,
  MenuItem,
  NavList,
  Popover,
  RichSelect,
  ToolButton,
  ToolMenu,
  Tree,
  type IconLike,
} from '../../jsx/index';

const nothing = (): void => undefined;

/** As other sets give them: a size of its own, another box, a thicker line. */
function Star() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M4 12h16" />
    </svg>
  );
}

function Places({ id, icon }: { id: string; icon: IconLike }) {
  const items = [{ id: 'one', title: 'One', icon }];
  return (
    <div id={id}>
      <Button>{icon}</Button>
      <IconButton icon={icon} label="Button" />
      <ToolButton icon={icon} label="Tool" onClick={nothing} />
      <ToolMenu icon={icon} label="Tools" items={[]} onToggle={nothing} />
      <Menu icon={icon} label="Menu">
        <MenuItem title="Copy" onClick={nothing} />
      </Menu>
      <MenuBody aria-label="Open menu">
        <MenuItem title="Copy" icon={icon} onClick={nothing} />
      </MenuBody>
      <Popover icon={icon} label="Popover" title="Popover">
        Text
      </Popover>
      <NavList label="Pages" items={[{ title: 'One', href: '#one', icon }]} />
      <ListBox label="List" items={items} selected={['one']} onSelect={nothing} />
      <RichSelect
        placeholder="Choose one"
        aria-label="Select"
        items={items}
        value="one"
        onChange={nothing}
      />
      <Tree label="Tree" items={items} expanded={[]} onExpand={nothing} onSelect={nothing} />
    </div>
  );
}

export function IconGallery() {
  return (
    <div id="icons">
      <Places id="ours" icon={<CopyIcon />} />
      <Places id="theirs" icon={<Star />} />
    </div>
  );
}
