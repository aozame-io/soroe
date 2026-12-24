/** @jsxImportSource #jsx */
/** A page made with every JSX component. `jsx.test.ts` compiles it for each framework. */
import { CheckIcon } from '@soroe/icons';

import { TaskApp } from '../../../ui-catalog/stories/taskApp';
import {
  Button,
  Dialog,
  DialogActions,
  Empty,
  Kbd,
  Menu,
  MenuItem,
  Switch,
  TextField,
} from '../../jsx/index';
import { createAppGallery } from './appGallery';
import { createAppHints } from './appHints';
import { createBar } from './bar';
import { createCodeGallery } from './codeGallery';
import { createCropGallery } from './cropGallery';
import { createDataGallery } from './dataGallery';
import { createGallery } from './gallery';
import { createGuideGallery } from './guideGallery';
import { IconGallery } from './iconGallery';
import { createNarrowGallery } from './narrowGallery';
import { ProviderGallery } from './providerGallery';

/** The field that fired an event, whichever type the framework gives the event. */
const field = (event: unknown) => (event as { currentTarget: HTMLInputElement }).currentTarget;

type UseState = <T>(first: T) => [T, (next: T) => void];

export function createPage(useState: UseState) {
  const AppGallery = createAppGallery(useState);
  const AppHints = createAppHints(useState);
  const Bar = createBar(useState);
  const CodeGallery = createCodeGallery(useState);
  const CropGallery = createCropGallery(useState);
  const Gallery = createGallery(useState);
  const DataGallery = createDataGallery(useState);
  const GuideGallery = createGuideGallery(useState);
  const NarrowGallery = createNarrowGallery(useState);
  return function Page() {
    const [name, setName] = useState('');
    const [on, setOn] = useState(false);
    const [clicks, setClicks] = useState(0);
    const [closed, setClosed] = useState(false);
    return (
      <main>
        <TextField
          id="name"
          aria-label="Name"
          value={name}
          invalid={name.length > 2}
          onInput={(e: unknown) => setName(field(e).value)}
        />
        <Switch id="on" checked={on} onChange={(e: unknown) => setOn(field(e).checked)}>
          On
        </Switch>
        <Button id="count" className="mine" onClick={() => setClicks(clicks + 1)}>
          <CheckIcon />
          Count
        </Button>
        <Button id="open" opens="ask">
          Open
        </Button>
        <Dialog
          id="ask"
          title="Delete it?"
          description="There is no way back."
          wide
          onClose={() => setClosed(true)}
        >
          <DialogActions>
            <Button id="close" closes="ask">
              Cancel
            </Button>
          </DialogActions>
        </Dialog>
        <Empty>
          Nothing yet. Press <Kbd>A</Kbd>.
        </Empty>
        <Bar />
        <Menu label="More">
          <MenuItem title="Copy" onClick={() => setClicks(clicks + 10)} />
          <MenuItem title="Paste" onClick={() => setClicks(clicks + 100)} />
        </Menu>
        <TaskApp />
        <output>{JSON.stringify({ name, on, clicks, closed })}</output>
        <Gallery />
        <DataGallery />
        <ProviderGallery />
        <IconGallery />
        <AppGallery />
        <AppHints />
        <CropGallery />
        <GuideGallery />
        <CodeGallery />
        <NarrowGallery />
      </main>
    );
  };
}
