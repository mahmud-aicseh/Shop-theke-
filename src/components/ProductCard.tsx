import {useState} from 'react';
import {Check, Heart} from 'lucide-react';
import {CardRadius, Product} from '../types';
import {ProductVisual} from './ProductVisual';

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  isDarkTheme: boolean;
  accentColor: string;
  cardRadius: CardRadius;
  currencySymbol: string;
  onToggleSave: (productId: string) => void;
  onOpenDetail: (product: Product) => void;
  onQuickAdd: (productId: string, variantId: string) => void;
}

export function ProductCard({
  product,
  isSaved,
  isDarkTheme,
  accentColor,
  cardRadius,
  currencySymbol,
  onToggleSave,
  onOpenDetail,
  onQuickAdd,
}: ProductCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? 'default',
  );
  const [justAdded, setJustAdded] = useState(false);

  const radiusClass =
    cardRadius === 'soft'
      ? 'rounded-xl overflow-hidden'
      : cardRadius === 'subtle'
        ? 'rounded-md overflow-hidden'
        : 'rounded-none';

  const cardSurface = isDarkTheme
    ? 'border-[#2B2D30] bg-[#1C1E20] hover:border-[#4B4E54]'
    : 'border-[#E5E5E2] bg-white hover:border-[#C8C8C3]';
  const titleColor = isDarkTheme ? 'text-[#F5F5F3]' : 'text-[#141413]';
  const mutedColor = isDarkTheme ? 'text-[#A6A8AD]' : 'text-[#575753]';
  const dividerColor = isDarkTheme ? 'border-[#2B2D30]' : 'border-[#F0F0EC]';

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onQuickAdd(product.id, selectedVariantId);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      className={`group flex flex-col border transition-all duration-200 hover:-translate-y-0.5 ${radiusClass} ${cardSurface}`}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          aria-label={`View details for ${product.name}`}
          className="block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
        >
          <ProductVisual
            name={product.name}
            image={product.image}
            illustrationId={product.illustrationId}
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(product.id);
          }}
          aria-label={
            isSaved
              ? `Remove ${product.name} from saved`
              : `Save ${product.name}`
          }
          aria-pressed={isSaved}
          className="absolute top-3 right-3 flex h-10 w-10 cursor-pointer items-center justify-center bg-[#FAFAFA]/90 text-[#141413] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2"
        >
          <Heart
            className="h-4 w-4 transition-colors"
            style={{
              color: isSaved ? accentColor : '#575753',
              fill: isSaved ? accentColor : 'none',
            }}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className={`flex items-center justify-between gap-2 text-xs ${mutedColor}`}>
            <span className="truncate">
              {product.nicheLabel} <span aria-hidden="true">·</span> {product.material}
            </span>
            {product.tag && (
              <span
                className="shrink-0 font-medium"
                style={{color: isDarkTheme ? '#D6D8DC' : accentColor}}
              >
                {product.tag}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="mt-2 block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:underline"
          >
            <h3 className={`text-base font-semibold tracking-tight transition-colors ${titleColor}`}>
              {product.name}
            </h3>
          </button>

          <div
            className="mt-3 flex items-center gap-2"
            role="group"
            aria-label={`${product.name} finishes`}
          >
            {product.variants.map((variant) => {
              const active = variant.id === selectedVariantId;
              return (
                <button
                  key={variant.id}
                  type="button"
                  title={variant.label}
                  aria-label={`Select ${variant.label}`}
                  aria-pressed={active}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedVariantId(variant.id);
                  }}
                  className={`flex h-6 w-6 cursor-pointer items-center justify-center border p-0.5 transition-all ${
                    active
                      ? isDarkTheme
                        ? 'border-white'
                        : 'border-[#141413]'
                      : 'border-transparent hover:border-[#9E9E99]'
                  }`}
                >
                  <span
                    className="block h-full w-full border border-black/15"
                    style={{backgroundColor: variant.swatch}}
                  />
                </button>
              );
            })}
            <span className={`ml-1 truncate text-xs ${mutedColor}`}>
              {product.variants.find((v) => v.id === selectedVariantId)?.label}
            </span>
          </div>
        </div>

        <div className={`mt-5 flex items-center justify-between border-t pt-4 ${dividerColor}`}>
          <span className={`text-[15px] font-semibold tabular-nums ${titleColor}`}>
            {currencySymbol}
            {product.price}
          </span>
          <button
            type="button"
            onClick={handleQuickAdd}
            style={
              justAdded
                ? {backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF'}
                : isDarkTheme
                  ? {borderColor: '#4B4E54', color: '#F5F5F3'}
                  : {borderColor: '#141413', color: '#141413'}
            }
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 hover:opacity-85"
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Added
              </>
            ) : (
              'Add to Bag'
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
