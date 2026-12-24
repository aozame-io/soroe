/** @jsxImportSource #jsx */
/** What has to fit beside a long text, or into the whole width, in places as narrow as on a phone. */
import {
  Button,
  Calendar,
  Choice,
  Choices,
  List,
  RangeCalendar,
  SortableList,
} from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

const LONG = 'Tell me by mail when something changes in the plan of the coming week';
const ROWS = [
  { id: 'long', title: LONG },
  { id: 'short', title: 'Milk' },
];
const DAY = '2026-12-22';
const BOTH = [undefined, true] as const;
const BOXES = (['checkbox', 'radio'] as const).flatMap((type) =>
  [true, false].map((checked) => ({ type, checked })),
);

const remove = ({ title }: { title: string }) => (
  <Button aria-label={`Delete ${title}`}>Delete</Button>
);

export function createNarrowGallery(useState: UseState) {
  return function NarrowGallery() {
    const [rows, setRows] = useState(ROWS);
    return (
      <section id="narrow" style={{ width: '350px' }}>
        <div id="narrow-choices" style={{ width: '200px' }}>
          <Choices role="group" label="Long">
            {BOXES.map(({ type, checked }) => (
              <Choice key={`${type} ${String(checked)}`} type={type} checked={checked}>
                {LONG}
              </Choice>
            ))}
          </Choices>
        </div>
        <div id="narrow-list">
          <List label="Rows" items={rows} actions={remove}>
            {({ title }) => title}
          </List>
        </div>
        <div id="narrow-sortable">
          <SortableList label="Rows in order" items={rows} onOrder={setRows} actions={remove} />
        </div>
        {BOTH.map((fill) => (
          <div key={String(fill)} id={fill === true ? 'narrow-filled' : 'narrow-calendars'}>
            <Calendar fill={fill} today={DAY} value={DAY} onChange={() => undefined} />
            <RangeCalendar
              fill={fill}
              today={DAY}
              value={{ start: DAY, end: DAY }}
              onChange={() => undefined}
            />
          </div>
        ))}
      </section>
    );
  };
}
