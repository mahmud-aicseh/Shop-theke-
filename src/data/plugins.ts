import {PluginConfig, PluginFieldDef} from '../types';

export const PLUGIN_DIRECTORY: PluginConfig[] = [
  {
    id: 'whatsapp-chat',
    name: 'WhatsApp Live Chat',
    description:
      'Adds a floating WhatsApp support button so shoppers can message your store directly from any page.',
    category: 'Support',
    version: '2.1.0',
    author: 'Shop Theke',
    active: false,
    installed: true,
    publicVisible: true,
    isCustom: false,
    settings: {
      phone: '',
      greeting: 'Hello! I have a question about a product.',
      buttonLabel: 'Chat on WhatsApp',
    },
  },
  {
    id: 'google-analytics',
    name: 'Google Analytics 4',
    description:
      'Connect your GA4 Measurement ID to track storefront traffic, product views, and conversions.',
    category: 'Analytics',
    version: '4.3.1',
    author: 'Analytics Connector',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      measurementId: '',
    },
  },
  {
    id: 'meta-pixel',
    name: 'Meta (Facebook) Pixel',
    description:
      'Attach your Meta Pixel ID to measure ad performance and build retargeting audiences for Facebook & Instagram.',
    category: 'Analytics',
    version: '3.0.4',
    author: 'Social Ads Suite',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      pixelId: '',
    },
  },
  {
    id: 'google-tag-manager',
    name: 'Google Tag Manager (GTM)',
    description:
      'Connect your GTM Container ID to manage analytics tags, conversion tracking, and marketing scripts from one place.',
    category: 'Analytics',
    version: '1.6.0',
    author: 'Analytics Connector',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      containerId: '',
      serverUrl: '',
      dataLayerName: 'dataLayer',
    },
  },
  {
    id: 'tiktok-pixel',
    name: 'TikTok Pixel',
    description:
      'Connect your TikTok Pixel ID to track storefront visits, product views, and ad conversion events.',
    category: 'Analytics',
    version: '2.2.1',
    author: 'Social Ads Suite',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      pixelId: '',
    },
  },
  {
    id: 'seo-meta',
    name: 'SEO & OpenGraph Manager',
    description:
      'Control your storefront meta title, description, and social sharing preview cards without editing code.',
    category: 'SEO',
    version: '1.8.2',
    author: 'Shop Theke',
    active: false,
    installed: true,
    publicVisible: true,
    isCustom: false,
    settings: {
      metaTitle: 'Shop Theke — Curated Everyday Goods',
      metaDescription:
        'Discover thoughtful homeware, audio, skincare, apparel, and everyday objects with fast delivery.',
    },
  },
  {
    id: 'mobile-banking-pay',
    name: 'bKash & Nagad Pay Info',
    description:
      'Display manual mobile banking instructions (bKash / Nagad / Rocket numbers) inside the checkout drawer.',
    category: 'Payments',
    version: '1.4.0',
    author: 'BD Commerce',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      bkashNumber: '',
      nagadNumber: '',
      instructions: 'Send money to the merchant number and keep your TrxID ready.',
    },
  },
  {
    id: 'trust-badges',
    name: 'Store Guarantee Strip',
    description:
      'Shows a minimalist three-column bar covering fast shipping, authentic goods, and easy returns on the storefront.',
    category: 'Marketing',
    version: '1.2.0',
    author: 'Shop Theke',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      itemOneTitle: 'Nationwide Delivery',
      itemOneSub: 'Tracked dispatch within 24–48 hours.',
      itemTwoTitle: 'Verified Quality',
      itemTwoSub: 'Inspected before every shipment leaves.',
      itemThreeTitle: 'Direct Support',
      itemThreeSub: '7-day exchange window on eligible items.',
    },
  },
  {
    id: 'newsletter-bar',
    name: 'Newsletter Signup Strip',
    description:
      'Adds a clean email subscription section above the footer to capture returning customer interest.',
    category: 'Marketing',
    version: '1.5.0',
    author: 'Growth Tools',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      heading: 'Join the studio dispatch',
      subtitle: 'Occasional notes on restocks, new arrivals, and private offers.',
      buttonLabel: 'Subscribe',
    },
  },
  {
    id: 'social-links',
    name: 'Social Media Links',
    description:
      'Connect your Instagram, Facebook, and YouTube profiles to display direct social links in the footer.',
    category: 'Marketing',
    version: '1.1.0',
    author: 'Shop Theke',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      instagram: '',
      facebook: '',
      youtube: '',
    },
  },
  {
    id: 'cookie-consent',
    name: 'Cookie Consent Banner',
    description:
      'Displays a subtle bottom consent notice bar with Accept & Dismiss controls remembered per visitor.',
    category: 'SEO',
    version: '1.0.5',
    author: 'Privacy Kit',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      message: 'We use essential cookies to keep your shopping bag and preferences saved.',
      buttonLabel: 'Accept',
    },
  },
  {
    id: 'scroll-top',
    name: 'Back to Top Button',
    description:
      'Adds a compact minimalist button in the corner so shoppers can jump back to the top smoothly.',
    category: 'Support',
    version: '1.0.0',
    author: 'Shop Theke',
    active: false,
    installed: false,
    publicVisible: true,
    isCustom: false,
    settings: {
      label: 'Top',
    },
  },
  {
    id: 'order-webhook',
    name: 'Order Webhook Connector',
    description:
      'Store a private Zapier, Make, Google Sheets, or Slack webhook URL for external order automation (admin-only).',
    category: 'Automation',
    version: '2.0.0',
    author: 'Workflow Bridge',
    active: false,
    installed: false,
    publicVisible: false,
    isCustom: false,
    settings: {
      webhookUrl: '',
      eventNote: 'Triggers on new confirmed orders',
    },
  },
];

export const PLUGIN_SETTINGS_FIELDS: Record<string, PluginFieldDef[]> = {
  'whatsapp-chat': [
    {
      key: 'phone',
      label: 'WhatsApp Phone Number (with country code)',
      placeholder: '8801712345678',
      type: 'tel',
      helpText: 'Digits only, e.g. 8801712345678 for Bangladesh.',
    },
    {
      key: 'greeting',
      label: 'Pre-filled Greeting Message',
      placeholder: 'Hello! I have a question about a product.',
      type: 'text',
    },
    {
      key: 'buttonLabel',
      label: 'Button Label',
      placeholder: 'Chat on WhatsApp',
      type: 'text',
    },
  ],
  'google-analytics': [
    {
      key: 'measurementId',
      label: 'GA4 Measurement ID',
      placeholder: 'G-XXXXXXXXXX',
      type: 'text',
      helpText: 'Found in Google Analytics Admin → Data Streams.',
    },
  ],
  'meta-pixel': [
    {
      key: 'pixelId',
      label: 'Meta Pixel ID',
      placeholder: '123456789012345',
      type: 'text',
      helpText: 'Numeric Pixel ID from Meta Events Manager.',
    },
  ],
  'google-tag-manager': [
    {
      key: 'containerId',
      label: 'GTM Container ID',
      placeholder: 'GTM-XXXXXXX',
      type: 'text',
      helpText: 'Found in the top bar of Google Tag Manager (starts with GTM-).',
    },
    {
      key: 'serverUrl',
      label: 'Custom Server-Side GTM URL (Optional)',
      placeholder: 'https://www.googletagmanager.com',
      type: 'url',
      helpText: 'Leave blank for default Google Tag Manager, or enter your sGTM HTTPS domain.',
    },
    {
      key: 'dataLayerName',
      label: 'Data Layer Variable Name (Optional)',
      placeholder: 'dataLayer',
      type: 'text',
      helpText: 'Default is dataLayer. Change only if your container uses a custom name.',
    },
  ],
  'tiktok-pixel': [
    {
      key: 'pixelId',
      label: 'TikTok Pixel ID',
      placeholder: 'C9XXXXXXXXXXXXXX',
      type: 'text',
      helpText: 'Found in TikTok Ads Manager → Assets → Events → Web Events.',
    },
  ],
  'seo-meta': [
    {
      key: 'metaTitle',
      label: 'SEO Title',
      placeholder: 'Shop Theke — Curated Everyday Goods',
      type: 'text',
    },
    {
      key: 'metaDescription',
      label: 'Meta Description',
      placeholder: 'Short description shown on Google search results...',
      type: 'textarea',
    },
  ],
  'mobile-banking-pay': [
    {
      key: 'bkashNumber',
      label: 'bKash Number',
      placeholder: '017XXXXXXXX',
      type: 'tel',
    },
    {
      key: 'nagadNumber',
      label: 'Nagad Number',
      placeholder: '017XXXXXXXX',
      type: 'tel',
    },
    {
      key: 'instructions',
      label: 'Checkout Payment Instructions',
      placeholder: 'Send money and share your TrxID after placing the order.',
      type: 'textarea',
    },
  ],
  'trust-badges': [
    {
      key: 'itemOneTitle',
      label: 'Column 1 Heading',
      placeholder: 'Nationwide Delivery',
      type: 'text',
    },
    {
      key: 'itemOneSub',
      label: 'Column 1 Subtitle',
      placeholder: 'Tracked dispatch within 24–48 hours.',
      type: 'text',
    },
    {
      key: 'itemTwoTitle',
      label: 'Column 2 Heading',
      placeholder: 'Verified Quality',
      type: 'text',
    },
    {
      key: 'itemTwoSub',
      label: 'Column 2 Subtitle',
      placeholder: 'Inspected before every shipment leaves.',
      type: 'text',
    },
    {
      key: 'itemThreeTitle',
      label: 'Column 3 Heading',
      placeholder: 'Direct Support',
      type: 'text',
    },
    {
      key: 'itemThreeSub',
      label: 'Column 3 Subtitle',
      placeholder: '7-day exchange window on eligible items.',
      type: 'text',
    },
  ],
  'newsletter-bar': [
    {
      key: 'heading',
      label: 'Heading',
      placeholder: 'Join the studio dispatch',
      type: 'text',
    },
    {
      key: 'subtitle',
      label: 'Subtitle',
      placeholder: 'Occasional notes on restocks and new arrivals.',
      type: 'text',
    },
    {
      key: 'buttonLabel',
      label: 'Button Label',
      placeholder: 'Subscribe',
      type: 'text',
    },
  ],
  'social-links': [
    {
      key: 'instagram',
      label: 'Instagram URL',
      placeholder: 'https://instagram.com/yourstore',
      type: 'url',
    },
    {
      key: 'facebook',
      label: 'Facebook URL',
      placeholder: 'https://facebook.com/yourstore',
      type: 'url',
    },
    {
      key: 'youtube',
      label: 'YouTube URL',
      placeholder: 'https://youtube.com/@yourstore',
      type: 'url',
    },
  ],
  'cookie-consent': [
    {
      key: 'message',
      label: 'Consent Banner Text',
      placeholder: 'We use essential cookies to keep your bag saved.',
      type: 'textarea',
    },
    {
      key: 'buttonLabel',
      label: 'Accept Button Label',
      placeholder: 'Accept',
      type: 'text',
    },
  ],
  'scroll-top': [
    {
      key: 'label',
      label: 'Button Aria Label / Tooltip',
      placeholder: 'Top',
      type: 'text',
    },
  ],
  'order-webhook': [
    {
      key: 'webhookUrl',
      label: 'Webhook HTTPS Endpoint (Admin-only)',
      placeholder: 'https://hooks.zapier.com/...',
      type: 'url',
      helpText: 'Kept private to administrators only. Do not store secret API keys here.',
    },
    {
      key: 'eventNote',
      label: 'Notes',
      placeholder: 'Triggers on new confirmed orders',
      type: 'text',
    },
  ],
};

export const DEFAULT_CUSTOM_PLUGIN_FIELDS: PluginFieldDef[] = [
  {
    key: 'endpointUrl',
    label: 'Connection URL / Docs Link',
    placeholder: 'https://...',
    type: 'url',
  },
  {
    key: 'identifier',
    label: 'Public Account / Widget ID',
    placeholder: 'e.g. site-id or tracking-id',
    type: 'text',
    helpText: 'Never paste private secret keys here.',
  },
  {
    key: 'notes',
    label: 'Integration Notes',
    placeholder: 'How this plugin connects with your store...',
    type: 'textarea',
  },
];

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePluginSettings(
  raw: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  const entries = Object.entries(raw).slice(0, 20);
  for (const [k, v] of entries) {
    const key = k.trim().slice(0, 40);
    if (!key) continue;
    out[key] = String(v ?? '').trim().slice(0, 500);
  }
  return out;
}
