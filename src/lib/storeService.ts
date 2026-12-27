import {User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_POSTS,
  DEFAULT_STORE_DESIGN,
  HERO_IMAGE,
  PRODUCTS,
} from '../data/catalog';
import {
  CategoryItem,
  ContentPost,
  Coupon,
  GeneralSettings,
  MediaAsset,
  OrderRecord,
  OrderStatus,
  PluginConfig,
  PluginSecret,
  Product,
  StoreDesign,
  UserAccount,
} from '../types';
import {getDownloadURL, ref, uploadBytes} from 'firebase/storage';
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function extFromMime(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

async function uploadToFirebaseStorage(file: File): Promise<string> {
  const ext = extFromMime(file.type);
  const rand = Math.random().toString(36).slice(2, 8);
  const storageRef = ref(storage, `uploads/asset_${Date.now()}_${rand}.${ext}`);
  await uploadBytes(storageRef, file, {
    contentType: file.type || 'image/jpeg',
  });
  const url = await getDownloadURL(storageRef);
  if (url.length > 600) {
    throw new Error('Uploaded image URL is too long. Please use a shorter image URL.');
  }
  return url;
}

export async function uploadImageFile(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error(
      'Invalid image format. Please upload a PNG, JPG, or WEBP file.',
    );
  }
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image size must be under 5 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  // Try local/Express /api/upload first; fall back to Firebase Storage on static hosts (e.g. Vercel)
  let serverErrorMessage = '';
  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({dataUrl}),
    });

    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();
    let payload: {url?: string; error?: string} | null = null;
    if (contentType.includes('application/json') && rawText.trim()) {
      try {
        payload = JSON.parse(rawText) as {url?: string; error?: string};
      } catch {
        payload = null;
      }
    }

    if (response.ok && payload?.url) {
      return payload.url;
    }

    if (payload?.error) {
      serverErrorMessage = payload.error;
      // Explicit validation errors from our API should surface immediately
      if (response.status === 400) {
        throw new Error(payload.error);
      }
    }
  } catch (err) {
    if (
      err instanceof Error &&
      serverErrorMessage &&
      err.message === serverErrorMessage
    ) {
      throw err;
    }
    // Otherwise fall through to Firebase Storage fallback
  }

  try {
    return await uploadToFirebaseStorage(file);
  } catch {
    throw new Error(
      serverErrorMessage ||
        'Image upload is unavailable on this host. Enable Firebase Storage in Firebase Console or paste an image URL below.',
    );
  }
}

// ---------------- PRODUCTS ----------------

export async function fetchStorefrontProducts(): Promise<{
  products: Product[];
  isFromCloud: boolean;
}> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      orderBy('featuredRank', 'asc'),
      limit(100),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return {products: PRODUCTS, isFromCloud: false};
    }
    const items: Product[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        name: data.name,
        niche: data.niche,
        nicheLabel: data.nicheLabel,
        material: data.material,
        price: Number(data.price),
        tag: data.tag || undefined,
        stockCount: Number(data.stockCount),
        featuredRank: Number(data.featuredRank),
        status: data.status === 'draft' ? 'draft' : 'published',
        image: data.image || undefined,
        illustrationId: data.illustrationId || undefined,
        description: data.description,
        variants: Array.isArray(data.variants) ? data.variants : [],
        specs: data.specs,
      };
    });
    return {products: items, isFromCloud: true};
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedInitialProductsToCloud(): Promise<void> {
  for (const product of PRODUCTS) {
    const docRef = doc(db, 'products', product.id);
    try {
      const existing = await getDoc(docRef);
      if (existing.exists()) continue;

      const payload: Record<string, unknown> = {
        id: product.id,
        name: product.name,
        niche: product.niche,
        nicheLabel: product.nicheLabel,
        material: product.material,
        price: product.price,
        stockCount: product.stockCount,
        featuredRank: product.featuredRank,
        status: 'published',
        description: product.description,
        variants: product.variants,
        specs: product.specs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (product.tag) payload.tag = product.tag;
      if (product.image) payload.image = product.image;
      if (product.illustrationId)
        payload.illustrationId = product.illustrationId;

      await setDoc(docRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `products/${product.id}`);
    }
  }
}

export async function saveProductToCloud(
  product: Product,
  isNew: boolean,
): Promise<void> {
  const path = `products/${product.id}`;
  const docRef = doc(db, 'products', product.id);
  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        id: product.id,
        name: product.name,
        niche: product.niche,
        nicheLabel: product.nicheLabel,
        material: product.material,
        price: product.price,
        stockCount: product.stockCount,
        featuredRank: product.featuredRank,
        status: product.status ?? 'published',
        description: product.description,
        variants: product.variants,
        specs: product.specs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (product.tag && product.tag.trim()) payload.tag = product.tag.trim();
      if (product.image && product.image.trim())
        payload.image = product.image.trim();
      if (product.illustrationId)
        payload.illustrationId = product.illustrationId;

      await setDoc(docRef, payload);
    } else {
      const existingSnap = await getDoc(docRef);
      if (!existingSnap.exists()) {
        await saveProductToCloud(product, true);
        return;
      }

      const updates: Record<string, unknown> = {
        name: product.name,
        niche: product.niche,
        nicheLabel: product.nicheLabel,
        material: product.material,
        price: product.price,
        tag: product.tag?.trim() || '',
        stockCount: product.stockCount,
        featuredRank: product.featuredRank,
        status: product.status ?? 'published',
        image: product.image?.trim() || '',
        description: product.description,
        variants: product.variants,
        specs: product.specs,
        updatedAt: serverTimestamp(),
      };
      if (product.illustrationId) {
        updates.illustrationId = product.illustrationId;
      }

      await updateDoc(docRef, updates);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteProductFromCloud(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- CATEGORIES ----------------

export async function fetchCategories(): Promise<{
  categories: CategoryItem[];
  isFromCloud: boolean;
}> {
  const path = 'categories';
  try {
    const q = query(
      collection(db, path),
      orderBy('sortOrder', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return {categories: DEFAULT_CATEGORIES, isFromCloud: false};
    }
    return {
      categories: snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id,
          label: data.label,
          summary: data.summary,
          sortOrder: Number(data.sortOrder),
        };
      }),
      isFromCloud: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedDefaultCategoriesToCloud(): Promise<void> {
  for (const cat of DEFAULT_CATEGORIES) {
    const ref = doc(db, 'categories', cat.id);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...cat,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `categories/${cat.id}`);
    }
  }
}

export async function saveCategoryToCloud(
  category: CategoryItem,
  isNew: boolean,
): Promise<void> {
  const path = `categories/${category.id}`;
  const ref = doc(db, 'categories', category.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...category,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await saveCategoryToCloud(category, true);
        return;
      }
      await updateDoc(ref, {
        label: category.label,
        summary: category.summary,
        sortOrder: category.sortOrder,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteCategoryFromCloud(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

// ---------------- MEDIA LIBRARY ----------------

export async function fetchMediaLibrary(): Promise<MediaAsset[]> {
  const path = 'media';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        title: data.title,
        altText: data.altText ?? '',
        url: data.url,
        source: data.source,
        createdAt: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMediaAsset(asset: MediaAsset): Promise<void> {
  const path = `media/${asset.id}`;
  try {
    await setDoc(doc(db, 'media', asset.id), {
      id: asset.id,
      title: asset.title,
      altText: asset.altText,
      url: asset.url,
      source: asset.source,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedStudioMediaToCloud(): Promise<void> {
  const studioAssets: MediaAsset[] = [
    {
      id: 'studio-hero-collection',
      title: 'Studio Hero Still Life',
      altText: 'Curated multi-niche collection on limestone',
      url: HERO_IMAGE,
      source: 'studio',
    },
    ...PRODUCTS.filter((p) => Boolean(p.image)).map((p) => ({
      id: `studio-${p.id}`,
      title: p.name,
      altText: p.name,
      url: p.image as string,
      source: 'studio' as const,
    })),
  ];

  for (const item of studioAssets) {
    const ref = doc(db, 'media', item.id);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await saveMediaAsset(item);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `media/${item.id}`);
    }
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${id}`);
  }
}

// ---------------- PAGES & JOURNAL POSTS ----------------

export async function fetchPosts(isAdmin: boolean): Promise<{
  posts: ContentPost[];
  isFromCloud: boolean;
}> {
  const path = 'posts';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100))
      : query(
          collection(db, path),
          where('status', '==', 'published'),
          limit(50),
        );
    const snap = await getDocs(q);
    if (snap.empty && !isAdmin) {
      return {posts: DEFAULT_POSTS, isFromCloud: false};
    }
    if (snap.empty) {
      return {posts: DEFAULT_POSTS, isFromCloud: false};
    }
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        title: data.title,
        slug: data.slug,
        kind: data.kind,
        status: data.status,
        excerpt: data.excerpt ?? '',
        body: data.body,
        authorEmail: data.authorEmail,
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      } as ContentPost;
    });
    return {
      posts: items.sort(
        (a, b) =>
          new Date(b.updatedAt ?? 0).getTime() -
          new Date(a.updatedAt ?? 0).getTime(),
      ),
      isFromCloud: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedDefaultPostsToCloud(): Promise<void> {
  for (const post of DEFAULT_POSTS) {
    const ref = doc(db, 'posts', post.id);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...post,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posts/${post.id}`);
    }
  }
}

export async function savePostToCloud(
  post: ContentPost,
  isNew: boolean,
): Promise<void> {
  const path = `posts/${post.id}`;
  const ref = doc(db, 'posts', post.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: post.id,
        title: post.title,
        slug: post.slug,
        kind: post.kind,
        status: post.status,
        excerpt: post.excerpt,
        body: post.body,
        authorEmail: post.authorEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await savePostToCloud(post, true);
        return;
      }
      await updateDoc(ref, {
        title: post.title,
        slug: post.slug,
        kind: post.kind,
        status: post.status,
        excerpt: post.excerpt,
        body: post.body,
        authorEmail: post.authorEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deletePostFromCloud(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
}

// ---------------- COUPONS ----------------

export async function fetchCoupons(): Promise<{
  coupons: Coupon[];
  isFromCloud: boolean;
}> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return {coupons: DEFAULT_COUPONS, isFromCloud: false};
    }
    return {
      coupons: snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id,
          code: data.code,
          discountType: data.discountType,
          amount: Number(data.amount),
          minOrder: Number(data.minOrder),
          active: Boolean(data.active),
        };
      }),
      isFromCloud: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function lookupCouponByCode(codeInput: string): Promise<Coupon | null> {
  const code = codeInput.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,40}$/.test(code)) return null;
  const path = `coupons/${code}`;
  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (!snap.exists()) {
      return DEFAULT_COUPONS.find((c) => c.code === code) ?? null;
    }
    const data = snap.data();
    return {
      id: data.id,
      code: data.code,
      discountType: data.discountType,
      amount: Number(data.amount),
      minOrder: Number(data.minOrder),
      active: Boolean(data.active),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCouponToCloud(
  coupon: Coupon,
  isNew: boolean,
): Promise<void> {
  const path = `coupons/${coupon.id}`;
  const ref = doc(db, 'coupons', coupon.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...coupon,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await saveCouponToCloud(coupon, true);
        return;
      }
      await updateDoc(ref, {
        discountType: coupon.discountType,
        amount: coupon.amount,
        minOrder: coupon.minOrder,
        active: coupon.active,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteCouponFromCloud(couponId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${couponId}`);
  }
}

// ---------------- USERS & ROLES ----------------

export async function syncCurrentUserProfile(user: User): Promise<void> {
  if (!user.email || !user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const defaultRole =
        user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
          ? 'administrator'
          : 'customer';
      await setDoc(ref, {
        id: user.uid,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0],
        role: defaultRole,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName:
          user.displayName || snap.data().displayName || user.email.split('@')[0],
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUsersDirectory(): Promise<UserAccount[]> {
  const path = 'users';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        email: data.email,
        displayName: data.displayName,
        role: data.role,
        status: data.status,
        createdAt: tsToIso(data.createdAt),
        lastLoginAt: tsToIso(data.lastLoginAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserAccount(
  account: UserAccount,
  isNew: boolean,
): Promise<void> {
  const path = `users/${account.id}`;
  const ref = doc(db, 'users', account.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: account.id,
        email: account.email,
        displayName: account.displayName,
        role: account.role,
        status: account.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: account.displayName,
        role: account.role,
        status: account.status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteUserAccount(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function syncAdminRegistry(
  uid: string,
  email: string,
  shouldBeAdmin: boolean,
): Promise<void> {
  if (uid.startsWith('invited-')) return;
  const path = `admins/${uid}`;
  try {
    const ref = doc(db, 'admins', uid);
    if (shouldBeAdmin) {
      await setDoc(ref, {
        email: email.trim().toLowerCase(),
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch {
    // Keep non-fatal if already absent or restricted
  }
}

export async function checkIsRegisteredAdmin(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---------------- DESIGN & GENERAL SETTINGS ----------------

export async function fetchStoreDesign(): Promise<StoreDesign> {
  const path = 'storeSettings/design';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'design'));
    if (!snap.exists()) {
      return DEFAULT_STORE_DESIGN;
    }
    const data = snap.data();
    return {
      brandName: data.brandName ?? DEFAULT_STORE_DESIGN.brandName,
      announcementText:
        data.announcementText ?? DEFAULT_STORE_DESIGN.announcementText,
      showAnnouncement:
        typeof data.showAnnouncement === 'boolean'
          ? data.showAnnouncement
          : DEFAULT_STORE_DESIGN.showAnnouncement,
      heroKicker: data.heroKicker ?? DEFAULT_STORE_DESIGN.heroKicker,
      heroHeadline: data.heroHeadline ?? DEFAULT_STORE_DESIGN.heroHeadline,
      heroSubtitle: data.heroSubtitle ?? DEFAULT_STORE_DESIGN.heroSubtitle,
      heroImageUrl: data.heroImageUrl ?? DEFAULT_STORE_DESIGN.heroImageUrl,
      themePreset: data.themePreset ?? DEFAULT_STORE_DESIGN.themePreset,
      accentColor: data.accentColor ?? DEFAULT_STORE_DESIGN.accentColor,
      headingFont: data.headingFont ?? DEFAULT_STORE_DESIGN.headingFont,
      gridColumns: data.gridColumns ?? DEFAULT_STORE_DESIGN.gridColumns,
      cardRadius: data.cardRadius ?? DEFAULT_STORE_DESIGN.cardRadius,
      philosophyHeadline:
        data.philosophyHeadline ?? DEFAULT_STORE_DESIGN.philosophyHeadline,
      philosophyBody:
        data.philosophyBody ?? DEFAULT_STORE_DESIGN.philosophyBody,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreDesign(design: StoreDesign): Promise<void> {
  const path = 'storeSettings/design';
  try {
    await setDoc(doc(db, 'storeSettings', 'design'), {
      ...design,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchGeneralSettings(): Promise<GeneralSettings> {
  const path = 'storeSettings/general';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'general'));
    if (!snap.exists()) {
      return DEFAULT_GENERAL_SETTINGS;
    }
    const data = snap.data();
    return {
      tagline: data.tagline ?? DEFAULT_GENERAL_SETTINGS.tagline,
      supportEmail: data.supportEmail ?? DEFAULT_GENERAL_SETTINGS.supportEmail,
      currencySymbol:
        data.currencySymbol ?? DEFAULT_GENERAL_SETTINGS.currencySymbol,
      freeShippingThreshold:
        typeof data.freeShippingThreshold === 'number'
          ? data.freeShippingThreshold
          : DEFAULT_GENERAL_SETTINGS.freeShippingThreshold,
      standardShippingFee:
        typeof data.standardShippingFee === 'number'
          ? data.standardShippingFee
          : DEFAULT_GENERAL_SETTINGS.standardShippingFee,
      enableCod:
        typeof data.enableCod === 'boolean'
          ? data.enableCod
          : DEFAULT_GENERAL_SETTINGS.enableCod,
      maintenanceMode:
        typeof data.maintenanceMode === 'boolean'
          ? data.maintenanceMode
          : DEFAULT_GENERAL_SETTINGS.maintenanceMode,
      maintenanceMessage:
        data.maintenanceMessage ?? DEFAULT_GENERAL_SETTINGS.maintenanceMessage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveGeneralSettings(
  settings: GeneralSettings,
): Promise<void> {
  const path = 'storeSettings/general';
  try {
    await setDoc(doc(db, 'storeSettings', 'general'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------- ORDERS ----------------

export async function fetchOrdersFromCloud(
  isAdmin: boolean,
  uid: string,
): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      : query(
          collection(db, path),
          where('customerUid', '==', uid),
          limit(50),
        );
    const snap = await getDocs(q);
    const records = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        customerUid: data.customerUid,
        createdAt: tsToIso(data.createdAt),
        status: data.status,
        customerName: data.customerName,
        email: data.email,
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
        paymentMethod: data.paymentMethod,
        subtotal: Number(data.subtotal),
        discount: Number(data.discount),
        shipping: Number(data.shipping),
        total: Number(data.total),
        items: Array.isArray(data.items) ? data.items : [],
      };
    });
    return records.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrderInCloud(
  order: OrderRecord,
  uid: string,
): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    await setDoc(doc(db, 'orders', order.id), {
      id: order.id,
      customerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: 'Confirmed — Preparing Shipment',
      customerName: order.customerName,
      email: order.email,
      address: order.address,
      city: order.city,
      postalCode: order.postalCode,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      discount: order.discount,
      shipping: order.shipping,
      total: order.total,
      items: order.items,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusInCloud(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------- PLUGINS ----------------

export async function fetchPluginsFromCloud(
  isAdmin: boolean,
): Promise<PluginConfig[]> {
  const path = 'plugins';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(100))
      : query(
          collection(db, path),
          where('active', '==', true),
          where('publicVisible', '==', true),
          limit(50),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: data.id,
          name: data.name,
          description: data.description,
          category: data.category,
          version: data.version,
          author: data.author,
          active: Boolean(data.active),
          installed: Boolean(data.installed),
          publicVisible: Boolean(data.publicVisible),
          isCustom: Boolean(data.isCustom),
          settings:
            data.settings && typeof data.settings === 'object'
              ? (data.settings as Record<string, string>)
              : {},
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        } as PluginConfig;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePluginToCloud(
  plugin: PluginConfig,
  isNew: boolean,
): Promise<void> {
  const path = `plugins/${plugin.id}`;
  try {
    const safePayload = {
      id: plugin.id.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 60),
      name: plugin.name.trim().slice(0, 80),
      description: plugin.description.trim().slice(0, 240),
      category: plugin.category,
      version: plugin.version.trim().slice(0, 20) || '1.0.0',
      author: plugin.author.trim().slice(0, 60) || 'Store Admin',
      active: Boolean(plugin.active),
      installed: Boolean(plugin.installed),
      publicVisible: Boolean(plugin.publicVisible),
      isCustom: Boolean(plugin.isCustom),
      settings: plugin.settings ?? {},
    };
    const docRef = doc(db, 'plugins', safePayload.id);
    if (isNew) {
      await setDoc(docRef, {
        ...safePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        name: safePayload.name,
        description: safePayload.description,
        category: safePayload.category,
        version: safePayload.version,
        author: safePayload.author,
        active: safePayload.active,
        installed: safePayload.installed,
        publicVisible: safePayload.publicVisible,
        settings: safePayload.settings,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deletePluginFromCloud(pluginId: string): Promise<void> {
  const path = `plugins/${pluginId}`;
  try {
    await deleteDoc(doc(db, 'plugins', pluginId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- ADMIN-ONLY PLUGIN SECRETS (CAPI TOKENS) ----------------

export async function fetchPluginSecret(
  pluginId: string,
): Promise<PluginSecret> {
  const path = `pluginSecrets/${pluginId}`;
  try {
    const snap = await getDoc(doc(db, 'pluginSecrets', pluginId));
    if (!snap.exists()) {
      return {id: pluginId, capiToken: '', testEventCode: ''};
    }
    const data = snap.data();
    return {
      id: pluginId,
      capiToken: typeof data.capiToken === 'string' ? data.capiToken : '',
      testEventCode:
        typeof data.testEventCode === 'string' ? data.testEventCode : '',
      updatedAt: tsToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePluginSecret(
  pluginId: string,
  capiToken: string,
  testEventCode: string,
): Promise<void> {
  const path = `pluginSecrets/${pluginId}`;
  try {
    const docRef = doc(db, 'pluginSecrets', pluginId);
    const snap = await getDoc(docRef);
    const safeToken = capiToken.trim().slice(0, 600);
    const safeCode = testEventCode.trim().slice(0, 80);
    if (!snap.exists()) {
      await setDoc(docRef, {
        id: pluginId,
        capiToken: safeToken,
        testEventCode: safeCode,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        capiToken: safeToken,
        testEventCode: safeCode,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
