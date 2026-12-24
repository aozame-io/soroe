/** @jsxImportSource #jsx */
/** The hints of an installable web app, which the catalog has as samples to copy. */
import { InstallHint, OfflineHint, UpdateHint } from '../../../ui-catalog/stories/appHints';
import { Button } from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

export function createAppHints(useState: UseState) {
  return function AppHints() {
    const [isOnline, setIsOnline] = useState(true);
    const [update, setUpdate] = useState('none');
    const [isLater, setIsLater] = useState(false);
    return (
      <section id="hints">
        <Button onClick={() => setIsOnline(!isOnline)}>Connection</Button>
        <Button onClick={() => setUpdate('ready')}>Arrive</Button>
        <OfflineHint online={isOnline} />
        {isLater ? null : (
          <InstallHint way="ios" onInstall={() => undefined} onLater={() => setIsLater(true)} />
        )}
        <UpdateHint
          ready={update !== 'none'}
          busy={update === 'busy'}
          onUpdate={() => setUpdate('busy')}
        />
      </section>
    );
  };
}
