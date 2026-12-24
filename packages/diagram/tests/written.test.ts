/** State, class and entity diagrams of Mermaid and tables of SQL as diagrams, and texts that are none. */
import { describe, expect, test } from 'bun:test';

import { plain } from '../src/model';
import { failing, forms, joins, lines, shapes } from './writtenThings';

describe('state diagrams', () => {
  const text = `stateDiagram-v2
    direction LR
    [*] --> Still
    Still : Does nothing
    Still --> Moving : go %% a comment
    state "Goes on" as Moving
    state Deep {
      [*] --> In
      --
      [*] --> Other
      In --> [*]
    }
    state pick <<choice>>
    state part <<fork>>
    Moving --> pick
    classDef bad fill:#f00
    class Still bad
    note right of Still
      two
      lines
    end note
    note left of Moving : one`;
  test('states, starts and ends of each machine, signs and notes', () => {
    expect(forms(text)).toEqual([
      'swimlane Deep',
      'ellipse ',
      'rectangle Does nothing',
      'rectangle Goes on',
      'ellipse ',
      'rectangle In',
      'ellipse ',
      'rectangle Other',
      'doubleEllipse ',
      'rhombus ',
      'rectangle ',
      'note two\nlines',
      'note one',
    ]);
    expect(joins(text)).toContain('Does nothing [go] Goes on');
    expect(shapes(text)[2]?.look.fill).toBe('#f00');
  });
});

describe('class diagrams', () => {
  const text = `classDiagram
    direction LR
    class Animal["An animal"] {
      <<abstract>>
      +int age
      +List~List~int~~ all$
      +eat(food) bool*
    }
    Animal <|-- Duck : is a
    Duck : +swim()
    Pond "1" o--> "0..*" Duck
    \`My Class\` ..|> Animal
    class Box~T~
    <<service>> Duck
    namespace Sea {
      class Fish:::blue { +size }
    }
    classDef blue fill:#00f
    note for Duck "A <br> note"
    note "Free"`;
  test('members in blocks, kinds, generics, heads and counts', () => {
    const all = forms(text);
    expect(all).toContain('swimlane «abstract»\nAn animal');
    expect(all).toContain('swimlane «service»\nDuck');
    expect(all).toContain('swimlane Box<T>');
    expect(all).toContain('text +List<List<int>> all');
    expect(all).toContain('text +eat(food) bool');
    expect(all).toContain('note Free');
    expect(shapes(text).filter(({ shape }) => shape === 'line')).toHaveLength(1);
    expect(joins(text).slice(0, 3)).toEqual([
      '«abstract»\nAn animal [is a] «service»\nDuck',
      'Pond [] «service»\nDuck',
      'My Class [] «abstract»\nAn animal',
    ]);
    const [first, second, third] = lines(text);
    expect(first?.start).toMatchObject({ head: 'block', filled: false });
    expect([second?.start.head, second?.start.filled, second?.end.head]).toEqual([
      'diamond',
      false,
      'open',
    ]);
    expect(third?.look.dash).toHaveLength(2);
    const counts = shapes(text).filter(({ placed }) => placed !== undefined);
    expect(counts.map((one) => [plain(one.text), one.placed?.x])).toEqual([
      ['1', -0.7],
      ['0..*', 0.7],
    ]);
    const fish = shapes(text).find((one) => plain(one.text) === 'Fish');
    expect(fish?.look.fill).toBe('#00f');
  });
});

describe('entities', () => {
  test('counts, fields, names with spaces and other names', () => {
    const text = `erDiagram
      direction LR
      CUSTOMER ||--o{ "LINE ITEM" : "has many"
      a[Person] {
        string id PK, FK "a key"
        int *n
      }
      a |o..|{ CUSTOMER : ""
      one zero or one to one or more CUSTOMER : in
      subgraph s [Group]
        z
      end
      style a fill:#0f0`;
    expect(forms(text)).toContain('text PK, FK  id: string  (a key)');
    expect(forms(text)).toContain('text PK  n: int');
    expect(joins(text)).toEqual([
      'CUSTOMER [has many] LINE ITEM',
      'Person [] CUSTOMER',
      'one [in] CUSTOMER',
    ]);
    expect(lines(text).map(({ start, end }) => `${start.head} ${end.head}`)).toEqual([
      'ERmandOne ERzeroToMany',
      'ERzeroToOne ERoneToMany',
      'ERzeroToOne ERoneToMany',
    ]);
  });
});

describe('SQL', () => {
  const text = `-- a comment; with a sign
    CREATE TABLE users (id SERIAL PRIMARY KEY, "full name" VARCHAR(10), mail text UNIQUE);
    /* another */ create table if not exists shop.orders (
      id bigint, user_id int NOT NULL REFERENCES users (id), old_user int,
      total DECIMAL(10, 2) DEFAULT 0.0 CHECK (total > 0),
      note text DEFAULT 'a; b',
      PRIMARY KEY (id), KEY k (user_id), UNIQUE KEY u (user_id, total),
      CONSTRAINT f FOREIGN KEY (old_user) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB;
    CREATE TABLE \`profile\` (user_id int PRIMARY KEY, FOREIGN KEY (user_id) REFERENCES users(id));
    INSERT INTO users VALUES (1);
    ALTER TABLE ONLY [profile] ADD CONSTRAINT x FOREIGN KEY (order_id) REFERENCES orders (id);
    ALTER TABLE missing ADD FOREIGN KEY (a) REFERENCES users (id);`;
  test('tables, their columns and the keys between them', () => {
    expect(forms(text)).toEqual([
      'swimlane users',
      'text PK  id: SERIAL',
      'text full name: VARCHAR(10)',
      'text UK  mail: text',
      'swimlane shop.orders',
      'text PK  id: bigint',
      'text FK, UK  user_id: int',
      'text FK  old_user: int',
      'text UK  total: DECIMAL(10, 2)',
      'text note: text',
      'swimlane profile',
      'text PK, FK  user_id: int',
    ]);
    expect(joins(text)).toEqual([
      'users [] shop.orders',
      'users [] shop.orders',
      'users [] profile',
      'shop.orders [] profile',
    ]);
    expect(lines(text).map(({ start }) => start.head)).toEqual([
      'ERmandOne',
      'ERzeroToOne',
      'ERmandOne',
      'ERmandOne',
    ]);
  });
});

describe('what cannot be read', () => {
  test('says the line', () => {
    expect(failing('graph TD\n  A --> B\n  A --> [').line).toBe(3);
    expect(failing('graph TD\n  A["x\ny"] --> B\n  C D').line).toBe(4);
    expect(failing('graph TD\nend').line).toBe(2);
    expect(failing('stateDiagram\n\n  ??? what').line).toBe(3);
    expect(failing('stateDiagram\n}').line).toBe(2);
    expect(failing('classDiagram\n  A <- B').line).toBe(2);
    expect(failing('erDiagram\n  A {\n  bad\n  }').line).toBe(3);
  });
  test('soon, also in a long line', () => {
    // What a rule could share out in many ways: it froze for half a minute with 4,000 spaces
    for (const start of ['classDiagram\nclass a', 'erDiagram\na', 'stateDiagram\na', 'graph TD\na'])
      for (const part of [' ', '\t', 'x--', 'a,', '"', ' -->']) {
        const from = performance.now();
        expect(failing(`${start} ${part.repeat(4000)}!`).line).toBeGreaterThan(1);
        expect(performance.now() - from).toBeLessThan(2000);
      }
  });
  test('or that it is none of the kinds', () => {
    expect(failing('hello').line).toBeUndefined();
    expect(failing('pie title x').line).toBeUndefined();
    expect(failing('graph TD').line).toBeUndefined();
    expect(failing('CREATE TABLE AS SELECT 1').line).toBeUndefined();
  });
});
