export type NicheId = string;

export type IllustrationId =
  | 'desk-lamp'
  | 'studio-keyboard'
  | 'parfum-flacon'
  | 'cotton-overshirt'
  | 'brass-pen';

export interface ProductVariant {
  id: string;
  label: string;
  swatch: string;
}

export interface ProductSpecs {
  materials: string;
  dimensions: string;
  origin: string;
  warranty: string;
}

export interface Product {
  id: string;
  name: string;
  niche: string;
  nicheLabel: string;
  material: string;
  price: number;
  tag?: string;
  stockCount: number;
  featuredRank: number;
  status?: 'published' | 'draft';
  image?: string;
  illustrationId?: IllustrationId;
  description: string;
  variants: ProductVariant[];
  specs: ProductSpecs;
}

export interface CategoryItem {
  id: string;
  label: string;
  summary: string;
  sortOrder: number;
}

export interface MediaAsset {
  id: string;
  title: string;
  altText: string;
  url: string;
  source: 'upload' | 'url' | 'studio';
  createdAt?: string;
}

export interface ContentPost {
  id: string;
  title: string;
  slug: string;
  kind: 'page' | 'post';
  status: 'published' | 'draft';
  excerpt: string;
  body: string;
  authorEmail: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  amount: number;
  minOrder: number;
  active: boolean;
}

export type UserRole = 'administrator' | 'shop_manager' | 'editor' | 'customer';
export type UserStatus = 'active' | 'invited' | 'suspended';

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export type PaymentMethod = 'card' | 'cod';

export type OrderStatus =
  | 'Confirmed — Preparing Shipment'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  customerUid?: string;
  createdAt: string;
  status: OrderStatus;
  customerName: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  items: OrderItemSnapshot[];
}

export type ThemePreset = 'chalk' | 'linen' | 'slate';
export type HeadingFont = 'editorial' | 'architectural';
export type CardRadius = 'sharp' | 'subtle' | 'soft';

export interface StoreDesign {
  brandName: string;
  announcementText: string;
  showAnnouncement: boolean;
  heroKicker: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImageUrl: string;
  themePreset: ThemePreset;
  accentColor: string;
  headingFont: HeadingFont;
  gridColumns: 2 | 3 | 4;
  cardRadius: CardRadius;
  philosophyHeadline: string;
  philosophyBody: string;
}

export interface GeneralSettings {
  tagline: string;
  supportEmail: string;
  currencySymbol: '$' | '€' | '£' | '৳';
  freeShippingThreshold: number;
  standardShippingFee: number;
  enableCod: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

export type PluginCategory =
  | 'Analytics'
  | 'Marketing'
  | 'Support'
  | 'SEO'
  | 'Payments'
  | 'Automation'
  | 'Custom';

export interface PluginFieldDef {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'url' | 'tel';
  helpText?: string;
}

export interface PluginConfig {
  id: string;
  name: string;
  description: string;
  category: PluginCategory;
  version: string;
  author: string;
  active: boolean;
  installed: boolean;
  publicVisible: boolean;
  isCustom: boolean;
  settings: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
}

export interface PluginSecret {
  id: string;
  capiToken: string;
  testEventCode: string;
  updatedAt?: string;
}
