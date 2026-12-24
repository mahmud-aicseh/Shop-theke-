import {useEffect, useMemo, useState} from 'react';
import {User, sendEmailVerification, signOut} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Edit3,
  FileText,
  FolderTree,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  Package,
  Palette,
  Plug,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {DEFAULT_STORE_DESIGN} from '../data/catalog';
import {ADMIN_EMAIL, auth} from '../lib/firebase';
import {
  checkIsRegisteredAdmin,
  deleteProductFromCloud,
  fetchCoupons,
  fetchOrdersFromCloud,
  savePostToCloud,
  saveProductToCloud,
  saveStoreDesign,
  seedDefaultPostsToCloud,
  seedInitialProductsToCloud,
  updateOrderStatusInCloud,
  uploadImageFile,
} from '../lib/storeService';
import {
  CardRadius,
  CategoryItem,
  ContentPost,
  Coupon,
  GeneralSettings,
  HeadingFont,
  OrderRecord,
  OrderStatus,
  PluginConfig,
  Product,
  StoreDesign,
  ThemePreset,
} from '../types';
import {
  AdminCategoriesView,
  AdminCouponsView,
  AdminSettingsView,
} from './admin/AdminCommerceViews';
import {AdminLoginGate} from './admin/AdminLoginGate';
import {AdminMediaView} from './admin/AdminMediaView';
import {AdminPagesView} from './admin/AdminPagesView';
import {AdminPluginsView} from './admin/AdminPluginsView';
import {AdminUsersView} from './admin/AdminUsersView';
import {ProductEditorModal} from './ProductEditorModal';
import {ProductVisual} from './ProductVisual';

type DashboardTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'saved'
  | 'coupons'
  | 'media'
  | 'pages'
  | 'design'
  | 'plugins'
  | 'users'
  | 'settings';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  products: Product[];
  isProductsFromCloud: boolean;
  categories: CategoryItem[];
  isCategoriesFromCloud: boolean;
  posts: ContentPost[];
  isPostsFromCloud: boolean;
  design: StoreDesign;
  generalSettings: GeneralSettings;
  plugins: PluginConfig[];
  localOrders: OrderRecord[];
  savedIds: string[];
  onToggleSave: (productId: string) => void;
  onRefreshCatalog: () => Promise<void>;
  onRefreshCategories: () => Promise<void>;
  onRefreshPosts: () => Promise<void>;
  onRefreshPlugins: () => Promise<void>;
  onDesignUpdated: (nextDesign: StoreDesign) => void;
  onGeneralSettingsUpdated: (nextSettings: GeneralSettings) => void;
  onExitDashboard: () => void;
}

const ACCENT_SWATCHES = [
  {label: 'Deep Pine', hex: '#2C4A3E'},
  {label: 'Obsidian', hex: '#141413'},
  {label: 'Cobalt Slate', hex: '#1D3557'},
  {label: 'Umber', hex: '#6B3E26'},
  {label: 'Deep Plum', hex: '#4A2545'},
];

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed — Preparing Shipment',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const SIDEBAR_GROUPS: {
  group: string;
  items: {id: DashboardTab; label: string; icon: typeof LayoutGrid}[];
}[] = [
  {
    group: 'Home',
    items: [{id: 'overview', label: 'Dashboard', icon: LayoutGrid}],
  },
  {
    group: 'Store',
    items: [
      {id: 'products', label: 'Products', icon: Package},
      {id: 'categories', label: 'Categories', icon: FolderTree},
      {id: 'orders', label: 'Orders', icon: ShoppingBag},
      {id: 'saved', label: 'Saved', icon: Heart},
      {id: 'coupons', label: 'Coupons', icon: Tag},
    ],
  },
  {
    group: 'Content',
    items: [
      {id: 'media', label: 'Media Library', icon: ImageIcon},
      {id: 'pages', label: 'Pages & Posts', icon: FileText},
    ],
  },
  {
    group: 'Site',
    items: [
      {id: 'design', label: 'Appearance', icon: Palette},
      {id: 'plugins', label: 'Plugins', icon: Plug},
      {id: 'users', label: 'Users & Roles', icon: Users},
      {id: 'settings', label: 'Settings', icon: Settings},
    ],
  },
];

export function AdminDashboard({
  user,
  authReady,
  products,
  isProductsFromCloud,
  categories,
  isCategoriesFromCloud,
  posts,
  isPostsFromCloud,
  design,
  generalSettings,
  plugins,
  localOrders,
  savedIds,
  onToggleSave,
  onRefreshCatalog,
  onRefreshCategories,
  onRefreshPosts,
  onRefreshPlugins,
  onDesignUpdated,
  onGeneralSettingsUpdated,
  onExitDashboard,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [nicheFilter, setNicheFilter] = useState<string>('all');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  // Quick Draft widget state (WordPress-style)
  const [quickTitle, setQuickTitle] = useState('');
  const [quickBody, setQuickBody] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);

  // Design studio draft state
  const [draftDesign, setDraftDesign] = useState<StoreDesign>(design);
  const [savingDesign, setSavingDesign] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);

  // Orders & Coupons state
  const [cloudOrders, setCloudOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  const [isRegisteredAdmin, setIsRegisteredAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const isPrimaryAdmin =
    Boolean(user?.emailVerified) &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || isPrimaryAdmin) {
      setIsRegisteredAdmin(false);
      setCheckingAdmin(false);
      return;
    }
    let active = true;
    setCheckingAdmin(true);
    checkIsRegisteredAdmin(user.uid)
      .then((ok) => {
        if (active) setIsRegisteredAdmin(ok);
      })
      .finally(() => {
        if (active) setCheckingAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isPrimaryAdmin]);

  const isAdmin = isPrimaryAdmin || isRegisteredAdmin;

  useEffect(() => {
    setDraftDesign(design);
  }, [design]);

  const loadCoupons = async () => {
    try {
      const res = await fetchCoupons();
      setCoupons(res.coupons);
    } catch {
      // Handled gracefully
    }
  };

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    let active = true;
    setLoadingOrders(true);
    fetchOrdersFromCloud(true, user.uid)
      .then((list) => {
        if (active) setCloudOrders(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingOrders(false);
      });
    loadCoupons();
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  const combinedOrders = useMemo(() => {
    const map = new Map<string, OrderRecord>();
    for (const o of cloudOrders) map.set(o.id, o);
    for (const o of localOrders) {
      if (!map.has(o.id)) map.set(o.id, o);
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [cloudOrders, localOrders]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (nicheFilter !== 'all' && p.niche !== nicheFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.nicheLabel.toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, nicheFilter]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return combinedOrders;
    return combinedOrders.filter((o) => o.status === orderStatusFilter);
  }, [combinedOrders, orderStatusFilter]);

  const totalInventory = useMemo(
    () => products.reduce((sum, p) => sum + p.stockCount, 0),
    [products],
  );
  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stockCount <= 6),
    [products],
  );
  const savedProducts = useMemo(
    () => products.filter((p) => savedIds.includes(p.id)),
    [products, savedIds],
  );
  const totalRevenue = useMemo(
    () => combinedOrders.reduce((sum, o) => sum + o.total, 0),
    [combinedOrders],
  );

  const showFlash = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(''), 3200);
  };

  const handleSendVerification = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      showFlash('Verification email sent. Check your inbox.');
    } catch (err) {
      showFlash(
        err instanceof Error ? err.message : 'Could not send verification email.',
      );
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    try {
      await user.reload();
      await user.getIdToken(true);
      window.location.reload();
    } catch {
      showFlash('Could not refresh verification status.');
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedInitialProductsToCloud();
      await onRefreshCatalog();
      showFlash('Starter catalog synced to cloud database.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveProduct = async (product: Product, isNew: boolean) => {
    if (!isProductsFromCloud) {
      await seedInitialProductsToCloud();
    }
    await saveProductToCloud(product, isNew);
    await onRefreshCatalog();
    showFlash(
      isNew ? `${product.name} published.` : `${product.name} updated.`,
    );
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!isProductsFromCloud) {
      await seedInitialProductsToCloud();
    }
    await deleteProductFromCloud(product.id);
    setSelectedProductIds((prev) => prev.filter((id) => id !== product.id));
    await onRefreshCatalog();
    showFlash(`${product.name} removed.`);
  };

  const handleBulkDelete = async () => {
    if (selectedProductIds.length === 0) return;
    if (!isProductsFromCloud) {
      await seedInitialProductsToCloud();
    }
    for (const id of selectedProductIds) {
      await deleteProductFromCloud(id);
    }
    const count = selectedProductIds.length;
    setSelectedProductIds([]);
    await onRefreshCatalog();
    showFlash(`Removed ${count} selected products.`);
  };

  const handleQuickDraftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !quickBody.trim() || !user?.email) return;
    setSavingDraft(true);
    try {
      if (!isPostsFromCloud) {
        await seedDefaultPostsToCloud();
      }
      const slug =
        quickTitle
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 80) || `draft-${Date.now()}`;
      await savePostToCloud(
        {
          id: `${slug.slice(0, 40)}-${Date.now().toString(36)}`,
          title: quickTitle.trim(),
          slug,
          kind: 'post',
          status: 'draft',
          excerpt: quickBody.trim().slice(0, 140),
          body: quickBody.trim(),
          authorEmail: user.email,
        },
        true,
      );
      setQuickTitle('');
      setQuickBody('');
      await onRefreshPosts();
      showFlash('Quick draft saved to Pages & Posts.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleHeroFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const url = await uploadImageFile(file);
      setDraftDesign((prev) => ({...prev, heroImageUrl: url}));
      showFlash('Hero image uploaded. Publish design to apply live.');
    } catch (err) {
      showFlash(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingHero(false);
    }
  };

  const buildSanitizedDesign = (): StoreDesign => ({
    brandName:
      draftDesign.brandName.trim().slice(0, 40) ||
      DEFAULT_STORE_DESIGN.brandName,
    announcementText: draftDesign.announcementText.trim().slice(0, 180),
    showAnnouncement: Boolean(draftDesign.showAnnouncement),
    heroKicker:
      draftDesign.heroKicker.trim().slice(0, 100) ||
      DEFAULT_STORE_DESIGN.heroKicker,
    heroHeadline:
      draftDesign.heroHeadline.trim().slice(0, 140) ||
      DEFAULT_STORE_DESIGN.heroHeadline,
    heroSubtitle:
      draftDesign.heroSubtitle.trim().slice(0, 400) ||
      DEFAULT_STORE_DESIGN.heroSubtitle,
    heroImageUrl:
      draftDesign.heroImageUrl.trim().slice(0, 600) ||
      DEFAULT_STORE_DESIGN.heroImageUrl,
    themePreset: draftDesign.themePreset,
    accentColor: /^#[0-9a-fA-F]{6}$/.test(draftDesign.accentColor)
      ? draftDesign.accentColor
      : DEFAULT_STORE_DESIGN.accentColor,
    headingFont: draftDesign.headingFont,
    gridColumns: Number(draftDesign.gridColumns) as 2 | 3 | 4,
    cardRadius: draftDesign.cardRadius,
    philosophyHeadline:
      draftDesign.philosophyHeadline.trim().slice(0, 140) ||
      DEFAULT_STORE_DESIGN.philosophyHeadline,
    philosophyBody:
      draftDesign.philosophyBody.trim().slice(0, 500) ||
      DEFAULT_STORE_DESIGN.philosophyBody,
  });

  const persistDesign = async (): Promise<boolean> => {
    const cleanDesign = buildSanitizedDesign();
    setSavingDesign(true);
    try {
      await saveStoreDesign(cleanDesign);
      setDraftDesign(cleanDesign);
      onDesignUpdated(cleanDesign);
      showFlash('All appearance & store name changes saved.');
      return true;
    } catch (err) {
      showFlash(
        err instanceof Error
          ? err.message
          : 'Could not save appearance changes. Check your admin sign-in.',
      );
      return false;
    } finally {
      setSavingDesign(false);
    }
  };

  const handlePublishDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistDesign();
  };

  const handleResetDesign = async () => {
    setSavingDesign(true);
    try {
      setDraftDesign(DEFAULT_STORE_DESIGN);
      await saveStoreDesign(DEFAULT_STORE_DESIGN);
      onDesignUpdated(DEFAULT_STORE_DESIGN);
      showFlash('Appearance reset to studio defaults.');
    } finally {
      setSavingDesign(false);
    }
  };

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    await updateOrderStatusInCloud(orderId, status);
    setCloudOrders((prev) =>
      prev.map((o) => (o.id === orderId ? {...o, status} : o)),
    );
    showFlash(`Order #${orderId} updated to ${status}.`);
  };

  const allTabItems = SIDEBAR_GROUPS.flatMap((g) => g.items);
  const currentTabLabel =
    allTabItems.find((t) => t.id === activeTab)?.label ?? 'Dashboard';

  if (!authReady || checkingAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F0F0EC] px-6 text-sm text-[#575753]">
        Connecting to admin session...
      </div>
    );
  }

  if (!user) {
    return (
      <AdminLoginGate
        brandName={design.brandName}
        onExitDashboard={onExitDashboard}
      />
    );
  }

  if (!isAdmin) {
    const needsVerification = !user.emailVerified;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F0F0EC] px-4 py-12 text-[#141413]">
        <div className="w-full max-w-md border border-[#E5E5E2] bg-white p-8">
          <h1 className="font-display text-2xl font-semibold text-[#141413]">
            {needsVerification
              ? 'Verify Your Admin Email'
              : 'Administrator Access Required'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#575753]">
            {needsVerification ? (
              <>
                You are signed in as{' '}
                <span className="font-medium text-[#141413]">{user.email}</span>
                . Please verify your email address before entering the admin
                panel.
              </>
            ) : (
              <>
                You are signed in as{' '}
                <span className="font-medium text-[#141413]">{user.email}</span>
                . Only the authorized administrator account can access this
                panel.
              </>
            )}
          </p>
          {statusNotice && (
            <p className="mt-4 border-l-2 border-[#2C4A3E] bg-[#F4F8F6] px-3 py-2 text-xs text-[#2C4A3E]">
              {statusNotice}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {needsVerification && (
              <>
                <button
                  type="button"
                  onClick={handleSendVerification}
                  className="min-h-[42px] cursor-pointer bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                >
                  Send Verification Email
                </button>
                <button
                  type="button"
                  onClick={handleRefreshVerification}
                  className="min-h-[42px] cursor-pointer border border-[#141413] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#141413] hover:text-white"
                >
                  I’ve Verified — Continue
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="min-h-[42px] cursor-pointer border border-[#E5E5E2] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]"
            >
              Switch Account
            </button>
            <button
              type="button"
              onClick={onExitDashboard}
              className="min-h-[42px] cursor-pointer bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F5F5F3] text-[#141413]">
      {/* WordPress-style Left Admin Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#E5E5E2] bg-white lg:flex">
        <div className="overflow-y-auto">
          <div className="border-b border-[#E5E5E2] px-6 py-5">
            <span className="font-display text-2xl font-semibold tracking-[0.14em] text-[#141413]">
              {design.brandName}
            </span>
          </div>

          <nav className="space-y-5 p-4" aria-label="Admin sections">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.group}>
                <p className="px-3 text-[11px] font-semibold tracking-wider text-[#787872] uppercase">
                  {group.group}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`flex min-h-[38px] w-full cursor-pointer items-center gap-3 px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[#141413] text-white'
                            : 'text-[#575753] hover:bg-[#F2F2F0] hover:text-[#141413]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-[#E5E5E2] p-4">
          <button
            type="button"
            onClick={onExitDashboard}
            className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 border border-[#141413] bg-white px-4 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#141413] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Visit Storefront
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Admin Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E5E5E2] bg-white px-6 py-3.5">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium text-[#575753]">Admin</span>
            <span className="text-[#C8C8C3]" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-[#141413]">
              {currentTabLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user && (
              <>
                <span className="hidden max-w-[200px] truncate text-xs text-[#575753] sm:inline">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="min-h-[38px] cursor-pointer border border-[#E5E5E2] bg-white px-3.5 py-1.5 text-xs font-medium text-[#141413] whitespace-nowrap hover:border-[#141413]"
                >
                  Sign Out
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onExitDashboard}
              className="min-h-[38px] cursor-pointer bg-[#141413] px-4 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-[#2C4A3E]"
            >
              Visit Storefront
            </button>
          </div>
        </header>

        {/* Mobile Admin Nav Strip */}
        <div className="flex overflow-x-auto border-b border-[#E5E5E2] bg-white px-4 lg:hidden">
          {allTabItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[42px] cursor-pointer border-b-2 px-3.5 text-xs font-medium whitespace-nowrap ${
                activeTab === item.id
                  ? 'border-[#141413] text-[#141413]'
                  : 'border-transparent text-[#575753]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-6 lg:p-8">
          {statusNotice && (
            <div className="mb-6 flex items-center gap-2 border border-[#2C4A3E]/30 bg-white px-4 py-3 text-xs font-medium text-[#2C4A3E]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          )}

          {true && (
            <>
              {/* 1. WORDPRESS-STYLE DASHBOARD HOME */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#141413]">
                        At a Glance
                      </h1>
                      <p className="mt-1 text-sm text-[#575753]">
                        Full control over products, content, users, appearance,
                        and fulfillment.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null);
                          setEditorOpen(true);
                        }}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Upload Product
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('design')}
                        className="min-h-[40px] cursor-pointer border border-[#141413] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#141413] hover:text-white"
                      >
                        Customize Appearance
                      </button>
                    </div>
                  </div>

                  {/* At-a-Glance KPI Strip */}
                  <div className="grid grid-cols-2 border border-[#E5E5E2] bg-white lg:grid-cols-4">
                    <div className="border-r border-b border-[#E5E5E2] p-5 lg:border-b-0">
                      <span className="text-xs text-[#575753]">
                        Catalog Products
                      </span>
                      <p className="mt-2 text-2xl font-semibold text-[#141413] tabular-nums">
                        {products.length}
                      </p>
                    </div>
                    <div className="border-b border-[#E5E5E2] p-5 lg:border-r lg:border-b-0">
                      <span className="text-xs text-[#575753]">
                        Inventory Units
                      </span>
                      <p className="mt-2 text-2xl font-semibold text-[#141413] tabular-nums">
                        {totalInventory}
                      </p>
                    </div>
                    <div className="border-r border-[#E5E5E2] p-5">
                      <span className="text-xs text-[#575753]">
                        Pages & Posts
                      </span>
                      <p className="mt-2 text-2xl font-semibold text-[#141413] tabular-nums">
                        {posts.length}
                      </p>
                    </div>
                    <div className="p-5">
                      <span className="text-xs text-[#575753]">
                        Recorded Revenue
                      </span>
                      <p className="mt-2 text-2xl font-semibold text-[#141413] tabular-nums">
                        {generalSettings.currencySymbol}
                        {totalRevenue}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* WordPress-style Quick Draft Widget */}
                    <form
                      onSubmit={handleQuickDraftSubmit}
                      className="space-y-4 border border-[#E5E5E2] bg-white p-6 lg:col-span-6"
                    >
                      <div className="flex items-center justify-between border-b border-[#F0F0EC] pb-3">
                        <h2 className="text-sm font-semibold text-[#141413]">
                          Quick Draft
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('pages')}
                          className="cursor-pointer text-xs text-[#575753] underline underline-offset-4 hover:text-[#141413]"
                        >
                          All Posts
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        placeholder="Title (e.g. Winter Ceramic Release Notes)"
                        className="min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                      />
                      <textarea
                        rows={4}
                        required
                        value={quickBody}
                        onChange={(e) => setQuickBody(e.target.value)}
                        placeholder="Jot down an announcement, workshop note, or journal draft..."
                        className="w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2 text-xs text-[#141413]"
                      />
                      <button
                        type="submit"
                        disabled={savingDraft}
                        className="min-h-[38px] cursor-pointer bg-[#141413] px-4 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                      >
                        {savingDraft ? 'Saving...' : 'Save Draft'}
                      </button>
                    </form>

                    {/* Low Stock & Quick Admin Shortcuts */}
                    <div className="space-y-6 lg:col-span-6">
                      <div className="border border-[#E5E5E2] bg-white p-6">
                        <div className="flex items-center justify-between border-b border-[#F0F0EC] pb-3">
                          <h2 className="text-sm font-semibold text-[#141413]">
                            Low Stock Attention
                          </h2>
                          <button
                            type="button"
                            onClick={() => setActiveTab('products')}
                            className="cursor-pointer text-xs text-[#575753] underline underline-offset-4 hover:text-[#141413]"
                          >
                            Manage Catalog
                          </button>
                        </div>
                        {lowStockProducts.length === 0 ? (
                          <p className="mt-4 text-xs text-[#575753]">
                            All catalog items are sufficiently stocked.
                          </p>
                        ) : (
                          <ul className="mt-3 divide-y divide-[#F0F0EC]">
                            {lowStockProducts.slice(0, 4).map((p) => (
                              <li
                                key={p.id}
                                className="flex items-center justify-between py-2.5 text-xs"
                              >
                                <span className="font-medium text-[#141413]">
                                  {p.name}
                                </span>
                                <span className="text-[#575753] tabular-nums">
                                  {p.stockCount} left
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveTab('orders')}
                          className="cursor-pointer border border-[#E5E5E2] bg-white p-4 text-left transition-colors hover:border-[#141413]"
                        >
                          <p className="text-xs font-semibold text-[#141413]">
                            Orders ({combinedOrders.length})
                          </p>
                          <p className="mt-1 text-xs text-[#575753]">
                            Track orders & update status
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('saved')}
                          className="cursor-pointer border border-[#E5E5E2] bg-white p-4 text-left transition-colors hover:border-[#141413]"
                        >
                          <p className="text-xs font-semibold text-[#141413]">
                            Saved ({savedProducts.length})
                          </p>
                          <p className="mt-1 text-xs text-[#575753]">
                            Review saved wishlist items
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('users')}
                          className="cursor-pointer border border-[#E5E5E2] bg-white p-4 text-left transition-colors hover:border-[#141413]"
                        >
                          <p className="text-xs font-semibold text-[#141413]">
                            Users & Roles
                          </p>
                          <p className="mt-1 text-xs text-[#575753]">
                            Invite staff & manage access
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('media')}
                          className="cursor-pointer border border-[#E5E5E2] bg-white p-4 text-left transition-colors hover:border-[#141413]"
                        >
                          <p className="text-xs font-semibold text-[#141413]">
                            Media Library
                          </p>
                          <p className="mt-1 text-xs text-[#575753]">
                            Upload & organize studio photos
                          </p>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. PRODUCTS MANAGER WITH BULK ACTIONS */}
              {activeTab === 'products' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#141413]">
                        Products
                      </h1>
                      <p className="mt-1 text-sm text-[#575753]">
                        Upload new products, manage drafts, or edit pricing and
                        variants.
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {!isProductsFromCloud && (
                        <button
                          type="button"
                          onClick={handleSeedCatalog}
                          disabled={seeding}
                          className="min-h-[40px] cursor-pointer border border-[#E5E5E2] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]"
                        >
                          {seeding ? 'Syncing...' : 'Sync Starter Items'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null);
                          setEditorOpen(true);
                        }}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-[#141413] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                      >
                        <Plus className="h-4 w-4" />
                        Add New Product
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E5E2] bg-white p-4">
                    <div className="flex items-center gap-3">
                      <div className="relative min-w-[200px]">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#575753]" />
                        <input
                          type="search"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="Search products..."
                          aria-label="Filter dashboard products"
                          className="min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] pr-3 pl-9 text-xs text-[#141413]"
                        />
                      </div>

                      {selectedProductIds.length > 0 && (
                        <button
                          type="button"
                          onClick={handleBulkDelete}
                          className="min-h-[38px] cursor-pointer border border-red-700 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-700 hover:text-white"
                        >
                          Delete Selected ({selectedProductIds.length})
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setNicheFilter('all')}
                        className={`min-h-[36px] cursor-pointer px-3 py-1.5 text-xs font-medium ${
                          nicheFilter === 'all'
                            ? 'bg-[#141413] text-white'
                            : 'border border-[#E5E5E2] bg-white text-[#575753]'
                        }`}
                      >
                        All
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setNicheFilter(cat.id)}
                          className={`min-h-[36px] cursor-pointer px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                            nicheFilter === cat.id
                              ? 'bg-[#141413] text-white'
                              : 'border border-[#E5E5E2] bg-white text-[#575753]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-[#E5E5E2] bg-white">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
                          <th className="w-10 px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label="Select all products"
                              checked={
                                filteredProducts.length > 0 &&
                                selectedProductIds.length ===
                                  filteredProducts.length
                              }
                              onChange={(e) =>
                                setSelectedProductIds(
                                  e.target.checked
                                    ? filteredProducts.map((p) => p.id)
                                    : [],
                                )
                              }
                              className="h-4 w-4 accent-[#141413]"
                            />
                          </th>
                          <th className="px-4 py-3">Object</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Stock</th>
                          <th className="px-4 py-3 text-right">Price</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0EC]">
                        {filteredProducts.map((product) => {
                          const checked = selectedProductIds.includes(
                            product.id,
                          );
                          return (
                            <tr key={product.id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${product.name}`}
                                  checked={checked}
                                  onChange={(e) =>
                                    setSelectedProductIds((prev) =>
                                      e.target.checked
                                        ? [...prev, product.id]
                                        : prev.filter((id) => id !== product.id),
                                    )
                                  }
                                  className="h-4 w-4 accent-[#141413]"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 shrink-0 border border-[#E5E5E2]">
                                    <ProductVisual
                                      name={product.name}
                                      image={product.image}
                                      illustrationId={product.illustrationId}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-[#141413]">
                                      {product.name}
                                    </p>
                                    <p className="text-xs text-[#575753]">
                                      {product.material} ·{' '}
                                      {product.variants.length} finishes
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#575753] whitespace-nowrap">
                                {product.nicheLabel}
                              </td>
                              <td className="px-4 py-3 text-xs font-medium">
                                <span
                                  className={
                                    product.status === 'draft'
                                      ? 'text-[#575753]'
                                      : 'text-[#2C4A3E]'
                                  }
                                >
                                  {product.status === 'draft'
                                    ? 'Draft'
                                    : 'Published'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right text-xs font-medium text-[#141413] tabular-nums">
                                {product.stockCount}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-[#141413] tabular-nums">
                                {generalSettings.currencySymbol}
                                {product.price}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingProduct(product);
                                      setEditorOpen(true);
                                    }}
                                    aria-label={`Edit ${product.name}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] hover:border-[#141413]"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(product)}
                                    aria-label={`Delete ${product.name}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#575753] hover:border-red-700 hover:text-red-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. CATEGORIES */}
              {activeTab === 'categories' && (
                <AdminCategoriesView
                  categories={categories}
                  isFromCloud={isCategoriesFromCloud}
                  onRefreshCategories={onRefreshCategories}
                  onNotify={showFlash}
                />
              )}

              {/* 4. ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#141413]">
                        Orders
                      </h1>
                      <p className="mt-1 text-sm text-[#575753]">
                        Review incoming customer orders and update shipment
                        status.
                      </p>
                    </div>
                    <select
                      aria-label="Filter orders by status"
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="min-h-[38px] border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                    >
                      <option value="all">All Statuses</option>
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="overflow-x-auto border border-[#E5E5E2] bg-white">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
                          <th className="px-4 py-3">Order</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Items</th>
                          <th className="px-4 py-3">Payment</th>
                          <th className="px-4 py-3 text-right">Total</th>
                          <th className="px-4 py-3">Fulfillment Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0EC]">
                        {loadingOrders ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-10 text-center text-xs text-[#575753]"
                            >
                              Loading orders...
                            </td>
                          </tr>
                        ) : filteredOrders.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-12 text-center text-sm text-[#575753]"
                            >
                              No orders match this status.
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.map((order) => {
                            const isCloudOrder = cloudOrders.some(
                              (c) => c.id === order.id,
                            );
                            return (
                              <tr key={order.id} className="hover:bg-[#FAFAFA]">
                                <td className="px-4 py-3 font-medium text-[#141413] tabular-nums whitespace-nowrap">
                                  #{order.id}
                                </td>
                                <td className="px-4 py-3 text-xs">
                                  <p className="font-medium text-[#141413]">
                                    {order.customerName}
                                  </p>
                                  <p className="text-[#575753]">
                                    {order.city} · {order.email}
                                  </p>
                                </td>
                                <td className="px-4 py-3 text-xs text-[#575753] tabular-nums">
                                  {order.items.reduce(
                                    (s, i) => s + i.quantity,
                                    0,
                                  )}{' '}
                                  items
                                </td>
                                <td className="px-4 py-3 text-xs text-[#575753] uppercase">
                                  {order.paymentMethod}
                                </td>
                                <td className="px-4 py-3 text-right font-medium text-[#141413] tabular-nums">
                                  {generalSettings.currencySymbol}
                                  {order.total}
                                </td>
                                <td className="px-4 py-3">
                                  {isCloudOrder ? (
                                    <select
                                      aria-label={`Status for order ${order.id}`}
                                      value={order.status}
                                      onChange={(e) =>
                                        handleStatusChange(
                                          order.id,
                                          e.target.value as OrderStatus,
                                        )
                                      }
                                      className="min-h-[34px] cursor-pointer border border-[#E5E5E2] bg-white px-2.5 text-xs text-[#141413]"
                                    >
                                      {ORDER_STATUSES.map((st) => (
                                        <option key={st} value={st}>
                                          {st}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <span className="text-xs text-[#575753]">
                                      {order.status} (Local)
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 4b. SAVED / WISHLIST */}
              {activeTab === 'saved' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#141413]">
                        Saved
                      </h1>
                      <p className="mt-1 text-sm text-[#575753]">
                        Wishlist products saved on this browser across all
                        storefront categories.
                      </p>
                    </div>
                    <span className="border border-[#E5E5E2] bg-white px-3.5 py-2 text-xs font-medium text-[#141413] tabular-nums">
                      {savedProducts.length}{' '}
                      {savedProducts.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-[#E5E5E2] bg-white">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
                          <th className="px-4 py-3">Object</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3 text-right">Stock</th>
                          <th className="px-4 py-3 text-right">Price</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0EC]">
                        {savedProducts.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-4 py-12 text-center text-sm text-[#575753]"
                            >
                              No saved items yet. Select the heart icon on any
                              storefront product to add it here.
                            </td>
                          </tr>
                        ) : (
                          savedProducts.map((product) => (
                            <tr key={product.id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 shrink-0 border border-[#E5E5E2]">
                                    <ProductVisual
                                      name={product.name}
                                      image={product.image}
                                      illustrationId={product.illustrationId}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-[#141413]">
                                      {product.name}
                                    </p>
                                    <p className="text-xs text-[#575753]">
                                      {product.material}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#575753] whitespace-nowrap">
                                {product.nicheLabel}
                              </td>
                              <td className="px-4 py-3 text-right text-xs font-medium text-[#141413] tabular-nums">
                                {product.stockCount}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-[#141413] tabular-nums">
                                {generalSettings.currencySymbol}
                                {product.price}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingProduct(product);
                                      setEditorOpen(true);
                                    }}
                                    aria-label={`Edit ${product.name}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] hover:border-[#141413]"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onToggleSave(product.id);
                                      showFlash(
                                        `${product.name} removed from Saved.`,
                                      );
                                    }}
                                    aria-label={`Remove ${product.name} from saved`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#575753] hover:border-red-700 hover:text-red-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 5. COUPONS */}
              {activeTab === 'coupons' && (
                <AdminCouponsView
                  coupons={coupons}
                  onRefreshCoupons={loadCoupons}
                  onNotify={showFlash}
                />
              )}

              {/* 6. MEDIA LIBRARY */}
              {activeTab === 'media' && <AdminMediaView onNotify={showFlash} />}

              {/* 7. PAGES & JOURNAL POSTS */}
              {activeTab === 'pages' && (
                <AdminPagesView
                  posts={posts}
                  isFromCloud={isPostsFromCloud}
                  authorEmail={user.email ?? ADMIN_EMAIL}
                  onRefreshPosts={onRefreshPosts}
                  onNotify={showFlash}
                />
              )}

              {/* 8. APPEARANCE / DESIGN STUDIO */}
              {activeTab === 'design' && (
                <form onSubmit={handlePublishDesign} className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#141413]">
                        Appearance & Customizer
                      </h1>
                      <p className="mt-1 text-sm text-[#575753]">
                        Customize surface palette, typography, grid density,
                        hero media, and storefront copy.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleResetDesign}
                        disabled={savingDesign}
                        className="min-h-[40px] cursor-pointer border border-[#E5E5E2] bg-white px-4 py-2 text-xs font-medium text-[#141413]"
                      >
                        Reset Default
                      </button>
                      <button
                        type="submit"
                        disabled={savingDesign}
                        className="min-h-[40px] cursor-pointer bg-[#141413] px-6 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E] disabled:opacity-60"
                      >
                        {savingDesign ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-7">
                      <div className="border border-[#E5E5E2] bg-white p-6">
                        <h2 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                          Theme, Typography & Layout
                        </h2>

                        <div className="mt-4 space-y-5">
                          <div>
                            <span className="block text-xs font-medium text-[#141413]">
                              Surface Palette
                            </span>
                            <div className="mt-2 grid grid-cols-3 gap-2.5">
                              {[
                                {
                                  id: 'chalk' as ThemePreset,
                                  label: 'Gallery Chalk',
                                  bg: '#FAFAFA',
                                },
                                {
                                  id: 'linen' as ThemePreset,
                                  label: 'Warm Alabaster',
                                  bg: '#F4F1EA',
                                },
                                {
                                  id: 'slate' as ThemePreset,
                                  label: 'Architectural Dark',
                                  bg: '#161718',
                                },
                              ].map((preset) => (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() =>
                                    setDraftDesign((d) => ({
                                      ...d,
                                      themePreset: preset.id,
                                    }))
                                  }
                                  className={`flex min-h-[42px] cursor-pointer items-center gap-2.5 border px-3 py-2 text-xs font-medium ${
                                    draftDesign.themePreset === preset.id
                                      ? 'border-[#141413] bg-[#FAFAFA] text-[#141413]'
                                      : 'border-[#E5E5E2] bg-white text-[#575753]'
                                  }`}
                                >
                                  <span
                                    className="h-4 w-4 shrink-0 border border-black/15"
                                    style={{backgroundColor: preset.bg}}
                                  />
                                  <span className="truncate">
                                    {preset.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="block text-xs font-medium text-[#141413]">
                              Primary Accent Color
                            </span>
                            <div className="mt-2 flex flex-wrap items-center gap-2.5">
                              {ACCENT_SWATCHES.map((swatch) => (
                                <button
                                  key={swatch.hex}
                                  type="button"
                                  onClick={() =>
                                    setDraftDesign((d) => ({
                                      ...d,
                                      accentColor: swatch.hex,
                                    }))
                                  }
                                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 border px-3 py-1.5 text-xs font-medium ${
                                    draftDesign.accentColor.toLowerCase() ===
                                    swatch.hex.toLowerCase()
                                      ? 'border-[#141413] bg-[#FAFAFA] text-[#141413]'
                                      : 'border-[#E5E5E2] bg-white text-[#575753]'
                                  }`}
                                >
                                  <span
                                    className="h-3.5 w-3.5 border border-black/15"
                                    style={{backgroundColor: swatch.hex}}
                                  />
                                  {swatch.label}
                                </button>
                              ))}
                              <input
                                type="color"
                                aria-label="Custom accent color"
                                value={draftDesign.accentColor}
                                onChange={(e) =>
                                  setDraftDesign((d) => ({
                                    ...d,
                                    accentColor: e.target.value,
                                  }))
                                }
                                className="h-9 w-10 cursor-pointer border border-[#E5E5E2] bg-white p-0.5"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                              <label className="block text-xs font-medium text-[#141413]">
                                Heading Font
                              </label>
                              <select
                                value={draftDesign.headingFont}
                                onChange={(e) =>
                                  setDraftDesign((d) => ({
                                    ...d,
                                    headingFont: e.target.value as HeadingFont,
                                  }))
                                }
                                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                              >
                                <option value="editorial">
                                  Editorial Serif
                                </option>
                                <option value="architectural">
                                  Architectural Sans
                                </option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-[#141413]">
                                Desktop Grid
                              </label>
                              <select
                                value={draftDesign.gridColumns}
                                onChange={(e) =>
                                  setDraftDesign((d) => ({
                                    ...d,
                                    gridColumns: Number(e.target.value) as
                                      | 2
                                      | 3
                                      | 4,
                                  }))
                                }
                                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                              >
                                <option value={2}>2 Columns</option>
                                <option value={3}>3 Columns</option>
                                <option value={4}>4 Columns</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-[#141413]">
                                Card Corners
                              </label>
                              <select
                                value={draftDesign.cardRadius}
                                onChange={(e) =>
                                  setDraftDesign((d) => ({
                                    ...d,
                                    cardRadius: e.target.value as CardRadius,
                                  }))
                                }
                                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                              >
                                <option value="sharp">Sharp (0px)</option>
                                <option value="subtle">Subtle (6px)</option>
                                <option value="soft">Soft (12px)</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="border border-[#E5E5E2] bg-white p-6">
                        <h2 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                          Brand & Hero Copy
                        </h2>
                        <div className="mt-4 space-y-4">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-medium text-[#141413]">
                                Store / Site Name
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={40}
                                placeholder="e.g. Shop Theke"
                                value={draftDesign.brandName}
                                onChange={(e) =>
                                  setDraftDesign((d) => ({
                                    ...d,
                                    brandName: e.target.value,
                                  }))
                                }
                                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-[#141413]">
                                Hero Kicker
                              </label>
                              <input
                                type="text"
                                required
                                value={draftDesign.heroKicker}
                                onChange={(e) =>
                                  setDraftDesign((d) => ({
                                    ...d,
                                    heroKicker: e.target.value,
                                  }))
                                }
                                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#141413]">
                              Hero Headline
                            </label>
                            <input
                              type="text"
                              required
                              value={draftDesign.heroHeadline}
                              onChange={(e) =>
                                setDraftDesign((d) => ({
                                  ...d,
                                  heroHeadline: e.target.value,
                                }))
                              }
                              className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#141413]">
                              Hero Subtitle
                            </label>
                            <textarea
                              rows={2}
                              required
                              value={draftDesign.heroSubtitle}
                              onChange={(e) =>
                                setDraftDesign((d) => ({
                                  ...d,
                                  heroSubtitle: e.target.value,
                                }))
                              }
                              className="mt-1 w-full border border-[#E5E5E2] bg-white px-3 py-2 text-sm text-[#141413]"
                            />
                          </div>

                          <div className="border-t border-[#F0F0EC] pt-4">
                            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#141413]">
                              <input
                                type="checkbox"
                                checked={draftDesign.showAnnouncement}
                                onChange={(e) =>
                                  setDraftDesign((d) => ({
                                    ...d,
                                    showAnnouncement: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 accent-[#141413]"
                              />
                              Show Top Announcement Bar
                            </label>
                            <input
                              type="text"
                              value={draftDesign.announcementText}
                              onChange={(e) =>
                                setDraftDesign((d) => ({
                                  ...d,
                                  announcementText: e.target.value,
                                }))
                              }
                              aria-label="Announcement bar text"
                              className="mt-2 min-h-[38px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#F0F0EC] pt-4">
                            <button
                              type="submit"
                              disabled={savingDesign}
                              className="min-h-[40px] cursor-pointer bg-[#141413] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E] disabled:opacity-60"
                            >
                              {savingDesign
                                ? 'Saving...'
                                : 'Save All Changes'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6 lg:col-span-5">
                      <div className="border border-[#E5E5E2] bg-white p-6">
                        <h2 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                          Hero Editorial Image
                        </h2>
                        <div className="mt-3 aspect-[16/9] overflow-hidden border border-[#E5E5E2] bg-[#F2F2F0]">
                          <img
                            src={draftDesign.heroImageUrl}
                            alt="Hero preview"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <label className="mt-3 flex min-h-[42px] cursor-pointer items-center justify-center gap-2 border border-dashed border-[#C8C8C3] bg-[#FAFAFA] px-4 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]">
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingHero
                            ? 'Uploading hero...'
                            : 'Upload New Hero Photo'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleHeroFileUpload}
                            disabled={uploadingHero}
                            className="sr-only"
                          />
                        </label>
                        <input
                          type="text"
                          value={draftDesign.heroImageUrl}
                          onChange={(e) =>
                            setDraftDesign((d) => ({
                              ...d,
                              heroImageUrl: e.target.value,
                            }))
                          }
                          aria-label="Hero image URL"
                          className="mt-2 min-h-[38px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                        />
                      </div>

                      <div className="border border-[#E5E5E2] bg-white p-6">
                        <h2 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                          Live Theme Preview
                        </h2>
                        <div
                          className="mt-3 border border-[#E5E5E2] p-5 transition-colors"
                          style={{
                            backgroundColor:
                              draftDesign.themePreset === 'slate'
                                ? '#141516'
                                : draftDesign.themePreset === 'linen'
                                  ? '#F4F1EA'
                                  : '#FAFAFA',
                            color:
                              draftDesign.themePreset === 'slate'
                                ? '#F5F5F3'
                                : '#141413',
                          }}
                        >
                          <div className="flex items-center justify-between border-b border-current/15 pb-3">
                            <span
                              className={`text-sm font-semibold tracking-[0.14em] ${
                                draftDesign.headingFont === 'editorial'
                                  ? 'font-display'
                                  : 'font-sans'
                              }`}
                            >
                              {draftDesign.brandName}
                            </span>
                            <span
                              className="px-2.5 py-1 text-[10px] font-medium text-white"
                              style={{backgroundColor: draftDesign.accentColor}}
                            >
                              Bag (0)
                            </span>
                          </div>
                          <p
                            className={`mt-4 text-xl font-semibold leading-tight ${
                              draftDesign.headingFont === 'editorial'
                                ? 'font-display'
                                : 'font-sans'
                            }`}
                          >
                            {draftDesign.heroHeadline}
                          </p>
                          <p className="mt-1.5 text-xs opacity-75">
                            {draftDesign.gridColumns}-column grid ·{' '}
                            {draftDesign.cardRadius} corners
                          </p>
                          <button
                            type="button"
                            disabled={savingDesign}
                            onClick={async () => {
                              const saved = await persistDesign();
                              if (saved) {
                                onExitDashboard();
                              }
                            }}
                            className="mt-4 inline-block cursor-pointer px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60"
                            style={{backgroundColor: draftDesign.accentColor}}
                          >
                            {savingDesign
                              ? 'Saving...'
                              : 'Save & Preview Storefront'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* 9. PLUGINS & INTEGRATIONS */}
              {activeTab === 'plugins' && (
                <AdminPluginsView
                  cloudPlugins={plugins}
                  onRefreshPlugins={onRefreshPlugins}
                  onNotify={showFlash}
                />
              )}

              {/* 10. USERS & ROLES */}
              {activeTab === 'users' && (
                <AdminUsersView
                  currentAdminUid={user.uid}
                  onNotify={showFlash}
                />
              )}

              {/* 11. GENERAL SETTINGS */}
              {activeTab === 'settings' && (
                <AdminSettingsView
                  settings={generalSettings}
                  onSettingsUpdated={onGeneralSettingsUpdated}
                  onNotify={showFlash}
                />
              )}
            </>
          )}
        </main>
      </div>

      <ProductEditorModal
        isOpen={editorOpen}
        initialProduct={editingProduct}
        categories={categories}
        nextRank={products.length + 1}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveProduct}
      />
    </div>
  );
}
