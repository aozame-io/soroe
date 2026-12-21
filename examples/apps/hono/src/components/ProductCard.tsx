import { money, type Product } from '../../../shared/data';
import { Button } from './Button';

export type ProductCardProps = {
  product: Product;
  currency?: string;
  onAddToCart?: (id: string) => void;
};

export function ProductCard({ product, currency = 'USD', onAddToCart }: ProductCardProps) {
  const soldOut = product.stock === 0;
  return (
    <article className="product" aria-label={product.name}>
      <div className="product__image" role="img" aria-label={`Photo of ${product.name}`} />
      <h3 className="product__name">{product.name}</h3>
      <div className="product__price">
        {money(product.salePrice ?? product.price, currency)}
        {product.salePrice !== undefined && <s>{money(product.price, currency)}</s>}
      </div>
      <div>
        {soldOut ? (
          <span className="badge badge--refunded">Sold out</span>
        ) : product.stock < 5 ? (
          <span className="badge badge--pending">{`Only ${product.stock} left`}</span>
        ) : (
          <span className="badge badge--paid">In stock</span>
        )}
      </div>
      <Button
        label="Add to cart"
        variant="primary"
        disabled={soldOut}
        onClick={() => onAddToCart?.(product.id)}
      />
    </article>
  );
}
