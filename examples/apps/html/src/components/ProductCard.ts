import { money, type Product } from '../../../shared/data';
import { h } from '../dom';
import { Button } from './Button';

export type ProductCardProps = {
  product: Product;
  currency?: string;
  onAddToCart?: (id: string) => void;
};

export function ProductCard({ product, currency = 'USD', onAddToCart }: ProductCardProps) {
  const soldOut = product.stock === 0;
  return h(
    'article',
    { className: 'product', 'aria-label': product.name },
    h('div', {
      className: 'product__image',
      role: 'img',
      'aria-label': `Photo of ${product.name}`,
    }),
    h('h3', { className: 'product__name' }, product.name),
    h(
      'div',
      { className: 'product__price' },
      money(product.salePrice ?? product.price, currency),
      product.salePrice !== undefined && h('s', {}, money(product.price, currency)),
    ),
    h(
      'div',
      {},
      soldOut
        ? h('span', { className: 'badge badge--refunded' }, 'Sold out')
        : product.stock < 5
          ? h('span', { className: 'badge badge--pending' }, `Only ${product.stock} left`)
          : h('span', { className: 'badge badge--paid' }, 'In stock'),
    ),
    Button({
      label: 'Add to cart',
      variant: 'primary',
      disabled: soldOut,
      onClick: () => onAddToCart?.(product.id),
    }),
  );
}
