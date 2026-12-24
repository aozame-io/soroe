/** A formula of Word as one line of text: `(a+b)/2`, `x^2`. Read as it is, the parts would run together. */
import { elements, inside, textOf, type XmlNode } from './xml';

const grouped = (text: string): string => (/^[\p{L}\p{N}.]*$/u.test(text) ? text : `(${text})`);

export function mathText(node: XmlNode | undefined): string {
  if (node === undefined) return '';
  const part = (name: string): string => mathText(inside(node, name));
  switch (node.name) {
    case 't': {
      return textOf(node);
    }
    case 'f': {
      return `${grouped(part('num'))}/${grouped(part('den'))}`;
    }
    case 'sSup': {
      return `${grouped(part('e'))}^${grouped(part('sup'))}`;
    }
    case 'sSub': {
      return `${grouped(part('e'))}_${grouped(part('sub'))}`;
    }
    case 'sSubSup': {
      return `${grouped(part('e'))}_${grouped(part('sub'))}^${grouped(part('sup'))}`;
    }
    case 'rad': {
      const degree = part('deg');
      return `${degree === '' ? '' : grouped(degree)}√${grouped(part('e'))}`;
    }
    case 'nary': {
      const sign = inside(node, 'naryPr', 'chr')?.attrs['val'] ?? '∫';
      const [low, high] = [part('sub'), part('sup')];
      return `${sign}${low === '' ? '' : `_${grouped(low)}`}${high === '' ? '' : `^${grouped(high)}`} ${part('e')}`;
    }
    case 'd': {
      const about = inside(node, 'dPr');
      const [open, close] = [inside(about, 'begChr'), inside(about, 'endChr')];
      const inner = elements(node, 'e').map(mathText).join(', ');
      return `${open?.attrs['val'] ?? '('}${inner}${close?.attrs['val'] ?? ')'}`;
    }
    default: {
      return elements(node).map(mathText).join('');
    }
  }
}
