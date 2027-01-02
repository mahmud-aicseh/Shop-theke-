import {useCallback, useEffect, useMemo, useState} from 'react';
import {onAuthStateChanged, User} from 'firebase/auth';
import {ArrowRight, Search, X} from 'lucide-react';
import {AdminDashboard} from './components/AdminDashboard';
import {CartDrawer} from './components/CartDrawer';
import {Header} from './components/Header';
import {OrdersModal} from './components/OrdersModal';
import {
  FloatingPlugins,
  NewsletterBarPlugin,
  SocialLinksPlugin,
  TrustBadgesPlugin,
  useHeadPlugins,
} from './components/PluginWidgets';
import {ProductCard} from './components/ProductCard';
import {ProductModal} from './components/ProductModal';
import {
  CONSUMER_POLICY_POSTS,
  DEFAULT_CATEGORIES,
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_POSTS,
  DEFAULT_STORE_DESIGN,
  PRODUCTS,
} from './data/catalog';
import {ADMIN_EMAIL, auth} from './lib/firebase';
import {
  checkIsRegisteredAdmin,
  fetchCategories,
  fetchGeneralSettings,
  fetchPluginsFromCloud,
  fetchPosts,
  fetchStoreDesign,
  fetchStorefrontProducts,
  syncCurrentUserProfile,
} from './lib/storeService';
import {
  CartItem,
  CategoryItem,
  ContentPost,
  GeneralSettings,
  OrderRecord,
  PluginConfig,
  Product,
  StoreDesign,
} from './types';

type SortOption = 'featured' | 'price-asc' | 'price-desc';

const CART_STORAGE_KEY = 'kura_cart_v1';
const SAVED_STORAGE_KEY = 'kura_saved_v1';
const ORDERS_STORAGE_KEY = 'kura_orders_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const ADMIN_SLUG = '/wp-admin';

function isAdminPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  return (
    clean === '/wp-admin' ||
    clean.startsWith('/wp-admin/') ||
    clean === '/admin' ||
    clean.startsWith('/admin/')
  );
}

export default function App() {
  const [viewMode, setViewMode] = useState<'storefront' | 'dashboard'>(() =>
    isAdminPath(window.location.pathname) ? 'dashboard' : 'storefront',
  );
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [isProductsFromCloud, setIsProductsFromCloud] = useState(false);
  const [categories, setCategories] =
    useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [isCategoriesFromCloud, setIsCategoriesFromCloud] = useState(false);
  const [posts, setPosts] = useState<ContentPost[]>(DEFAULT_POSTS);
  const [isPostsFromCloud, setIsPostsFromCloud] = useState(false);
  const [plugins, setPlugins] = useState<PluginConfig[]>([]);

  const [design, setDesign] = useState<StoreDesign>(DEFAULT_STORE_DESIGN);
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings>(
    DEFAULT_GENERAL_SETTINGS,
  );

  const [promoDismissed, setPromoDismissed] = useState(false);
  const [activeNiche, setActiveNiche] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [savedOnly, setSavedOnly] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(CART_STORAGE_KEY, []),
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage<string[]>(SAVED_STORAGE_KEY, []),
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>(ORDERS_STORAGE_KEY, []),
  );

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [readingPost, setReadingPost] = useState<ContentPost | null>(null);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const [isRegisteredAdmin, setIsRegisteredAdmin] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);

  const navigateTo = useCallback((target: 'storefront' | 'dashboard') => {
    const nextPath = target === 'dashboard' ? ADMIN_SLUG : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setViewMode(target);
    window.scrollTo({top: 0});
  }, []);

  useEffect(() => {
    if (
      isAdminPath(window.location.pathname) &&
      window.location.pathname !== ADMIN_SLUG
    ) {
      window.history.replaceState({}, '', ADMIN_SLUG);
    }
    const handlePopState = () => {
      setViewMode(
        isAdminPath(window.location.pathname) ? 'dashboard' : 'storefront',
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (viewMode === 'dashboard') {
      document.title = user
        ? `Admin Dashboard — ${design.brandName}`
        : `Log In — ${design.brandName}`;
    } else {
      document.title = generalSettings.tagline
        ? `${design.brandName} — ${generalSettings.tagline}`
        : design.brandName;
    }
  }, [viewMode, user, design.brandName, generalSettings.tagline]);

  const isPrimaryAdmin =
    Boolean(user?.emailVerified) &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified || isPrimaryAdmin) {
      setIsRegisteredAdmin(false);
      setAdminCheckDone(true);
      return;
    }
    let active = true;
    setAdminCheckDone(false);
    checkIsRegisteredAdmin(user.uid)
      .then((ok) => {
        if (active) setIsRegisteredAdmin(ok);
      })
      .finally(() => {
        if (active) setAdminCheckDone(true);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isPrimaryAdmin]);

  const isAdmin = isPrimaryAdmin || isRegisteredAdmin;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        syncCurrentUserProfile(currentUser).catch(() => {});
      }
    });
    return unsub;
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const result = await fetchStorefrontProducts();
      setProducts(result.products);
      setIsProductsFromCloud(result.isFromCloud);
    } catch {
      // Keep fallback
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const res = await fetchCategories();
      setCategories(res.categories);
      setIsCategoriesFromCloud(res.isFromCloud);
    } catch {
      // Keep fallback
    }
  }, []);

  const refreshPosts = useCallback(async () => {
    try {
      const res = await fetchPosts(isAdmin);
      setPosts(res.posts);
      setIsPostsFromCloud(res.isFromCloud);
    } catch {
      // Keep fallback
    }
  }, [isAdmin]);

  const refreshPlugins = useCallback(async () => {
    try {
      const list = await fetchPluginsFromCloud(isAdmin);
      setPlugins(list);
    } catch {
      // Keep existing plugin state
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshCatalog();
    refreshCategories();
    fetchStoreDesign()
      .then((cloudDesign) => setDesign(cloudDesign))
      .catch(() => {});
    fetchGeneralSettings()
      .then((settings) => setGeneralSettings(settings))
      .catch(() => {});
  }, [refreshCatalog, refreshCategories]);

  useEffect(() => {
    if (authReady && adminCheckDone) {
      refreshPosts();
      refreshPlugins();
    }
  }, [authReady, adminCheckDone, refreshPosts, refreshPlugins]);

  useEffect(() => {
    setHeroImageFailed(false);
  }, [design.heroImageUrl]);

  useHeadPlugins(
    plugins,
    generalSettings.tagline
      ? `${design.brandName} — ${generalSettings.tagline}`
      : design.brandName,
    generalSettings.tagline || design.heroSubtitle,
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore
    }
  }, [orders]);

  const bagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status !== 'draft'),
    [products],
  );

  const publishedPosts = useMemo(
    () => posts.filter((p) => p.status === 'published'),
    [posts],
  );

  const consumerPolicyLinks = useMemo(() => {
    const byId = new Map<string, ContentPost>();
    for (const p of publishedPosts) {
      byId.set(p.id, p);
    }
    return CONSUMER_POLICY_POSTS.map((def) => byId.get(def.id) ?? def);
  }, [publishedPosts]);

  const informationLinks = useMemo(() => {
    const policyIds = new Set(CONSUMER_POLICY_POSTS.map((p) => p.id));
    const byId = new Map<string, ContentPost>();
    for (const p of publishedPosts) {
      if (!policyIds.has(p.id)) {
        byId.set(p.id, p);
      }
    }
    const merged: ContentPost[] = [];
    for (const def of DEFAULT_POSTS) {
      merged.push(byId.get(def.id) ?? def);
      byId.delete(def.id);
    }
    for (const extra of byId.values()) {
      merged.push(extra);
    }
    return merged;
  }, [publishedPosts]);

  const nicheTabs = useMemo(
    () => [
      {
        id: 'all',
        label: 'All Niches',
        summary: 'Complete cross-disciplinary catalog of everyday utility.',
      },
      ...categories.map((c) => ({
        id: c.id,
        label: c.label,
        summary: c.summary,
      })),
    ],
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = publishedProducts.filter((product) => {
      if (activeNiche !== 'all' && product.niche !== activeNiche) return false;
      if (savedOnly && !savedIds.includes(product.id)) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.nicheLabel.toLowerCase().includes(q) ||
        product.material.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return a.featuredRank - b.featuredRank;
    });
  }, [publishedProducts, activeNiche, savedOnly, savedIds, searchQuery, sortBy]);

  const activeNicheSummary =
    nicheTabs.find((n) => n.id === activeNiche)?.summary ?? '';

  const handleAddToBag = (
    productId: string,
    variantId: string,
    quantity = 1,
  ) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.productId === productId && item.variantId === variantId,
      );
      if (existingIndex >= 0) {
        return prev.map((item, idx) =>
          idx === existingIndex
            ? {...item, quantity: item.quantity + quantity}
            : item,
        );
      }
      return [...prev, {productId, variantId, quantity}];
    });
  };

  const handleUpdateQty = (
    productId: string,
    variantId: string,
    delta: number,
  ) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variantId === variantId
            ? {...item, quantity: item.quantity + delta}
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(item.productId === productId && item.variantId === variantId),
      ),
    );
  };

  const handleToggleSave = (productId: string) => {
    setSavedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
  };

  const handleOrderPlaced = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
  };

  const handleToggleSavedView = () => {
    setSavedOnly((prev) => !prev);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({behavior: 'smooth'});
  };

  const handleSelectNicheFromFooter = (niche: string) => {
    setActiveNiche(niche);
    setSavedOnly(false);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({behavior: 'smooth'});
  };

  const resetFilters = () => {
    setActiveNiche('all');
    setSearchQuery('');
    setSavedOnly(false);
    setSortBy('featured');
  };

  if (viewMode === 'dashboard') {
    return (
      <AdminDashboard
        user={user}
        authReady={authReady}
        products={products}
        isProductsFromCloud={isProductsFromCloud}
        categories={categories}
        isCategoriesFromCloud={isCategoriesFromCloud}
        posts={posts}
        isPostsFromCloud={isPostsFromCloud}
        design={design}
        generalSettings={generalSettings}
        plugins={plugins}
        localOrders={orders}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onRefreshCatalog={refreshCatalog}
        onRefreshCategories={refreshCategories}
        onRefreshPosts={refreshPosts}
        onRefreshPlugins={refreshPlugins}
        onDesignUpdated={(nextDesign) => setDesign(nextDesign)}
        onGeneralSettingsUpdated={(nextSettings) =>
          setGeneralSettings(nextSettings)
        }
        onExitDashboard={() => navigateTo('storefront')}
      />
    );
  }

  const isDarkTheme = design.themePreset === 'slate';
  const pageBg =
    design.themePreset === 'slate'
      ? 'bg-[#141516] text-[#F5F5F3]'
      : design.themePreset === 'linen'
        ? 'bg-[#F4F1EA] text-[#1C1B18]'
        : 'bg-[#FAFAFA] text-[#141413]';
  const sectionBorder = isDarkTheme ? 'border-[#2B2D30]' : 'border-[#E5E5E2]';
  const surfacePanel = isDarkTheme
    ? 'border-[#2B2D30] bg-[#1C1E20]'
    : 'border-[#E5E5E2] bg-white';
  const mutedText = isDarkTheme ? 'text-[#A6A8AD]' : 'text-[#575753]';
  const headingClass =
    design.headingFont === 'editorial' ? 'font-display' : 'font-sans';
  const gridClass =
    design.gridColumns === 2
      ? 'lg:grid-cols-2'
      : design.gridColumns === 4
        ? 'lg:grid-cols-4'
        : 'lg:grid-cols-3';

  return (
    <div id="top" className={`min-h-screen transition-colors ${pageBg}`}>
      {design.showAnnouncement &&
        !promoDismissed &&
        design.announcementText && (
          <div
            style={{backgroundColor: design.accentColor}}
            className="border-b border-black/10 px-4 py-2 text-center text-xs text-white"
          >
            <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4">
              <span className="hidden sm:inline" aria-hidden="true" />
              <p className="mx-auto truncate">{design.announcementText}</p>
              <button
                type="button"
                onClick={() => setPromoDismissed(true)}
                aria-label="Dismiss announcement"
                className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center text-white/80 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

      <Header
        brandName={design.brandName}
        accentColor={design.accentColor}
        isDarkTheme={isDarkTheme}
        headingFont={design.headingFont}
        bagCount={bagCount}
        onOpenBag={() => setIsBagOpen(true)}
        onOpenDashboard={() => navigateTo('dashboard')}
        onSelectCatalog={() => setSavedOnly(false)}
      />

      {generalSettings.maintenanceMode ? (
        <main className="mx-auto max-w-2xl px-6 py-24 text-center">
          <h1 className={`text-4xl font-semibold ${headingClass}`}>
            {design.brandName} — Studio Maintenance
          </h1>
          <p className={`mt-4 text-base leading-relaxed ${mutedText}`}>
            {generalSettings.maintenanceMessage}
          </p>
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            style={{backgroundColor: design.accentColor}}
            className="mt-8 min-h-[42px] cursor-pointer px-6 py-2.5 text-xs font-medium text-white"
          >
            Admin Panel Sign In
          </button>
        </main>
      ) : (
        <main>
          {/* Section 1: Storefront Hero */}
          <section className={`border-b ${sectionBorder}`}>
            <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-stretch lg:grid-cols-12">
              <div className="flex flex-col justify-center px-6 py-12 lg:col-span-5 lg:px-10 lg:py-20">
                <p
                  className={`text-xs font-medium tracking-wider uppercase ${mutedText}`}
                >
                  {design.heroKicker}
                </p>

                <h1
                  className={`mt-4 text-[clamp(2.5rem,4.2vw,3.75rem)] leading-[1.06] font-semibold tracking-tight ${headingClass}`}
                  style={{textWrap: 'balance'}}
                >
                  {design.heroHeadline}
                </h1>

                <p
                  className={`mt-5 max-w-md text-[15px] leading-relaxed ${mutedText}`}
                >
                  {design.heroSubtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <a
                    href="#catalog"
                    style={{backgroundColor: design.accentColor}}
                    className="inline-flex min-h-[44px] items-center gap-2 px-6 py-3 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-90"
                  >
                    Explore Collection
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>

                  {categories[0] && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectNicheFromFooter(categories[0].id)
                      }
                      className="min-h-[44px] cursor-pointer text-sm font-medium underline decoration-current/35 underline-offset-4 whitespace-nowrap shrink-0 hover:decoration-current"
                    >
                      Shop {categories[0].label}
                    </button>
                  )}
                </div>
              </div>

              <div
                className={`relative min-h-[280px] border-t bg-[#F2F2F0] lg:col-span-7 lg:min-h-[500px] lg:border-t-0 lg:border-l ${sectionBorder}`}
              >
                {!heroImageFailed ? (
                  <img
                    src={design.heroImageUrl}
                    alt="Curated multi-niche collection"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[340px] w-full items-center justify-center bg-[#F2F2F0] p-12 text-center">
                    <span className="font-display text-3xl text-[#575753]">
                      {design.brandName} Collection
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>

          <TrustBadgesPlugin
            plugin={plugins.find((p) => p.id === 'trust-badges')}
            isDarkTheme={isDarkTheme}
          />

          {/* Section 2: Multi-Niche Catalog Explorer */}
          <section
            id="catalog"
            className="mx-auto max-w-[1280px] px-6 py-14 lg:px-10 lg:py-20"
          >
            <div className={`flex flex-col gap-6 border-b pb-6 ${sectionBorder}`}>
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <h2
                    className={`text-3xl font-semibold tracking-tight sm:text-4xl ${headingClass}`}
                  >
                    Curated Catalog
                  </h2>
                  <p className={`mt-1.5 text-sm ${mutedText}`}>
                    {savedOnly
                      ? 'Showing your saved wishlist items across all niches.'
                      : activeNicheSummary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                    <Search
                      className={`pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 ${mutedText}`}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search objects or materials"
                      aria-label="Search products"
                      className={`min-h-[40px] w-full border pr-3 pl-9 text-sm focus:outline-none sm:w-60 ${
                        isDarkTheme
                          ? 'border-[#2B2D30] bg-[#1C1E20] text-[#F5F5F3] placeholder:text-[#7D8087] focus:border-white'
                          : 'border-[#E5E5E2] bg-white text-[#141413] placeholder:text-[#787872] focus:border-[#141413]'
                      }`}
                    />
                  </div>

                  <label className="sr-only" htmlFor="catalog-sort">
                    Sort products
                  </label>
                  <select
                    id="catalog-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className={`min-h-[40px] cursor-pointer border px-3 text-sm focus:outline-none ${
                      isDarkTheme
                        ? 'border-[#2B2D30] bg-[#1C1E20] text-[#F5F5F3]'
                        : 'border-[#E5E5E2] bg-white text-[#141413]'
                    }`}
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="tablist"
                  aria-label="Product niches"
                >
                  {nicheTabs.map((niche) => {
                    const isActive = activeNiche === niche.id && !savedOnly;
                    return (
                      <button
                        key={niche.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          setActiveNiche(niche.id);
                          setSavedOnly(false);
                        }}
                        style={
                          isActive
                            ? {backgroundColor: design.accentColor}
                            : undefined
                        }
                        className={`min-h-[40px] cursor-pointer px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          isActive
                            ? 'text-white'
                            : isDarkTheme
                              ? 'border border-[#2B2D30] bg-[#1C1E20] text-[#A6A8AD] hover:border-white hover:text-white'
                              : 'border border-[#E5E5E2] bg-white text-[#575753] hover:border-[#141413] hover:text-[#141413]'
                        }`}
                      >
                        {niche.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  className={`flex items-center gap-4 text-xs tabular-nums ${mutedText}`}
                >
                  <button
                    type="button"
                    onClick={() => setSavedOnly((prev) => !prev)}
                    className={`cursor-pointer font-medium transition-colors md:hidden ${
                      savedOnly ? 'underline underline-offset-4' : ''
                    }`}
                  >
                    {savedIds.length > 0
                      ? `Saved (${savedIds.length})`
                      : 'Saved'}
                  </button>
                  <span>
                    {filteredProducts.length}{' '}
                    {filteredProducts.length === 1 ? 'object' : 'objects'}
                  </span>
                  {(activeNiche !== 'all' || searchQuery || savedOnly) && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="cursor-pointer font-medium underline underline-offset-4"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div
                className={`my-12 border px-6 py-16 text-center ${surfacePanel}`}
              >
                <p className={`text-2xl font-medium ${headingClass}`}>
                  {savedOnly
                    ? 'No saved objects yet'
                    : 'No matching objects found'}
                </p>
                <p className={`mt-2 text-sm ${mutedText}`}>
                  {savedOnly
                    ? 'Select the heart icon on any product card to build your shortlist.'
                    : 'Try clearing your search or switching to another niche.'}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  style={{backgroundColor: design.accentColor}}
                  className="mt-6 min-h-[42px] cursor-pointer px-6 py-2.5 text-xs font-medium text-white"
                >
                  View All Niches
                </button>
              </div>
            ) : (
              <div
                className={`mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:gap-8 ${gridClass}`}
              >
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isSaved={savedIds.includes(product.id)}
                    isDarkTheme={isDarkTheme}
                    accentColor={design.accentColor}
                    cardRadius={design.cardRadius}
                    currencySymbol={generalSettings.currencySymbol}
                    onToggleSave={handleToggleSave}
                    onOpenDetail={setSelectedProduct}
                    onQuickAdd={(id, variantId) =>
                      handleAddToBag(id, variantId, 1)
                    }
                  />
                ))}
              </div>
            )}
          </section>

          {/* Section 3: Craftsmanship & Editorial Journal */}
          <section
            id="philosophy"
            className={`border-t ${sectionBorder} ${
              isDarkTheme ? 'bg-[#18191B]' : 'bg-white'
            }`}
          >
            <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
              <div className="max-w-xl">
                <h2
                  className={`text-3xl font-semibold tracking-tight ${headingClass}`}
                  style={{textWrap: 'balance'}}
                >
                  {design.philosophyHeadline}
                </h2>
                <p className={`mt-3 text-sm leading-relaxed ${mutedText}`}>
                  {design.philosophyBody}
                </p>
              </div>

              <div
                className={`mt-10 grid grid-cols-1 gap-8 border-t pt-8 md:grid-cols-3 ${sectionBorder}`}
              >
                <div>
                  <h3 className="text-sm font-semibold">
                    01. Material Honesty
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
                    Unlacquered C360 brass, high-fired stoneware, grade 5
                    titanium, and GOTS organic cotton chosen to age with
                    character rather than peel.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">
                    02. Small-Batch Provenance
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
                    Every item lists its exact workshop origin and dimensional
                    specifications—from Mino ceramics to Grasse fragrance
                    compounding.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">
                    03. Calm Checkout & Delivery
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
                    Complimentary express delivery above{' '}
                    {generalSettings.currencySymbol}
                    {generalSettings.freeShippingThreshold}
                    {generalSettings.enableCod
                      ? ' with optional Cash on Delivery.'
                      : '.'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      <NewsletterBarPlugin
        plugin={plugins.find((p) => p.id === 'newsletter-bar')}
        accentColor={design.accentColor}
        isDarkTheme={isDarkTheme}
      />

      {/* Section 4: Minimalist Footer */}
      <footer className={`border-t ${sectionBorder}`}>
        <div className="mx-auto max-w-[1280px] px-6 py-12 lg:px-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <span
                className={`text-xl font-semibold tracking-[0.14em] ${headingClass}`}
              >
                {design.brandName}
              </span>
              <p className={`mt-3 max-w-sm text-xs leading-relaxed ${mutedText}`}>
                {generalSettings.tagline}
              </p>
              <SocialLinksPlugin
                plugin={plugins.find((p) => p.id === 'social-links')}
              />
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase">
                Niches
              </h3>
              <ul className={`mt-3 space-y-2 text-xs ${mutedText}`}>
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectNicheFromFooter(cat.id)}
                      className="cursor-pointer transition-colors hover:text-current"
                    >
                      {cat.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase">
                Information
              </h3>
              <ul className={`mt-3 space-y-2 text-xs ${mutedText}`}>
                {informationLinks.map((post) => (
                  <li key={post.id}>
                    <button
                      type="button"
                      onClick={() => setReadingPost(post)}
                      className="cursor-pointer text-left transition-colors hover:text-current"
                    >
                      {post.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase">
                Consumer Policy
              </h3>
              <ul className={`mt-3 space-y-2 text-xs ${mutedText}`}>
                {consumerPolicyLinks.map((post) => (
                  <li key={post.id}>
                    <button
                      type="button"
                      onClick={() => setReadingPost(post)}
                      className="cursor-pointer text-left transition-colors hover:text-current"
                    >
                      {post.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase">
                Client & Studio
              </h3>
              <ul className={`mt-3 space-y-2 text-xs ${mutedText}`}>
                <li>
                  <button
                    type="button"
                    onClick={() => setIsBagOpen(true)}
                    className="cursor-pointer transition-colors hover:text-current"
                  >
                    Shopping Bag ({bagCount})
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleToggleSavedView}
                    className="cursor-pointer transition-colors hover:text-current"
                  >
                    Saved Wishlist ({savedIds.length})
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setIsOrdersOpen(true)}
                    className="cursor-pointer transition-colors hover:text-current"
                  >
                    Order Archive ({orders.length})
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div
            className={`mt-10 flex flex-col justify-between gap-3 border-t pt-6 text-xs sm:flex-row ${sectionBorder} ${mutedText}`}
          >
            <p>
              © {new Date().getFullYear()} {design.brandName} Goods Studio.
            </p>
            <p>{generalSettings.supportEmail}</p>
          </div>
        </div>
      </footer>

      {/* Published Page / Post Reader Modal */}
      {readingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setReadingPost(null)}
        >
          <div
            className="relative max-h-[86vh] w-full max-w-2xl overflow-y-auto border border-[#E5E5E2] bg-[#FAFAFA] p-6 text-[#141413] sm:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReadingPost(null)}
              aria-label="Close reader"
              className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] hover:bg-[#141413] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-xs text-[#575753] capitalize">
              {readingPost.kind}
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#141413]">
              {readingPost.title}
            </h2>
            <div className="mt-6 space-y-4 border-t border-[#E5E5E2] pt-6 text-sm leading-relaxed whitespace-pre-line text-[#575753]">
              {readingPost.body}
            </div>
          </div>
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        isSaved={
          selectedProduct ? savedIds.includes(selectedProduct.id) : false
        }
        currencySymbol={generalSettings.currencySymbol}
        onClose={() => setSelectedProduct(null)}
        onToggleSave={handleToggleSave}
        onAddToBag={handleAddToBag}
      />

      <CartDrawer
        isOpen={isBagOpen}
        products={publishedProducts}
        user={user}
        items={cart}
        settings={generalSettings}
        mobilePayPlugin={plugins.find((p) => p.id === 'mobile-banking-pay')}
        onClose={() => setIsBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderPlaced={handleOrderPlaced}
      />

      <OrdersModal
        isOpen={isOrdersOpen}
        orders={orders}
        currencySymbol={generalSettings.currencySymbol}
        onClose={() => setIsOrdersOpen(false)}
      />

      <FloatingPlugins plugins={plugins} accentColor={design.accentColor} />
    </div>
  );
}
