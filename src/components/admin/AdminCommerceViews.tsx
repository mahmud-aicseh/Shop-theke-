import {useState} from 'react';
import {Edit3, Plus, Trash2} from 'lucide-react';
import {DEFAULT_GENERAL_SETTINGS} from '../../data/catalog';
import {
  deleteCategoryFromCloud,
  deleteCouponFromCloud,
  saveCategoryToCloud,
  saveCouponToCloud,
  saveGeneralSettings,
  seedDefaultCategoriesToCloud,
} from '../../lib/storeService';
import {CategoryItem, Coupon, GeneralSettings} from '../../types';

// ---------------- CATEGORIES VIEW ----------------

interface AdminCategoriesViewProps {
  categories: CategoryItem[];
  isFromCloud: boolean;
  onRefreshCategories: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminCategoriesView({
  categories,
  isFromCloud,
  onRefreshCategories,
  onNotify,
}: AdminCategoriesViewProps) {
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [label, setLabel] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [sortOrder, setSortOrder] = useState(String(categories.length + 1));
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditing(null);
    setLabel('');
    setSlug('');
    setSummary('');
    setSortOrder(String(categories.length + 1));
  };

  const handleEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setLabel(cat.label);
    setSlug(cat.id);
    setSummary(cat.summary);
    setSortOrder(String(cat.sortOrder));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !summary.trim()) return;
    setSaving(true);
    try {
      if (!isFromCloud) {
        await seedDefaultCategoriesToCloud();
      }
      const cleanId =
        editing?.id ??
        (slug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') ||
          `niche-${Date.now().toString(36)}`);
      await saveCategoryToCloud(
        {
          id: cleanId,
          label: label.trim(),
          summary: summary.trim(),
          sortOrder: Number(sortOrder) || categories.length + 1,
        },
        !editing,
      );
      await onRefreshCategories();
      onNotify(editing ? 'Category updated.' : 'New category added.');
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    if (!isFromCloud) {
      await seedDefaultCategoriesToCloud();
    }
    await deleteCategoryFromCloud(cat.id);
    await onRefreshCategories();
    onNotify(`Category "${cat.label}" removed.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#141413]">
          Product Categories & Niches
        </h1>
        <p className="mt-1 text-sm text-[#575753]">
          Organize your multi-niche storefront taxonomy and filter navigation.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 border border-[#E5E5E2] bg-white p-6 lg:col-span-4"
        >
          <h2 className="text-sm font-semibold text-[#141413]">
            {editing ? `Edit "${editing.label}"` : 'Add New Category'}
          </h2>
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Category Name
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (!editing) {
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-+|-+$/g, ''),
                  );
                }
              }}
              placeholder="e.g. Stationery & Desk"
              className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Slug
            </label>
            <input
              type="text"
              required
              disabled={Boolean(editing)}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="stationery-desk"
              className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Description
            </label>
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief storefront subtitle for this niche..."
              className="mt-1 w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2 text-xs text-[#141413]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Sort Order
            </label>
            <input
              type="number"
              min="1"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] tabular-nums"
            />
          </div>
          <div className="flex gap-2 pt-2">
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[38px] cursor-pointer border border-[#E5E5E2] px-4 text-xs font-medium"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="min-h-[38px] flex-1 cursor-pointer bg-[#141413] px-4 text-xs font-medium text-white hover:bg-[#2C4A3E]"
            >
              {saving
                ? 'Saving...'
                : editing
                  ? 'Update Category'
                  : 'Add Category'}
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-[#E5E5E2] bg-white lg:col-span-8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EC]">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-4 py-3 text-xs text-[#575753] tabular-nums">
                    {cat.sortOrder}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#141413]">{cat.label}</p>
                    <p className="text-xs text-[#575753]">{cat.summary}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#575753]">{cat.id}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(cat)}
                        aria-label={`Edit ${cat.label}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] hover:border-[#141413]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        aria-label={`Delete ${cat.label}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#575753] hover:border-red-700 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------------- COUPONS VIEW ----------------

interface AdminCouponsViewProps {
  coupons: Coupon[];
  onRefreshCoupons: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminCouponsView({
  coupons,
  onRefreshCoupons,
  onNotify,
}: AdminCouponsViewProps) {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>(
    'percent',
  );
  const [amount, setAmount] = useState('15');
  const [minOrder, setMinOrder] = useState('0');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (clean.length < 2) return;
    setSaving(true);
    try {
      await saveCouponToCloud(
        {
          id: clean,
          code: clean,
          discountType,
          amount: Math.max(1, Number(amount) || 10),
          minOrder: Math.max(0, Number(minOrder) || 0),
          active: true,
        },
        true,
      );
      setCode('');
      await onRefreshCoupons();
      onNotify(`Coupon ${clean} created.`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (coupon: Coupon) => {
    await saveCouponToCloud({...coupon, active: !coupon.active}, false);
    await onRefreshCoupons();
    onNotify(
      `Coupon ${coupon.code} ${!coupon.active ? 'activated' : 'paused'}.`,
    );
  };

  const handleDelete = async (coupon: Coupon) => {
    await deleteCouponFromCloud(coupon.id);
    await onRefreshCoupons();
    onNotify(`Coupon ${coupon.code} deleted.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#141413]">
          Coupons & Promotions
        </h1>
        <p className="mt-1 text-sm text-[#575753]">
          Create percentage or fixed-amount promo codes validated live at
          checkout.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 border border-[#E5E5E2] bg-white p-5 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Code (e.g. STUDIO15)"
          className="min-h-[40px] border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] uppercase sm:col-span-4"
        />
        <select
          value={discountType}
          onChange={(e) =>
            setDiscountType(e.target.value as 'percent' | 'fixed')
          }
          className="min-h-[40px] border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] sm:col-span-3"
        >
          <option value="percent">Percent Off (%)</option>
          <option value="fixed">Fixed Off ($)</option>
        </select>
        <input
          type="number"
          min="1"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount"
          className="min-h-[40px] border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] tabular-nums sm:col-span-2"
        />
        <input
          type="number"
          min="0"
          value={minOrder}
          onChange={(e) => setMinOrder(e.target.value)}
          placeholder="Min $"
          className="min-h-[40px] border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] tabular-nums sm:col-span-1"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 bg-[#141413] px-4 text-xs font-medium text-white hover:bg-[#2C4A3E] sm:col-span-2"
        >
          <Plus className="h-3.5 w-3.5" />
          Create
        </button>
      </form>

      <div className="overflow-x-auto border border-[#E5E5E2] bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Minimum Spend</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0EC]">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-[#FAFAFA]">
                <td className="px-4 py-3 font-semibold text-[#141413]">
                  {c.code}
                </td>
                <td className="px-4 py-3 text-xs text-[#141413] tabular-nums">
                  {c.discountType === 'percent'
                    ? `${c.amount}% off`
                    : `$${c.amount} off`}
                </td>
                <td className="px-4 py-3 text-xs text-[#575753] tabular-nums">
                  {c.minOrder > 0 ? `$${c.minOrder}+` : 'None'}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleToggle(c)}
                    className={`cursor-pointer text-xs font-medium underline underline-offset-4 ${
                      c.active ? 'text-[#2C4A3E]' : 'text-[#575753]'
                    }`}
                  >
                    {c.active ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    aria-label={`Delete ${c.code}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#575753] hover:border-red-700 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- GENERAL SETTINGS VIEW ----------------

interface AdminSettingsViewProps {
  settings: GeneralSettings;
  onSettingsUpdated: (next: GeneralSettings) => void;
  onNotify: (msg: string) => void;
}

export function AdminSettingsView({
  settings,
  onSettingsUpdated,
  onNotify,
}: AdminSettingsViewProps) {
  const [draft, setDraft] = useState<GeneralSettings>(settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveGeneralSettings(draft);
      onSettingsUpdated(draft);
      onNotify('Store settings saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      setDraft(DEFAULT_GENERAL_SETTINGS);
      await saveGeneralSettings(DEFAULT_GENERAL_SETTINGS);
      onSettingsUpdated(DEFAULT_GENERAL_SETTINGS);
      onNotify('Settings restored to defaults.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#141413]">
            General & Store Settings
          </h1>
          <p className="mt-1 text-sm text-[#575753]">
            Configure currency, shipping thresholds, Cash on Delivery, and
            maintenance status.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="min-h-[40px] cursor-pointer border border-[#E5E5E2] bg-white px-4 text-xs font-medium text-[#141413]"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] cursor-pointer bg-[#141413] px-5 text-xs font-medium text-white hover:bg-[#2C4A3E]"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      <div className="space-y-4 border border-[#E5E5E2] bg-white p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Store Tagline
            </label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft({...draft, tagline: e.target.value})}
              className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Support Email
            </label>
            <input
              type="email"
              required
              value={draft.supportEmail}
              onChange={(e) =>
                setDraft({...draft, supportEmail: e.target.value})
              }
              className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Currency
            </label>
            <select
              value={draft.currencySymbol}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  currencySymbol: e.target
                    .value as GeneralSettings['currencySymbol'],
                })
              }
              className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413]"
            >
              <option value="$">USD ($)</option>
              <option value="€">EUR (€)</option>
              <option value="£">GBP (£)</option>
              <option value="৳">BDT (৳)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Free Shipping Threshold
            </label>
            <input
              type="number"
              min="0"
              value={draft.freeShippingThreshold}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  freeShippingThreshold: Number(e.target.value) || 0,
                })
              }
              className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#141413]">
              Standard Shipping Fee
            </label>
            <input
              type="number"
              min="0"
              value={draft.standardShippingFee}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  standardShippingFee: Number(e.target.value) || 0,
                })
              }
              className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413] tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-[#F0F0EC] pt-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#141413]">
            <input
              type="checkbox"
              checked={draft.enableCod}
              onChange={(e) =>
                setDraft({...draft, enableCod: e.target.checked})
              }
              className="h-4 w-4 accent-[#141413]"
            />
            Enable Cash on Delivery (COD) at Checkout
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#141413]">
            <input
              type="checkbox"
              checked={draft.maintenanceMode}
              onChange={(e) =>
                setDraft({...draft, maintenanceMode: e.target.checked})
              }
              className="h-4 w-4 accent-[#141413]"
            />
            Enable Storefront Maintenance Notice
          </label>

          {draft.maintenanceMode && (
            <textarea
              rows={2}
              value={draft.maintenanceMessage}
              onChange={(e) =>
                setDraft({...draft, maintenanceMessage: e.target.value})
              }
              aria-label="Maintenance message"
              className="w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2 text-xs text-[#141413]"
            />
          )}
        </div>
      </div>
    </form>
  );
}
