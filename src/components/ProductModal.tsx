import {useEffect, useState} from 'react';
import {Check, Heart, Minus, Plus, X} from 'lucide-react';
import {Product} from '../types';
import {ProductVisual} from './ProductVisual';

interface ProductModalProps {
  product: Product | null;
  isSaved: boolean;
  currencySymbol: string;
  onClose: () => void;
  onToggleSave: (productId: string) => void;
  onAddToBag: (productId: string, variantId: string, quantity: number) => void;
}

export function ProductModal({
  product,
  isSaved,
  currencySymbol,
  onClose,
  onToggleSave,
  onAddToBag,
}: ProductModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0].id);
      setQuantity(1);
      setAdded(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];

  const handleAdd = () => {
    onAddToBag(product.id, activeVariant.id, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#E5E5E2] bg-[#FAFAFA]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-[#FAFAFA] text-[#141413] transition-colors hover:bg-[#141413] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A3E]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left column: Visual + Specification table */}
          <div className="border-b border-[#E5E5E2] bg-white p-6 lg:col-span-7 lg:border-r lg:border-b-0 lg:p-8">
            <ProductVisual
              name={product.name}
              image={product.image}
              illustrationId={product.illustrationId}
            />

            <div className="mt-6 border-t border-[#E5E5E2] pt-5">
              <h4 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                Specifications
              </h4>
              <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#575753]">Materials</dt>
                  <dd className="mt-0.5 font-medium text-[#141413]">
                    {product.specs.materials}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#575753]">Dimensions</dt>
                  <dd className="mt-0.5 font-medium text-[#141413] tabular-nums">
                    {product.specs.dimensions}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#575753]">Provenance</dt>
                  <dd className="mt-0.5 font-medium text-[#141413]">
                    {product.specs.origin}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#575753]">Care & Coverage</dt>
                  <dd className="mt-0.5 font-medium text-[#141413]">
                    {product.specs.warranty}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right column: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between p-6 lg:col-span-5 lg:p-8">
            <div>
              <div className="pr-10 text-xs text-[#575753]">
                {product.nicheLabel} <span aria-hidden="true">·</span> {product.material}
              </div>

              <h2
                id="pdp-title"
                className="mt-2 font-display text-3xl leading-tight font-semibold text-[#141413]"
                style={{textWrap: 'balance'}}
              >
                {product.name}
              </h2>

              <div className="mt-4 flex items-baseline justify-between border-b border-[#E5E5E2] pb-4">
                <span className="text-xl font-semibold text-[#141413] tabular-nums">
                  {currencySymbol}
                  {product.price}
                </span>
                <span className="text-xs font-medium text-[#2C4A3E] tabular-nums">
                  {product.stockCount <= 6
                    ? `Limited stock · ${product.stockCount} remaining`
                    : 'In Stock · Ships in 24h'}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#575753]">
                {product.description}
              </p>

              {/* Variant selector */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#141413]">Finish / Edition</span>
                  <span className="text-[#575753]">{activeVariant.label}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = variant.id === activeVariant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A3E] ${
                          active
                            ? 'border-[#141413] bg-white text-[#141413]'
                            : 'border-[#E5E5E2] bg-transparent text-[#575753] hover:border-[#C8C8C3] hover:text-[#141413]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 border border-black/15"
                          style={{backgroundColor: variant.swatch}}
                        />
                        {variant.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity stepper */}
              <div className="mt-6">
                <span className="block text-xs font-medium text-[#141413]">
                  Quantity
                </span>
                <div className="mt-2 inline-flex items-center border border-[#E5E5E2] bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center text-[#141413] transition-colors hover:bg-[#F2F2F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A3E]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium text-[#141413] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stockCount, q + 1))
                    }
                    className="flex h-10 w-10 cursor-pointer items-center justify-center text-[#141413] transition-colors hover:bg-[#F2F2F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A3E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Purchase actions */}
            <div className="mt-8 space-y-2.5 border-t border-[#E5E5E2] pt-5">
              <button
                type="button"
                onClick={handleAdd}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A3E] focus-visible:ring-offset-2 ${
                  added
                    ? 'bg-[#2C4A3E]'
                    : 'bg-[#141413] hover:bg-[#2C4A3E]'
                }`}
              >
                {added ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Added to Bag
                  </>
                ) : (
                  `Add to Bag — ${currencySymbol}${product.price * quantity}`
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleSave(product.id)}
                className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 border border-[#E5E5E2] bg-white px-5 py-2.5 text-xs font-medium text-[#141413] transition-colors hover:border-[#141413] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A3E]"
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    isSaved ? 'fill-[#2C4A3E] text-[#2C4A3E]' : 'text-[#575753]'
                  }`}
                />
                {isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
