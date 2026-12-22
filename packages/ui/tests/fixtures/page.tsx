/** A page made with every JSX component. `jsx.test.ts` compiles it for React and for hono/jsx. */
import { Button, Dialog, DialogActions, Switch, TextField } from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

export function createPage(useState: UseState) {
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
          onChange={(e) => setName(e.currentTarget.value)}
        />
        <Switch id="on" checked={on} onChange={(e) => setOn(e.currentTarget.checked)}>
          On
        </Switch>
        <Button id="count" className="mine" onClick={() => setClicks(clicks + 1)}>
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
        <output>{JSON.stringify({ name, on, clicks, closed })}</output>
      </main>
    );
  };
}
