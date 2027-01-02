import {useMemo, useState} from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Plug,
  Plus,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import {
  DEFAULT_CUSTOM_PLUGIN_FIELDS,
  PLUGIN_DIRECTORY,
  PLUGIN_SETTINGS_FIELDS,
  isSafeHttpUrl,
  sanitizePluginSettings,
} from '../../data/plugins';
import {
  deletePluginFromCloud,
  fetchPluginSecret,
  savePluginSecret,
  savePluginToCloud,
} from '../../lib/storeService';
import {PluginCategory, PluginConfig} from '../../types';

const CAPI_PLUGIN_IDS = new Set(['meta-pixel', 'tiktok-pixel']);

interface AdminPluginsViewProps {
  cloudPlugins: PluginConfig[];
  onRefreshPlugins: () => Promise<void>;
  onNotify: (msg: string) => void;
}

type PluginFilter = 'installed' | 'active' | 'inactive' | 'directory';

const PLUGIN_CATEGORIES: PluginCategory[] = [
  'Analytics',
  'Marketing',
  'Support',
  'SEO',
  'Payments',
  'Automation',
  'Custom',
];

const PLUGIN_SEARCH_ALIASES: Record<string, string> = {
  'whatsapp-chat': 'wa chat support message contact phone',
  'google-analytics': 'ga ga4 google analytics tracking stats',
  'meta-pixel': 'fb facebook instagram meta pixel capi conversion api ads',
  'google-tag-manager': 'gtm google tag manager datalayer script tag',
  'tiktok-pixel': 'tt tiktok pixel events api capi conversion ads',
  'seo-meta': 'seo opengraph meta title description google search',
  'mobile-banking-pay': 'bkash nagad rocket mobile banking payment bangladesh bd',
  'trust-badges': 'trust guarantee shipping delivery badge',
  'newsletter-bar': 'email newsletter subscribe popup signup',
  'social-links': 'social facebook instagram youtube footer links',
  'cookie-consent': 'cookie privacy gdpr consent banner',
  'scroll-top': 'top scroll up button back',
  'order-webhook': 'webhook zapier make slack sheets automation order',
};

const POPULAR_SEARCHES = [
  'GTM',
  'Meta Pixel',
  'TikTok',
  'WhatsApp',
  'bKash',
  'SEO',
  'Analytics',
];

function matchesPluginQuery(plugin: PluginConfig, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    plugin.name,
    plugin.id,
    plugin.description,
    plugin.author,
    plugin.category,
    PLUGIN_SEARCH_ALIASES[plugin.id] ?? '',
  ]
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((term) => haystack.includes(term));
}

export function AdminPluginsView({
  cloudPlugins,
  onRefreshPlugins,
  onNotify,
}: AdminPluginsViewProps) {
  const [viewFilter, setViewFilter] = useState<PluginFilter>('installed');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Settings modal state
  const [configuring, setConfiguring] = useState<PluginConfig | null>(null);
  const [draftSettings, setDraftSettings] = useState<Record<string, string>>(
    {},
  );
  const [draftPublicVisible, setDraftPublicVisible] = useState(true);
  const [draftCapiToken, setDraftCapiToken] = useState('');
  const [draftTestEventCode, setDraftTestEventCode] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [loadingSecret, setLoadingSecret] = useState(false);
  const [configError, setConfigError] = useState('');

  // GTM manual code paste/extractor state
  const [gtmHeadPaste, setGtmHeadPaste] = useState('');
  const [gtmBodyPaste, setGtmBodyPaste] = useState('');
  const [gtmPasteNotice, setGtmPasteNotice] = useState('');
  const [copiedGtmPart, setCopiedGtmPart] = useState<'head' | 'body' | null>(
    null,
  );

  // Custom plugin modal state
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] =
    useState<PluginCategory>('Custom');
  const [customAuthor, setCustomAuthor] = useState('');
  const [customVersion, setCustomVersion] = useState('1.0.0');
  const [customDescription, setCustomDescription] = useState('');
  const [customEndpoint, setCustomEndpoint] = useState('');
  const [customIdentifier, setCustomIdentifier] = useState('');
  const [customPublic, setCustomPublic] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);

  // Merge directory defaults with Firestore-persisted records
  const mergedPlugins = useMemo(() => {
    const cloudMap = new Map<string, PluginConfig>();
    for (const p of cloudPlugins) {
      cloudMap.set(p.id, p);
    }

    const combined: (PluginConfig & {isPersisted: boolean})[] = [];
    for (const def of PLUGIN_DIRECTORY) {
      const saved = cloudMap.get(def.id);
      if (saved) {
        combined.push({...def, ...saved, settings: {...def.settings, ...saved.settings}, isPersisted: true});
        cloudMap.delete(def.id);
      } else {
        combined.push({...def, isPersisted: false});
      }
    }
    for (const custom of cloudMap.values()) {
      combined.push({...custom, isPersisted: true});
    }
    return combined;
  }, [cloudPlugins]);

  const installedList = useMemo(
    () => mergedPlugins.filter((p) => p.installed),
    [mergedPlugins],
  );
  const activeCount = useMemo(
    () => installedList.filter((p) => p.active).length,
    [installedList],
  );
  const inactiveCount = installedList.length - activeCount;

  const visiblePlugins = useMemo(() => {
    return mergedPlugins.filter((p) => {
      if (viewFilter === 'installed' && !p.installed) return false;
      if (viewFilter === 'active' && (!p.installed || !p.active)) return false;
      if (viewFilter === 'inactive' && (!p.installed || p.active)) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) {
        return false;
      }
      return matchesPluginQuery(p, searchTerm);
    });
  }, [mergedPlugins, viewFilter, categoryFilter, searchTerm]);

  const directoryMatches = useMemo(() => {
    if (!searchTerm.trim() || viewFilter === 'directory') return [];
    return mergedPlugins.filter((p) => {
      if (p.installed) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) {
        return false;
      }
      return matchesPluginQuery(p, searchTerm);
    });
  }, [mergedPlugins, viewFilter, categoryFilter, searchTerm]);

  const hasSearch = searchTerm.trim().length > 0;

  const openSettings = async (plugin: PluginConfig) => {
    setConfiguring(plugin);
    setDraftSettings({...plugin.settings});
    setDraftPublicVisible(plugin.publicVisible);
    setDraftCapiToken('');
    setDraftTestEventCode('');
    setShowToken(false);
    setConfigError('');
    setGtmHeadPaste('');
    setGtmBodyPaste('');
    setGtmPasteNotice('');
    setCopiedGtmPart(null);

    if (CAPI_PLUGIN_IDS.has(plugin.id)) {
      setLoadingSecret(true);
      try {
        const secret = await fetchPluginSecret(plugin.id);
        setDraftCapiToken(secret.capiToken);
        setDraftTestEventCode(secret.testEventCode);
      } catch {
        // Admin can still update/save a new token
      } finally {
        setLoadingSecret(false);
      }
    }
  };

  const handleToggleActive = async (
    plugin: PluginConfig & {isPersisted: boolean},
  ) => {
    setBusyId(plugin.id);
    try {
      const nextActive = !plugin.active;
      await savePluginToCloud(
        {
          ...plugin,
          installed: true,
          active: nextActive,
          settings: sanitizePluginSettings(plugin.settings),
        },
        !plugin.isPersisted,
      );
      await onRefreshPlugins();
      onNotify(
        nextActive
          ? `${plugin.name} activated.`
          : `${plugin.name} deactivated.`,
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not update plugin status.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleInstall = async (
    plugin: PluginConfig & {isPersisted: boolean},
    activateImmediately: boolean,
  ) => {
    setBusyId(plugin.id);
    try {
      await savePluginToCloud(
        {
          ...plugin,
          installed: true,
          active: activateImmediately,
          settings: sanitizePluginSettings(plugin.settings),
        },
        !plugin.isPersisted,
      );
      await onRefreshPlugins();
      onNotify(
        activateImmediately
          ? `${plugin.name} installed & activated.`
          : `${plugin.name} installed.`,
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not install plugin.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleUninstallOrDelete = async (
    plugin: PluginConfig & {isPersisted: boolean},
  ) => {
    setBusyId(plugin.id);
    try {
      if (plugin.isPersisted) {
        if (plugin.isCustom) {
          await deletePluginFromCloud(plugin.id);
        } else {
          await savePluginToCloud(
            {...plugin, installed: false, active: false},
            false,
          );
        }
      }
      await onRefreshPlugins();
      onNotify(
        plugin.isCustom
          ? `${plugin.name} removed permanently.`
          : `${plugin.name} uninstalled.`,
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not remove plugin.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuring) return;
    setConfigError('');

    const cleaned = sanitizePluginSettings(draftSettings);

    if (
      configuring.id === 'google-analytics' &&
      cleaned.measurementId &&
      !/^G-[A-Z0-9]{4,20}$/i.test(cleaned.measurementId)
    ) {
      setConfigError('GA4 Measurement ID must look like G-XXXXXXXXXX.');
      return;
    }

    if (
      configuring.id === 'meta-pixel' &&
      cleaned.pixelId &&
      !/^\d{6,24}$/.test(cleaned.pixelId)
    ) {
      setConfigError('Meta Pixel ID should contain digits only.');
      return;
    }

    if (
      configuring.id === 'google-tag-manager' &&
      cleaned.containerId &&
      !/^GTM-[A-Z0-9]{4,12}$/i.test(cleaned.containerId)
    ) {
      setConfigError('GTM Container ID must look like GTM-XXXXXXX.');
      return;
    }

    if (configuring.id === 'google-tag-manager') {
      if (cleaned.containerId) {
        cleaned.containerId = cleaned.containerId.toUpperCase();
      }
      if (
        cleaned.dataLayerName &&
        !/^[A-Za-z_$][A-Za-z0-9_$]{0,39}$/.test(cleaned.dataLayerName)
      ) {
        setConfigError(
          'Data Layer name must be a valid JavaScript identifier (e.g. dataLayer).',
        );
        return;
      }
      if (cleaned.serverUrl && !cleaned.serverUrl.startsWith('https://')) {
        setConfigError('Custom GTM server URL must start with https://');
        return;
      }
    }

    if (
      configuring.id === 'tiktok-pixel' &&
      cleaned.pixelId &&
      !/^[A-Z0-9]{8,32}$/i.test(cleaned.pixelId)
    ) {
      setConfigError('TikTok Pixel ID should contain letters and digits only.');
      return;
    }

    if (
      configuring.id === 'whatsapp-chat' &&
      cleaned.phone &&
      !/^\d{7,16}$/.test(cleaned.phone.replace(/[^\d]/g, ''))
    ) {
      setConfigError('Enter a valid WhatsApp phone number with country code.');
      return;
    }

    if (configuring.id === 'whatsapp-chat' && cleaned.phone) {
      cleaned.phone = cleaned.phone.replace(/[^\d]/g, '');
    }

    for (const [k, v] of Object.entries(cleaned)) {
      if (
        (k.toLowerCase().includes('url') ||
          ['instagram', 'facebook', 'youtube'].includes(k)) &&
        v &&
        !isSafeHttpUrl(v)
      ) {
        setConfigError(
          `Please enter a valid https:// or http:// URL for ${k}.`,
        );
        return;
      }
    }

    const existsInCloud = cloudPlugins.some((p) => p.id === configuring.id);
    setBusyId(configuring.id);
    try {
      await savePluginToCloud(
        {
          ...configuring,
          installed: true,
          publicVisible: draftPublicVisible,
          settings: cleaned,
        },
        !existsInCloud,
      );
      if (CAPI_PLUGIN_IDS.has(configuring.id)) {
        await savePluginSecret(
          configuring.id,
          draftCapiToken,
          draftTestEventCode,
        );
      }
      await onRefreshPlugins();
      onNotify(`${configuring.name} settings saved.`);
      setConfiguring(null);
    } catch (err) {
      setConfigError(
        err instanceof Error ? err.message : 'Failed to save plugin settings.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customDescription.trim()) return;
    if (customEndpoint.trim() && !isSafeHttpUrl(customEndpoint.trim())) {
      onNotify('Connection URL must start with https:// or http://');
      return;
    }

    setSavingCustom(true);
    try {
      const slug =
        customName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 36) || 'integration';
      const id = `custom-${slug}-${Date.now().toString(36).slice(-4)}`;

      await savePluginToCloud(
        {
          id,
          name: customName.trim(),
          description: customDescription.trim(),
          category: customCategory,
          version: customVersion.trim() || '1.0.0',
          author: customAuthor.trim() || 'Custom Integration',
          active: true,
          installed: true,
          publicVisible: customPublic,
          isCustom: true,
          settings: sanitizePluginSettings({
            endpointUrl: customEndpoint.trim(),
            identifier: customIdentifier.trim(),
            notes: '',
          }),
        },
        true,
      );
      await onRefreshPlugins();
      setCustomOpen(false);
      setCustomName('');
      setCustomAuthor('');
      setCustomVersion('1.0.0');
      setCustomDescription('');
      setCustomEndpoint('');
      setCustomIdentifier('');
      setCustomPublic(false);
      setViewFilter('installed');
      onNotify('Custom plugin connected and activated.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not create custom plugin.',
      );
    } finally {
      setSavingCustom(false);
    }
  };

  const activeFields = configuring
    ? (PLUGIN_SETTINGS_FIELDS[configuring.id] ?? DEFAULT_CUSTOM_PLUGIN_FIELDS)
    : [];

  const applyGtmFromSnippet = (raw: string, source: 'head' | 'body') => {
    if (source === 'head') {
      setGtmHeadPaste(raw);
    } else {
      setGtmBodyPaste(raw);
    }
    const idMatch = raw.match(/\b(GTM-[A-Z0-9]{4,12})\b/i);
    const urlMatch = raw.match(
      /https:\/\/([a-z0-9.-]+)\/(?:gtm\.js|ns\.html)/i,
    );
    if (!idMatch && !urlMatch) {
      setGtmPasteNotice('');
      return;
    }
    setDraftSettings((prev) => {
      const next = {...prev};
      if (idMatch) next.containerId = idMatch[1].toUpperCase();
      if (urlMatch && urlMatch[1].toLowerCase() !== 'www.googletagmanager.com') {
        next.serverUrl = `https://${urlMatch[1]}`;
      }
      return next;
    });
    const parts: string[] = [];
    if (idMatch) parts.push(`Detected ${idMatch[1].toUpperCase()}`);
    if (urlMatch && urlMatch[1].toLowerCase() !== 'www.googletagmanager.com') {
      parts.push(`server ${urlMatch[1]}`);
    }
    setGtmPasteNotice(`${parts.join(' · ')} from pasted ${source} code.`);
  };

  const gtmIdClean = (draftSettings.containerId ?? '').trim().toUpperCase();
  const gtmHostClean = (draftSettings.serverUrl ?? '')
    .trim()
    .replace(/\/+$/, '');
  const gtmBaseUrl =
    gtmHostClean && gtmHostClean.startsWith('https://')
      ? gtmHostClean
      : 'https://www.googletagmanager.com';
  const gtmLayerName = (draftSettings.dataLayerName ?? '').trim() || 'dataLayer';
  const hasValidGtmId = /^GTM-[A-Z0-9]{4,12}$/.test(gtmIdClean);

  const generatedGtmHead = hasValidGtmId
    ? `<!-- Google Tag Manager -->\n<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':\nnew Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],\nj=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=\n'${gtmBaseUrl}/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);\n})(window,document,'script','${gtmLayerName}','${gtmIdClean}');</script>\n<!-- End Google Tag Manager -->`
    : '';

  const generatedGtmBody = hasValidGtmId
    ? `<!-- Google Tag Manager (noscript) -->\n<noscript><iframe src="${gtmBaseUrl}/ns.html?id=${gtmIdClean}"\nheight="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>\n<!-- End Google Tag Manager (noscript) -->`
    : '';

  const handleCopyGtmSnippet = async (part: 'head' | 'body') => {
    const text = part === 'head' ? generatedGtmHead : generatedGtmBody;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedGtmPart(part);
      window.setTimeout(() => setCopiedGtmPart(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#141413]">
            Plugins & Integrations
          </h1>
          <p className="mt-1 text-sm text-[#575753]">
            Install, activate, and configure third-party tools connected to your
            storefront — just like WordPress.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              setViewFilter(
                viewFilter === 'directory' ? 'installed' : 'directory',
              )
            }
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#141413] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#141413] hover:text-white"
          >
            <Plug className="h-3.5 w-3.5" />
            {viewFilter === 'directory'
              ? 'View Installed'
              : 'Browse Directory'}
          </button>
          <button
            type="button"
            onClick={() => setCustomOpen(true)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Connect Custom Plugin
          </button>
        </div>
      </div>

      {/* WordPress-style Filter & Search Bar */}
      <div className="space-y-3 border border-[#E5E5E2] bg-white p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            {[
              {
                id: 'installed' as PluginFilter,
                label: `Installed (${installedList.length})`,
              },
              {id: 'active' as PluginFilter, label: `Active (${activeCount})`},
              {
                id: 'inactive' as PluginFilter,
                label: `Inactive (${inactiveCount})`,
              },
              {
                id: 'directory' as PluginFilter,
                label: `Add New (${mergedPlugins.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewFilter(tab.id)}
                className={`cursor-pointer whitespace-nowrap transition-colors ${
                  viewFilter === tab.id
                    ? 'font-semibold text-[#141413] underline underline-offset-4'
                    : 'text-[#575753] hover:text-[#141413]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#787872]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchTerm('');
                }}
                placeholder="Search plugins by name or keyword..."
                aria-label="Search plugins"
                className="min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] pr-8 pl-8 text-xs text-[#141413] focus:border-[#141413] focus:outline-none sm:w-72"
              />
              {hasSearch && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear plugin search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#787872] hover:text-[#141413]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="min-h-[38px] border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
            >
              <option value="all">All Categories</option>
              {PLUGIN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F0EC] pt-2.5 text-[11px] text-[#787872]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Popular:</span>
            {POPULAR_SEARCHES.map((term, idx) => (
              <span key={term} className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSearchTerm(term)}
                  className="cursor-pointer text-[#575753] hover:text-[#141413] hover:underline"
                >
                  {term}
                </button>
                {idx < POPULAR_SEARCHES.length - 1 && (
                  <span aria-hidden="true">·</span>
                )}
              </span>
            ))}
          </div>

          {hasSearch && (
            <span className="tabular-nums text-[#575753]">
              {visiblePlugins.length + directoryMatches.length} result
              {visiblePlugins.length + directoryMatches.length === 1 ? '' : 's'}{' '}
              for “{searchTerm.trim()}”
            </span>
          )}
        </div>
      </div>

      {/* Directory Grid Mode */}
      {viewFilter === 'directory' ? (
        visiblePlugins.length === 0 ? (
          <div className="border border-[#E5E5E2] bg-white px-6 py-12 text-center text-xs text-[#575753]">
            <p className="font-medium text-[#141413]">
              No plugins found matching “{searchTerm.trim()}”.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {hasSearch && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="min-h-[36px] cursor-pointer border border-[#E5E5E2] bg-white px-4 text-xs font-medium text-[#141413] hover:border-[#141413]"
                >
                  Clear Search
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (hasSearch && !customName) {
                    setCustomName(searchTerm.trim());
                  }
                  setCustomOpen(true);
                }}
                className="min-h-[36px] cursor-pointer bg-[#141413] px-4 text-xs font-medium text-white hover:bg-[#2C4A3E]"
              >
                Connect Custom Plugin
              </button>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visiblePlugins.map((plugin) => {
            const isBusy = busyId === plugin.id;
            return (
              <article
                key={plugin.id}
                className="flex flex-col justify-between border border-[#E5E5E2] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-sm font-semibold text-[#141413]">
                      {plugin.name}
                    </h2>
                    <span className="text-[11px] font-medium text-[#575753]">
                      {plugin.category}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#575753]">
                    {plugin.description}
                  </p>
                  <p className="mt-3 text-[11px] text-[#787872]">
                    Version {plugin.version} · By {plugin.author}
                    {!plugin.publicVisible ? ' · Admin-only' : ''}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F0F0EC] pt-4">
                  {plugin.installed ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(plugin)}
                        className={`min-h-[36px] flex-1 cursor-pointer px-3 text-xs font-medium transition-colors ${
                          plugin.active
                            ? 'border border-[#E5E5E2] bg-white text-[#141413] hover:bg-[#FAFAFA]'
                            : 'bg-[#2C4A3E] text-white hover:bg-[#141413]'
                        }`}
                      >
                        {isBusy
                          ? 'Saving...'
                          : plugin.active
                            ? 'Deactivate'
                            : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openSettings(plugin)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 border border-[#E5E5E2] bg-white px-3 text-xs font-medium text-[#141413] hover:border-[#141413]"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        Settings
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleInstall(plugin, true)}
                        className="min-h-[36px] flex-1 cursor-pointer bg-[#141413] px-3 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                      >
                        {isBusy ? 'Installing...' : 'Install & Activate'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleInstall(plugin, false)}
                        className="min-h-[36px] cursor-pointer border border-[#E5E5E2] bg-white px-3 text-xs font-medium text-[#141413] hover:border-[#141413]"
                      >
                        Install
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        )
      ) : (
        <div className="space-y-5">
        {/* WordPress-style Installed Plugins Table */}
        <div className="overflow-x-auto border border-[#E5E5E2] bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
                <th className="px-4 py-3 w-[28%]">Plugin</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 whitespace-nowrap">Category</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EC]">
              {visiblePlugins.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-xs text-[#575753]"
                  >
                    {hasSearch
                      ? `No installed plugins match “${searchTerm.trim()}”.`
                      : 'No plugins match this filter.'}{' '}
                    {hasSearch ? (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        className="cursor-pointer font-medium text-[#141413] underline underline-offset-4"
                      >
                        Clear search
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setViewFilter('directory')}
                        className="cursor-pointer font-medium text-[#141413] underline underline-offset-4"
                      >
                        Browse Add New
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                visiblePlugins.map((plugin) => {
                  const isBusy = busyId === plugin.id;
                  return (
                    <tr
                      key={plugin.id}
                      className={
                        plugin.active
                          ? 'bg-[#F8FAF9] align-top'
                          : 'bg-white align-top hover:bg-[#FAFAFA]'
                      }
                    >
                      <td className="px-4 py-4">
                        <p className="font-semibold text-[#141413]">
                          {plugin.name}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(plugin)}
                            className={`cursor-pointer font-medium ${
                              plugin.active
                                ? 'text-[#575753] hover:text-[#141413]'
                                : 'text-[#2C4A3E] hover:underline'
                            }`}
                          >
                            {isBusy
                              ? 'Updating...'
                              : plugin.active
                                ? 'Deactivate'
                                : 'Activate'}
                          </button>
                          <span className="text-[#D4D4CE]">|</span>
                          <button
                            type="button"
                            onClick={() => openSettings(plugin)}
                            className="cursor-pointer text-[#141413] hover:underline"
                          >
                            Settings
                          </button>
                          <span className="text-[#D4D4CE]">|</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUninstallOrDelete(plugin)}
                            className="cursor-pointer text-[#575753] hover:text-red-700"
                          >
                            {plugin.isCustom ? 'Delete' : 'Uninstall'}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-xs leading-relaxed text-[#575753]">
                          {plugin.description}
                        </p>
                        <p className="mt-1.5 text-[11px] text-[#787872]">
                          Version {plugin.version} · By {plugin.author}
                          {plugin.settings.endpointUrl &&
                            isSafeHttpUrl(plugin.settings.endpointUrl) && (
                              <>
                                {' · '}
                                <a
                                  href={plugin.settings.endpointUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-[#141413] hover:underline"
                                >
                                  Docs
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              </>
                            )}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#575753] whitespace-nowrap">
                        {plugin.category}
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        {plugin.active ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2C4A3E]">
                            <Check className="h-3.5 w-3.5" />
                            Active
                          </span>
                        ) : (
                          <span className="text-xs text-[#787872]">
                            Inactive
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

        {directoryMatches.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                Available in Plugin Directory ({directoryMatches.length})
              </h2>
              <button
                type="button"
                onClick={() => setViewFilter('directory')}
                className="cursor-pointer text-xs font-medium text-[#141413] underline underline-offset-4"
              >
                Open Full Directory
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {directoryMatches.map((plugin) => {
                const isBusy = busyId === plugin.id;
                return (
                  <article
                    key={plugin.id}
                    className="flex flex-col justify-between border border-[#E5E5E2] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-semibold text-[#141413]">
                          {plugin.name}
                        </h3>
                        <span className="text-[11px] font-medium text-[#575753]">
                          {plugin.category}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#575753]">
                        {plugin.description}
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2 border-t border-[#F0F0EC] pt-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleInstall(plugin, true)}
                        className="min-h-[36px] flex-1 cursor-pointer bg-[#141413] px-3 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                      >
                        {isBusy ? 'Installing...' : 'Install & Activate'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleInstall(plugin, false)}
                        className="min-h-[36px] cursor-pointer border border-[#E5E5E2] bg-white px-3 text-xs font-medium text-[#141413] hover:border-[#141413]"
                      >
                        Install
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
        </div>
      )}

      {/* Plugin Configuration Modal */}
      {configuring && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfiguring(null)}
        >
          <form
            onSubmit={handleSaveSettings}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-lg overflow-y-auto border border-[#E5E5E2] bg-white p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E2] pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#141413]">
                  {configuring.name}
                </h2>
                <p className="mt-1 text-xs text-[#575753]">
                  {configuring.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfiguring(null)}
                aria-label="Close plugin settings"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#E5E5E2] text-[#141413] hover:bg-[#141413] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {activeFields.map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-[#141413]">
                    {field.label}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={draftSettings[field.key] ?? ''}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="mt-1 w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2 text-xs text-[#141413]"
                    />
                  ) : (
                    <input
                      type={field.type}
                      value={draftSettings[field.key] ?? ''}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                    />
                  )}
                  {field.helpText && (
                    <p className="mt-1 text-[11px] text-[#787872]">
                      {field.helpText}
                    </p>
                  )}
                </div>
              ))}

              {configuring.id === 'google-tag-manager' && (
                <div className="space-y-4 border-t border-[#E5E5E2] pt-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                    <Code2 className="h-3.5 w-3.5 text-[#2C4A3E]" />
                    <span>Manual GTM Code (Head & Body)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#575753]">
                    Paste the official Google Tag Manager snippet from your GTM
                    account below. Your Container ID and optional server URL are
                    extracted automatically and loaded safely without raw script
                    injection.
                  </p>

                  {gtmPasteNotice && (
                    <p className="border-l-2 border-[#2C4A3E] bg-[#F4F8F6] px-3 py-2 text-[11px] font-medium text-[#2C4A3E]">
                      {gtmPasteNotice}
                    </p>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-[#141413]">
                        Head Code (<code>&lt;head&gt;</code>)
                      </label>
                      {hasValidGtmId && (
                        <button
                          type="button"
                          onClick={() => handleCopyGtmSnippet('head')}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#2C4A3E] hover:underline"
                        >
                          {copiedGtmPart === 'head' ? (
                            <>
                              <Check className="h-3 w-3" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy active code
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={5}
                      value={gtmHeadPaste}
                      onChange={(e) =>
                        applyGtmFromSnippet(e.target.value, 'head')
                      }
                      placeholder={
                        generatedGtmHead ||
                        "<!-- Google Tag Manager -->\nPaste your <head> snippet containing GTM-XXXXXXX here..."
                      }
                      className="mt-1 w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-[#141413]">
                        Body Code (<code>&lt;body&gt;</code> noscript)
                      </label>
                      {hasValidGtmId && (
                        <button
                          type="button"
                          onClick={() => handleCopyGtmSnippet('body')}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#2C4A3E] hover:underline"
                        >
                          {copiedGtmPart === 'body' ? (
                            <>
                              <Check className="h-3 w-3" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy active code
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={4}
                      value={gtmBodyPaste}
                      onChange={(e) =>
                        applyGtmFromSnippet(e.target.value, 'body')
                      }
                      placeholder={
                        generatedGtmBody ||
                        '<!-- Google Tag Manager (noscript) -->\nPaste your <body> <noscript> snippet here...'
                      }
                      className="mt-1 w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {hasValidGtmId && (
                    <div className="border border-[#E5E5E2] bg-[#FAFAFA] p-3 text-[11px] text-[#575753]">
                      <p className="font-medium text-[#141413]">
                        Active Storefront Output ({gtmIdClean})
                      </p>
                      <p className="mt-0.5">
                        Source: <span className="font-mono">{gtmBaseUrl}</span>{' '}
                        · Layer:{' '}
                        <span className="font-mono">{gtmLayerName}</span>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {CAPI_PLUGIN_IDS.has(configuring.id) && (
                <div className="space-y-3 border-t border-[#E5E5E2] pt-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                    <Lock className="h-3.5 w-3.5 text-[#2C4A3E]" />
                    <span>
                      {configuring.id === 'tiktok-pixel'
                        ? 'TikTok Events API (Server-Side)'
                        : 'Meta Conversions API (Server-Side)'}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#575753]">
                    Stored privately for administrators only — never exposed to
                    storefront visitors.
                  </p>

                  <div>
                    <label className="block text-xs font-medium text-[#141413]">
                      Conversion API Access Token
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showToken ? 'text' : 'password'}
                        maxLength={600}
                        autoComplete="off"
                        disabled={loadingSecret}
                        value={draftCapiToken}
                        onChange={(e) => setDraftCapiToken(e.target.value)}
                        placeholder={
                          loadingSecret
                            ? 'Loading saved token...'
                            : configuring.id === 'tiktok-pixel'
                              ? 'Paste TikTok Events API access token'
                              : 'Paste Meta Conversions API access token (EAA...)'
                        }
                        className="min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] pr-10 pl-3 text-xs text-[#141413]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken((prev) => !prev)}
                        aria-label={showToken ? 'Hide token' : 'Show token'}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#575753] hover:text-[#141413]"
                      >
                        {showToken ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#141413]">
                      Test Event Code (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      disabled={loadingSecret}
                      value={draftTestEventCode}
                      onChange={(e) => setDraftTestEventCode(e.target.value)}
                      placeholder="e.g. TEST12345"
                      className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                    />
                  </div>
                </div>
              )}

              {configuring.isCustom && (
                <label className="flex cursor-pointer items-center gap-2 border-t border-[#F0F0EC] pt-3 text-xs text-[#141413]">
                  <input
                    type="checkbox"
                    checked={draftPublicVisible}
                    onChange={(e) => setDraftPublicVisible(e.target.checked)}
                    className="h-4 w-4 accent-[#141413]"
                  />
                  Allow storefront visitors to read public config
                </label>
              )}

              {configError && (
                <p className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {configError}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#E5E5E2] pt-4">
              <button
                type="button"
                onClick={() => setConfiguring(null)}
                className="min-h-[38px] cursor-pointer border border-[#E5E5E2] bg-white px-4 text-xs font-medium text-[#141413]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === configuring.id}
                className="min-h-[38px] cursor-pointer bg-[#141413] px-5 text-xs font-medium text-white hover:bg-[#2C4A3E]"
              >
                {busyId === configuring.id ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Connect Custom Plugin Modal */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setCustomOpen(false)}
        >
          <form
            onSubmit={handleCreateCustom}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-lg overflow-y-auto border border-[#E5E5E2] bg-white p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E2] pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#141413]">
                  Connect Custom Plugin
                </h2>
                <p className="mt-1 text-xs text-[#575753]">
                  Register any external integration, tracking widget, or
                  workflow connector.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                aria-label="Close custom plugin dialog"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#E5E5E2] text-[#141413] hover:bg-[#141413] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#141413]">
                    Plugin Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Pathao Courier Sync"
                    className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413]">
                    Category
                  </label>
                  <select
                    value={customCategory}
                    onChange={(e) =>
                      setCustomCategory(e.target.value as PluginCategory)
                    }
                    className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                  >
                    {PLUGIN_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#141413]">
                    Author / Provider
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={customAuthor}
                    onChange={(e) => setCustomAuthor(e.target.value)}
                    placeholder="e.g. Steadfast / Zapier"
                    className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413]">
                    Version
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={customVersion}
                    onChange={(e) => setCustomVersion(e.target.value)}
                    placeholder="1.0.0"
                    className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Description
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={240}
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="Briefly describe what this plugin connects..."
                  className="mt-1 w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2 text-xs text-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Endpoint / Dashboard URL (Optional)
                </label>
                <input
                  type="url"
                  value={customEndpoint}
                  onChange={(e) => setCustomEndpoint(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Public Account / Widget ID (Optional)
                </label>
                <input
                  type="text"
                  value={customIdentifier}
                  onChange={(e) => setCustomIdentifier(e.target.value)}
                  placeholder="Never enter private secret keys here"
                  className="mt-1 min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#141413]">
                <input
                  type="checkbox"
                  checked={customPublic}
                  onChange={(e) => setCustomPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#141413]"
                />
                Expose public config to storefront (leave unchecked for private
                admin integrations)
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#E5E5E2] pt-4">
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                className="min-h-[38px] cursor-pointer border border-[#E5E5E2] bg-white px-4 text-xs font-medium text-[#141413]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCustom}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 bg-[#141413] px-5 text-xs font-medium text-white hover:bg-[#2C4A3E]"
              >
                {savingCustom ? 'Connecting...' : 'Add & Activate'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
