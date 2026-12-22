/**
 * 版の形と進み方の決まり（scripts/release.ts から使う。試験は tests/releaseVersion.test.ts）。
 * 入出力を持たない計算だけをここに置く。
 */

/** 出してよい版の形。x.y.z か、プレリリースの x.y.z-alpha.N / -beta.N / -rc.N */
export const VERSION_RE = /^\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/u;

const STAGES = ['alpha', 'beta', 'rc'] as const;
/** 正式版の段。同じ x.y.z なら alpha(0) < beta(1) < rc(2) < 正式版(3) */
const FINAL = STAGES.length;

/** プレリリースの番号は 1 から始める（alpha.1・beta.1・rc.1） */
const FIRST = 1;

/** 版を分けたもの。stage は alpha=0・beta=1・rc=2・正式版=3、n はプレリリースの番号（正式版は 0） */
export type Parsed = { x: number; y: number; z: number; stage: number; n: number };

/** 版を (x y z 段 N) に分ける。知らない段は正式版と同じ扱い（VERSION_RE で先に弾く） */
export function parse(version: string): Parsed {
  const dash = version.indexOf('-');
  const core = dash === -1 ? version : version.slice(0, dash);
  const [x = 0, y = 0, z = 0] = core.split('.').map(Number);
  if (dash === -1) return { x, y, z, stage: FINAL, n: 0 };
  const pre = version.slice(dash + 1);
  const name = pre.slice(0, pre.indexOf('.'));
  const stage = (STAGES as readonly string[]).indexOf(name);
  return {
    x,
    y,
    z,
    stage: stage === -1 ? FINAL : stage,
    n: Number(pre.slice(pre.lastIndexOf('.') + 1)),
  };
}

/**
 * npm の dist-tag。プレリリースはその段の名前（alpha・beta・rc）に出し、npm i @soroe/soroe の latest は動かさない。
 * 使う人は npm i @soroe/soroe@beta のように段を選んで入れる
 */
export function distTag(version: string): string {
  return /-(?<stage>alpha|beta|rc)\./u.exec(version)?.groups?.['stage'] ?? 'latest';
}

/** 一般公開の前に出してよい版か。0.0.x（とそのプレリリース）と、0.1.0 のプレリリースだけ（正式版の 0.1.0 は一般公開のとき） */
export function allowedBeforePublic(version: string): boolean {
  return version.startsWith('0.0.') || version.startsWith('0.1.0-');
}

/** npm version は段の最初を .0 にするので、最初の番号に直す（0.0.3-alpha.0 → 0.0.3-alpha.1）。ほかはそのまま */
export function firstOfStage(version: string): string {
  return version.replace(/(?<=-(?:alpha|beta|rc)\.)0$/u, String(FIRST));
}

/**
 * 前の版から次に出してよい版か。版を飛ばさず、戻らず、1 段だけ進むものだけを通す。
 *   正式版 x.y.z の次: x.y.(z+1)、またはそのプレリリースの .1（x.y.(z+1)-alpha.1 / -beta.1 / -rc.1）。
 *     x.(y+1).0・(x+1).0.0 とそのプレリリースの .1 も（一般公開（publicRelease）の前は allowedBeforePublic のものだけ）
 *   プレリリース x.y.z-段.N の次: 同じ段の N+1、後ろの段の .1（alpha → beta / rc、beta → rc）、正式版 x.y.z
 */
export function validStep(prev: string, next: string, publicRelease: boolean): boolean {
  if (!publicRelease && !allowedBeforePublic(next)) return false;
  const p = parse(prev);
  const n = parse(next);
  if (p.stage < FINAL) {
    // プレリリースから: x.y.z は変えない
    if (n.x !== p.x || n.y !== p.y || n.z !== p.z) return false;
    if (n.stage === FINAL) return true;
    if (n.stage === p.stage && n.n === p.n + 1) return true;
    return n.stage > p.stage && n.n === FIRST;
  }
  // 正式版から: 次の x.y.z のどれかで、プレリリースなら .1 から
  if (n.stage !== FINAL && n.n !== FIRST) return false;
  if (n.x === p.x && n.y === p.y && n.z === p.z + 1) return true;
  if (n.x === p.x && n.y === p.y + 1 && n.z === 0) return true;
  return n.x === p.x + 1 && n.y === 0 && n.z === 0;
}

/** a が b より新しいか（x.y.z、段、番号の順に比べる） */
function newer(a: Parsed, b: Parsed): boolean {
  for (const key of ['x', 'y', 'z', 'stage', 'n'] as const) {
    if (a[key] !== b[key]) return a[key] > b[key];
  }
  return false;
}

/** 版の並びのうち一番新しいもの（出してよい形のものだけを見る）。1 つも無ければ undefined */
export function newest(versions: Iterable<string>): string | undefined {
  let best: string | undefined;
  for (const v of versions) {
    if (!VERSION_RE.test(v)) continue;
    if (best === undefined || newer(parse(v), parse(best))) best = v;
  }
  return best;
}

/** a が b より古いか（a はプレリリースでもよい、b は正式版）。x.y.z を数で比べ、同じならプレリリースのほうが古い */
export function olderThanRelease(a: string, b: string): boolean {
  const pa = parse(a);
  const pb = parse(b);
  for (const key of ['x', 'y', 'z'] as const) {
    if (pa[key] !== pb[key]) return pa[key] < pb[key];
  }
  return a.includes('-');
}
