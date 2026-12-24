/** The names of AsciiMath (https://asciimath.org), and what each of them is in TeX. */

/** Names that are the same in both but for the backslash. */
const ALIKE =
  'alpha beta chi delta Delta epsilon varepsilon eta gamma Gamma iota kappa lambda Lambda mu nu omega Omega phi ' +
  'varphi Phi pi Pi psi Psi rho sigma Sigma tau theta vartheta Theta upsilon xi Xi zeta sum prod int oint aleph ' +
  'vdots ddots quad diamond square in lfloor rfloor lceil rceil cdots setminus';
/** Functions: what follows them belongs to them. */
const FUNCTIONS =
  'sin cos tan sec csc cot arcsin arccos arctan sinh cosh tanh coth exp log ln det dim gcd';
/** Functions that TeX has no name for. */
const NAMED = 'sech csch lcm lub glb Sin Cos Tan Log Ln';

/** Two spaces between each name with its TeX and the next. */
const OTHERS = String.raw`
* \cdot  ** \ast  *** \star  // /  \\ \backslash  xx \times  -: \div  divide \div  times \times  cdot \cdot
ast \ast  star \star  |>< \ltimes  |><| \rtimes  bowtie \bowtie  @ \circ  circ \circ  o+ \oplus  oplus \oplus
ox \otimes  otimes \otimes  o. \odot  odot \odot  ^^ \wedge  wedge \wedge  ^^^ \bigwedge  bigwedge \bigwedge
vv \vee  vee \vee  vvv \bigvee  bigvee \bigvee  nn \cap  cap \cap  nnn \bigcap  bigcap \bigcap  uu \cup  cup \cup
uuu \bigcup  bigcup \bigcup  del \partial  partial \partial  grad \nabla  nabla \nabla  +- \pm  pm \pm  -+ \mp
mp \mp  O/ \emptyset  emptyset \emptyset  oo \infty  infty \infty  /_ \angle  angle \angle  /_\ \triangle
triangle \triangle  :. \therefore  therefore \therefore  :' \because  because \because  ... \ldots  ldots \ldots
frown \frown  CC \mathbb{C}  NN \mathbb{N}  QQ \mathbb{Q}  RR \mathbb{R}  ZZ \mathbb{Z}  != \ne  ne \ne  < <  lt <
> >  gt >  <= \le  le \le  lt= \le  >= \ge  ge \ge  gt= \ge  mlt \ll  ll \ll  mgt \gg  gg \gg  -< \prec
prec \prec  -lt \prec  >- \succ  succ \succ  -<= \preceq  preceq \preceq  >-= \succeq  succeq \succeq  !in \notin
notin \notin  sub \subset  subset \subset  sup \supset  supset \supset  sube \subseteq  subseteq \subseteq
supe \supseteq  supseteq \supseteq  -= \equiv  equiv \equiv  ~= \cong  cong \cong  ~~ \approx  approx \approx
~ \sim  sim \sim  prop \propto  propto \propto  and \text{ and }  or \text{ or }  not \neg  neg \neg
=> \Rightarrow  implies \Rightarrow  if \text{if }  <=> \Leftrightarrow  iff \Leftrightarrow  AA \forall
forall \forall  EE \exists  exists \exists  _|_ \bot  bot \bot  TT \top  top \top  |-- \vdash  vdash \vdash
|== \models  models \models  uarr \uparrow  uparrow \uparrow  darr \downarrow  downarrow \downarrow
rarr \rightarrow  rightarrow \rightarrow  -> \to  to \to  >-> \rightarrowtail  rightarrowtail \rightarrowtail
->> \twoheadrightarrow  twoheadrightarrow \twoheadrightarrow  |-> \mapsto  mapsto \mapsto  larr \leftarrow
leftarrow \leftarrow  harr \leftrightarrow  leftrightarrow \leftrightarrow  rArr \Rightarrow
Rightarrow \Rightarrow  lArr \Leftarrow  Leftarrow \Leftarrow  hArr \Leftrightarrow
Leftrightarrow \Leftrightarrow  lim \lim  Lim \operatorname{Lim}  min \min  max \max  mod \mathrel{\text{mod}}
dx {dx}  dy {dy}  dz {dz}  dt {dt}  # \#  % \%  & \&  $ \$`;

/** What takes the next thing, or the next two, as TeX has it. */
const ONE = {
  sqrt: String.raw`\sqrt`,
  hat: String.raw`\hat`,
  bar: String.raw`\overline`,
  overline: String.raw`\overline`,
  vec: String.raw`\vec`,
  dot: String.raw`\dot`,
  ddot: String.raw`\ddot`,
  tilde: String.raw`\tilde`,
  overarc: String.raw`\overparen`,
  ul: String.raw`\underline`,
  underline: String.raw`\underline`,
  ubrace: String.raw`\underbrace`,
  underbrace: String.raw`\underbrace`,
  obrace: String.raw`\overbrace`,
  overbrace: String.raw`\overbrace`,
  cancel: String.raw`\cancel`,
  bb: String.raw`\mathbf`,
  mathbf: String.raw`\mathbf`,
  bbb: String.raw`\mathbb`,
  mathbb: String.raw`\mathbb`,
  cc: String.raw`\mathcal`,
  mathcal: String.raw`\mathcal`,
  tt: String.raw`\mathtt`,
  mathtt: String.raw`\mathtt`,
  fr: String.raw`\mathfrak`,
  mathfrak: String.raw`\mathfrak`,
  sf: String.raw`\mathsf`,
  mathsf: String.raw`\mathsf`,
  abs: '| |',
  norm: String.raw`\| \|`,
  floor: String.raw`\lfloor \rfloor`,
  ceil: String.raw`\lceil \rceil`,
};
const TWO = ['frac', 'root', 'stackrel', 'overset', 'underset', 'color'];

const OPEN = {
  '(': '(',
  '[': '[',
  '{': String.raw`\{`,
  '(:': String.raw`\langle`,
  '<<': String.raw`\langle`,
  langle: String.raw`\langle`,
  '{:': '.',
};
const CLOSE = {
  ')': ')',
  ']': ']',
  '}': String.raw`\}`,
  ':)': String.raw`\rangle`,
  '>>': String.raw`\rangle`,
  rangle: String.raw`\rangle`,
  ':}': '.',
};

export type AsciiSymbol = {
  readonly name: string;
  readonly kind: 'sign' | 'function' | 'one' | 'two' | 'open' | 'close' | 'other';
  readonly tex: string;
};
const symbols = new Map<string, AsciiSymbol>();
const put = (kind: AsciiSymbol['kind'], all: Iterable<readonly [string, string]>): void => {
  for (const [name, tex] of all) symbols.set(name, { name, kind, tex });
};
put(
  'sign',
  ALIKE.split(' ').map((name) => [name, `\\${name}`]),
);
put(
  'sign',
  OTHERS.trim()
    .split(/ {2}|\n/u)
    .map((pair) => {
      const at = pair.indexOf(' ');
      return [pair.slice(0, at), pair.slice(at + 1)];
    }),
);
put(
  'function',
  FUNCTIONS.split(' ').map((name) => [name, `\\${name}`]),
);
put(
  'function',
  NAMED.split(' ').map((name) => [name, `\\operatorname{${name}}`]),
);
put('function', [
  ['f', 'f'],
  ['g', 'g'],
]);
put('one', Object.entries(ONE));
put(
  'two',
  TWO.map((name) => [name, name]),
);
put('open', Object.entries(OPEN));
put('close', Object.entries(CLOSE));
put('other', [
  ['/', '/'],
  ['_', '_'],
  ['^', '^'],
  ['|', '|'],
  ['text', 'text'],
  ['mbox', 'text'],
  ['"', 'text'],
]);

const LONGEST = Math.max(...Array.from(symbols.keys(), (name) => name.length));
/** The longest name that begins at a place of a text. */
export function symbolAt(text: string, at: number): AsciiSymbol | undefined {
  for (let length = LONGEST; length > 0; length -= 1) {
    const symbol = symbols.get(text.slice(at, at + length));
    if (symbol?.name.length === length) return symbol;
  }
  return undefined;
}
