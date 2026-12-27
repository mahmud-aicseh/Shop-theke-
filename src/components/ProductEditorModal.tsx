import {useEffect, useState} from 'react';
import {Plus, Trash2, Upload, X} from 'lucide-react';
import {
  fetchMediaLibrary,
  saveMediaAsset,
  uploadImageFile,
} from '../lib/storeService';
import {
  CategoryItem,
  IllustrationId,
  MediaAsset,
  Product,
  ProductVariant,
} from '../types';
import {ProductVisual} from './ProductVisual';

interface ProductEditorModalProps {
  isOpen: boolean;
  initialProduct: Product | null;
  categories: CategoryItem[];
  nextRank: number;
  onClose: () => void;
  onSave: (product: Product, isNew: boolean) => Promise<void>;
}

const ILLUSTRATION_OPTIONS: {id: IllustrationId; label: string}[] = [
  {id: 'desk-lamp', label: 'Cantilever Lamp Plate'},
  {id: 'studio-keyboard', label: 'Studio Keyboard Plate'},
  {id: 'parfum-flacon', label: 'Fragrance Flacon Plate'},
  {id: 'cotton-overshirt', label: 'Overshirt Silhouette Plate'},
  {id: 'brass-pen', label: 'Milled Pen Plate'},
];

function slugifyId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'product'}-${suffix}`;
}

export function ProductEditorModal({
  isOpen,
  initialProduct,
  categories,
  nextRank,
  onClose,
  onSave,
}: ProductEditorModalProps) {
  const isNew = !initialProduct;

  const [name, setName] = useState('');
  const [niche, setNiche] = useState(categories[0]?.id ?? 'home');
  const [material, setMaterial] = useState('');
  const [price, setPrice] = useState('120');
  const [stockCount, setStockCount] = useState('12');
  const [featuredRank, setFeaturedRank] = useState(String(nextRank));
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');

  const [visualMode, setVisualMode] = useState<'image' | 'illustration'>(
    'image',
  );
  const [imageUrl, setImageUrl] = useState('');
  const [illustrationId, setIllustrationId] =
    useState<IllustrationId>('desk-lamp');
  const [uploading, setUploading] = useState(false);
  const [libraryAssets, setLibraryAssets] = useState<MediaAsset[]>([]);

  const [variants, setVariants] = useState<ProductVariant[]>([
    {id: 'default', label: 'Chalk Matte', swatch: '#EAE7E1'},
  ]);

  const [materialsSpec, setMaterialsSpec] = useState('');
  const [dimensionsSpec, setDimensionsSpec] = useState('');
  const [originSpec, setOriginSpec] = useState('');
  const [warrantySpec, setWarrantySpec] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    fetchMediaLibrary()
      .then((list) => setLibraryAssets(list.slice(0, 8)))
      .catch(() => {
        // Ignore if media collection is empty
      });

    if (initialProduct) {
      setName(initialProduct.name);
      setNiche(initialProduct.niche);
      setMaterial(initialProduct.material);
      setPrice(String(initialProduct.price));
      setStockCount(String(initialProduct.stockCount));
      setFeaturedRank(String(initialProduct.featuredRank));
      setStatus(initialProduct.status ?? 'published');
      setTag(initialProduct.tag ?? '');
      setDescription(initialProduct.description);
      if (initialProduct.image) {
        setVisualMode('image');
        setImageUrl(initialProduct.image);
      } else if (initialProduct.illustrationId) {
        setVisualMode('illustration');
        setIllustrationId(initialProduct.illustrationId);
        setImageUrl('');
      } else {
        setVisualMode('image');
        setImageUrl('');
      }
      setVariants(
        initialProduct.variants.length > 0
          ? initialProduct.variants
          : [{id: 'default', label: 'Standard', swatch: '#EAE7E1'}],
      );
      setMaterialsSpec(initialProduct.specs.materials);
      setDimensionsSpec(initialProduct.specs.dimensions);
      setOriginSpec(initialProduct.specs.origin);
      setWarrantySpec(initialProduct.specs.warranty);
    } else {
      setName('');
      setNiche(categories[0]?.id ?? 'home');
      setMaterial('');
      setPrice('120');
      setStockCount('12');
      setFeaturedRank(String(nextRank));
      setStatus('published');
      setTag('');
      setDescription('');
      setVisualMode('image');
      setImageUrl('');
      setIllustrationId('desk-lamp');
      setVariants([
        {id: 'chalk', label: 'Chalk Matte', swatch: '#EAE7E1'},
        {id: 'obsidian', label: 'Obsidian', swatch: '#1F1F1E'},
      ]);
      setMaterialsSpec('');
      setDimensionsSpec('');
      setOriginSpec('');
      setWarrantySpec('2-year workshop guarantee');
    }
    setError('');
  }, [isOpen, initialProduct, categories, nextRank]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadImageFile(file);
      setVisualMode('image');
      setImageUrl(url);
      await saveMediaAsset({
        id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: file.name.replace(/\.[^.]+$/, '') || 'Product Upload',
        altText: name.trim() || file.name,
        url,
        source: 'upload',
      }).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddVariant = () => {
    if (variants.length >= 8) return;
    setVariants((prev) => [
      ...prev,
      {
        id: `finish-${prev.length + 1}`,
        label: `Finish ${prev.length + 1}`,
        swatch: '#7A7974',
      },
    ]);
  };

  const handleUpdateVariant = (
    index: number,
    field: 'label' | 'swatch',
    value: string,
  ) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === index
          ? {
              ...v,
              [field]: value,
              id:
                field === 'label'
                  ? value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-+|-+$/g, '') || `v-${i + 1}`
                  : v.id,
            }
          : v,
      ),
    );
  };

  const handleRemoveVariant = (index: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !material.trim() || !description.trim()) {
      setError('Product name, material, and description are required.');
      return;
    }
    const parsedPrice = Number(price);
    const parsedStock = Number(stockCount);
    const parsedRank = Number(featuredRank);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Enter a valid non-negative price.');
      return;
    }
    if (visualMode === 'image' && !imageUrl.trim()) {
      setError(
        'Upload an image, pick from Media Library, or switch to a Studio Plate.',
      );
      return;
    }

    const catObj = categories.find((c) => c.id === niche);
    const product: Product = {
      id: initialProduct?.id ?? slugifyId(name.trim()),
      name: name.trim(),
      niche,
      nicheLabel: catObj?.label ?? 'Home & Living',
      material: material.trim(),
      price: parsedPrice,
      tag: tag.trim() || undefined,
      stockCount: Number.isNaN(parsedStock) ? 0 : Math.max(0, parsedStock),
      featuredRank: Number.isNaN(parsedRank) ? nextRank : parsedRank,
      status,
      image: visualMode === 'image' ? imageUrl.trim() : undefined,
      illustrationId:
        visualMode === 'illustration' ? illustrationId : undefined,
      description: description.trim(),
      variants: variants.filter((v) => v.label.trim().length > 0),
      specs: {
        materials: materialsSpec.trim() || material.trim(),
        dimensions: dimensionsSpec.trim() || 'Standard studio dimensions',
        origin: originSpec.trim() || 'Independent Workshop',
        warranty: warrantySpec.trim() || '2-year guarantee',
      },
    };

    setSaving(true);
    setError('');
    try {
      await onSave(product, isNew);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save product.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-editor-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#E5E5E2] bg-[#FAFAFA]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E5E2] bg-white px-6 py-4">
          <h2
            id="product-editor-title"
            className="text-lg font-semibold text-[#141413]"
          >
            {isNew ? 'Upload New Product' : `Edit ${initialProduct?.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] hover:bg-[#141413] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Visual Uploader & Media Library Picker */}
          <div className="border-b border-[#E5E5E2] bg-white p-6 lg:col-span-5 lg:border-r lg:border-b-0">
            <span className="block text-xs font-semibold tracking-wider text-[#575753] uppercase">
              Product Media
            </span>

            <div className="mt-3 border border-[#E5E5E2]">
              <ProductVisual
                name={name || 'New Product Preview'}
                image={visualMode === 'image' ? imageUrl : undefined}
                illustrationId={
                  visualMode === 'illustration' ? illustrationId : undefined
                }
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisualMode('image')}
                className={`min-h-[38px] cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors ${
                  visualMode === 'image'
                    ? 'border-[#141413] bg-[#141413] text-white'
                    : 'border-[#E5E5E2] bg-white text-[#575753]'
                }`}
              >
                Photo Upload / URL
              </button>
              <button
                type="button"
                onClick={() => setVisualMode('illustration')}
                className={`min-h-[38px] cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors ${
                  visualMode === 'illustration'
                    ? 'border-[#141413] bg-[#141413] text-white'
                    : 'border-[#E5E5E2] bg-white text-[#575753]'
                }`}
              >
                Studio Plate
              </button>
            </div>

            {visualMode === 'image' ? (
              <div className="mt-4 space-y-3">
                <label className="flex min-h-[72px] cursor-pointer flex-col items-center justify-center border border-dashed border-[#C8C8C3] bg-[#FAFAFA] px-4 py-3 text-center transition-colors hover:border-[#141413]">
                  <Upload className="h-4 w-4 text-[#575753]" />
                  <span className="mt-1.5 text-xs font-medium text-[#141413]">
                    {uploading
                      ? 'Uploading image...'
                      : 'Upload image (PNG, JPG, WEBP)'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="sr-only"
                  />
                </label>

                <div>
                  <label
                    htmlFor="prod-image-url"
                    className="block text-xs font-medium text-[#575753]"
                  >
                    Or paste image URL
                  </label>
                  <input
                    id="prod-image-url"
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="/uploads/product.jpg or https://..."
                    className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                  />
                </div>

                {libraryAssets.length > 0 && (
                  <div>
                    <span className="block text-xs font-medium text-[#575753]">
                      Recent Media Library
                    </span>
                    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                      {libraryAssets.map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          title={asset.title}
                          onClick={() => setImageUrl(asset.url)}
                          className={`aspect-square cursor-pointer overflow-hidden border bg-[#F2F2F0] ${
                            imageUrl === asset.url
                              ? 'border-2 border-[#141413]'
                              : 'border-[#E5E5E2]'
                          }`}
                        >
                          <img
                            src={asset.url}
                            alt={asset.altText || asset.title}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4">
                <label
                  htmlFor="prod-plate"
                  className="block text-xs font-medium text-[#575753]"
                >
                  Select Studio Illustration
                </label>
                <select
                  id="prod-plate"
                  value={illustrationId}
                  onChange={(e) =>
                    setIllustrationId(e.target.value as IllustrationId)
                  }
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                >
                  {ILLUSTRATION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Variants Builder */}
            <div className="mt-6 border-t border-[#E5E5E2] pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                  Finishes / Variants
                </span>
                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#141413] hover:text-[#2C4A3E]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Finish
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {variants.map((variant, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={`Variant ${idx + 1} color`}
                      value={variant.swatch}
                      onChange={(e) =>
                        handleUpdateVariant(idx, 'swatch', e.target.value)
                      }
                      className="h-9 w-9 shrink-0 cursor-pointer border border-[#E5E5E2] bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={variant.label}
                      onChange={(e) =>
                        handleUpdateVariant(idx, 'label', e.target.value)
                      }
                      placeholder="Finish name"
                      className="min-h-[36px] flex-1 border border-[#E5E5E2] bg-[#FAFAFA] px-2.5 text-xs text-[#141413]"
                    />
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(idx)}
                        aria-label="Remove variant"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#575753] hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Core Fields & Specifications */}
          <div className="space-y-4 p-6 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="prod-name"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Product Title
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Kyoto Stoneware Carafe"
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-niche"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Niche Category
                </label>
                <select
                  id="prod-niche"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="prod-status"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Visibility Status
                </label>
                <select
                  id="prod-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'published' | 'draft')
                  }
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                >
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="prod-material"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Primary Material
                </label>
                <input
                  id="prod-material"
                  type="text"
                  required
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="e.g. Matte Ceramic"
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-price"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Price
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-stock"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Inventory Units
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={stockCount}
                  onChange={(e) => setStockCount(e.target.value)}
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-rank"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Display Order
                </label>
                <input
                  id="prod-rank"
                  type="number"
                  min="1"
                  value={featuredRank}
                  onChange={(e) => setFeaturedRank(e.target.value)}
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413] tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="prod-tag"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Editorial Kicker (Optional)
                </label>
                <input
                  id="prod-tag"
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. Limited Run"
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="prod-desc"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Product Description
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe craftsmanship, functional utility, and finish..."
                  className="mt-1 w-full border border-[#E5E5E2] bg-white px-3 py-2 text-sm text-[#141413]"
                />
              </div>
            </div>

            <div className="border-t border-[#E5E5E2] pt-4">
              <span className="block text-xs font-semibold tracking-wider text-[#575753] uppercase">
                Technical Specifications
              </span>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={materialsSpec}
                  onChange={(e) => setMaterialsSpec(e.target.value)}
                  placeholder="Materials detail"
                  aria-label="Materials specification"
                  className="min-h-[38px] border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                />
                <input
                  type="text"
                  value={dimensionsSpec}
                  onChange={(e) => setDimensionsSpec(e.target.value)}
                  placeholder="Dimensions & weight"
                  aria-label="Dimensions specification"
                  className="min-h-[38px] border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                />
                <input
                  type="text"
                  value={originSpec}
                  onChange={(e) => setOriginSpec(e.target.value)}
                  placeholder="Workshop origin"
                  aria-label="Provenance specification"
                  className="min-h-[38px] border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                />
                <input
                  type="text"
                  value={warrantySpec}
                  onChange={(e) => setWarrantySpec(e.target.value)}
                  placeholder="Care & warranty"
                  aria-label="Warranty specification"
                  className="min-h-[38px] border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-red-700">{error}</p>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-[#E5E5E2] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] cursor-pointer border border-[#E5E5E2] bg-white px-5 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="min-h-[42px] cursor-pointer bg-[#141413] px-6 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2C4A3E] disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : isNew
                    ? 'Publish Product'
                    : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
