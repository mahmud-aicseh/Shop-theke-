import {useEffect, useState} from 'react';
import {ArrowUp, MessageCircle} from 'lucide-react';
import {isSafeHttpUrl} from '../data/plugins';
import {PluginConfig} from '../types';

export function useHeadPlugins(
  plugins: PluginConfig[],
  fallbackTitle: string,
  fallbackDescription: string,
) {
  useEffect(() => {
    const seo = plugins.find((p) => p.id === 'seo-meta' && p.active);
    const title = seo?.settings.metaTitle?.trim() || fallbackTitle;
    const desc = seo?.settings.metaDescription?.trim() || fallbackDescription;

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', desc);
  }, [plugins, fallbackTitle, fallbackDescription]);

  // Safe GA4 loader (strictly validates Measurement ID pattern)
  useEffect(() => {
    const ga = plugins.find((p) => p.id === 'google-analytics' && p.active);
    const id = ga?.settings.measurementId?.trim() ?? '';
    const existing = document.getElementById('plugin-ga4-script');
    if (!id || !/^G-[A-Z0-9]{4,20}$/i.test(id)) {
      if (existing) existing.remove();
      return;
    }
    if (existing?.getAttribute('data-ga-id') === id) return;
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = 'plugin-ga4-script';
    script.async = true;
    script.setAttribute('data-ga-id', id);
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }, [plugins]);

  // Safe Meta Pixel beacon marker (numeric ID only, no inline eval)
  useEffect(() => {
    const pixel = plugins.find((p) => p.id === 'meta-pixel' && p.active);
    const id = pixel?.settings.pixelId?.trim() ?? '';
    const existing = document.getElementById('plugin-meta-pixel-meta');
    if (!id || !/^\d{6,24}$/.test(id)) {
      if (existing) existing.remove();
      return;
    }
    if (existing?.getAttribute('content') === id) return;
    if (existing) existing.remove();

    const meta = document.createElement('meta');
    meta.id = 'plugin-meta-pixel-meta';
    meta.name = 'meta-pixel-id';
    meta.content = id;
    document.head.appendChild(meta);
  }, [plugins]);

  // Safe Google Tag Manager loader (strictly validates GTM container ID, optional HTTPS sGTM URL, and dataLayer name)
  useEffect(() => {
    const gtm = plugins.find(
      (p) => p.id === 'google-tag-manager' && p.active,
    );
    const id = gtm?.settings.containerId?.trim().toUpperCase() ?? '';
    const rawServer = (gtm?.settings.serverUrl ?? '').trim().replace(/\/+$/, '');
    const baseUrl =
      rawServer && rawServer.startsWith('https://') && isSafeHttpUrl(rawServer)
        ? rawServer
        : 'https://www.googletagmanager.com';
    const rawLayer = (gtm?.settings.dataLayerName ?? '').trim();
    const layerName = /^[A-Za-z_$][A-Za-z0-9_$]{0,39}$/.test(rawLayer)
      ? rawLayer
      : 'dataLayer';

    const existing = document.getElementById('plugin-gtm-script');
    const existingNoscript = document.getElementById('plugin-gtm-noscript');
    if (!id || !/^GTM-[A-Z0-9]{4,12}$/.test(id)) {
      if (existing) existing.remove();
      if (existingNoscript) existingNoscript.remove();
      return;
    }

    const signature = `${id}|${baseUrl}|${layerName}`;
    if (existing?.getAttribute('data-gtm-sig') === signature) return;
    if (existing) existing.remove();
    if (existingNoscript) existingNoscript.remove();

    const win = window as unknown as Record<string, Record<string, unknown>[]>;
    win[layerName] = win[layerName] || [];
    win[layerName].push({'gtm.start': Date.now(), event: 'gtm.js'});

    const layerQuery =
      layerName !== 'dataLayer' ? `&l=${encodeURIComponent(layerName)}` : '';
    const script = document.createElement('script');
    script.id = 'plugin-gtm-script';
    script.async = true;
    script.setAttribute('data-gtm-sig', signature);
    script.src = `${baseUrl}/gtm.js?id=${encodeURIComponent(id)}${layerQuery}`;
    document.head.appendChild(script);

    const noscript = document.createElement('noscript');
    noscript.id = 'plugin-gtm-noscript';
    const iframe = document.createElement('iframe');
    iframe.src = `${baseUrl}/ns.html?id=${encodeURIComponent(id)}`;
    iframe.height = '0';
    iframe.width = '0';
    iframe.style.display = 'none';
    iframe.style.visibility = 'hidden';
    noscript.appendChild(iframe);
    document.body.insertBefore(noscript, document.body.firstChild);
  }, [plugins]);

  // Safe TikTok Pixel loader (strictly validates alphanumeric pixel ID)
  useEffect(() => {
    const tt = plugins.find((p) => p.id === 'tiktok-pixel' && p.active);
    const id = tt?.settings.pixelId?.trim() ?? '';
    const existing = document.getElementById('plugin-tiktok-pixel-script');
    const existingMeta = document.getElementById('plugin-tiktok-pixel-meta');
    if (!id || !/^[A-Z0-9]{8,32}$/i.test(id)) {
      if (existing) existing.remove();
      if (existingMeta) existingMeta.remove();
      return;
    }
    if (existingMeta?.getAttribute('content') === id) return;
    if (existing) existing.remove();
    if (existingMeta) existingMeta.remove();

    const meta = document.createElement('meta');
    meta.id = 'plugin-tiktok-pixel-meta';
    meta.name = 'tiktok-pixel-id';
    meta.content = id;
    document.head.appendChild(meta);

    const script = document.createElement('script');
    script.id = 'plugin-tiktok-pixel-script';
    script.async = true;
    script.setAttribute('data-tiktok-pixel-id', id);
    script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=ttq`;
    document.head.appendChild(script);
  }, [plugins]);
}

export function TrustBadgesPlugin({
  plugin,
  isDarkTheme,
}: {
  plugin: PluginConfig | undefined;
  isDarkTheme: boolean;
}) {
  if (!plugin || !plugin.active) return null;
  const border = isDarkTheme ? 'border-[#2B2D30]' : 'border-[#E5E5E2]';
  const muted = isDarkTheme ? 'text-[#A6A8AD]' : 'text-[#575753]';

  const items = [
    {
      title: plugin.settings.itemOneTitle || 'Nationwide Delivery',
      sub: plugin.settings.itemOneSub || 'Tracked dispatch within 24–48 hours.',
    },
    {
      title: plugin.settings.itemTwoTitle || 'Verified Quality',
      sub:
        plugin.settings.itemTwoSub || 'Inspected before every shipment leaves.',
    },
    {
      title: plugin.settings.itemThreeTitle || 'Direct Support',
      sub:
        plugin.settings.itemThreeSub || '7-day exchange window on eligible items.',
    },
  ];

  return (
    <section className={`border-b ${border}`}>
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 divide-y divide-[#E5E5E2] px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:px-10">
        {items.map((item) => (
          <div key={item.title} className="py-5 sm:px-6 sm:first:pl-0 sm:last:pr-0">
            <p className="text-xs font-semibold tracking-wider uppercase">
              {item.title}
            </p>
            <p className={`mt-1 text-xs ${muted}`}>{item.sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function NewsletterBarPlugin({
  plugin,
  accentColor,
  isDarkTheme,
}: {
  plugin: PluginConfig | undefined;
  accentColor: string;
  isDarkTheme: boolean;
}) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  if (!plugin || !plugin.active) return null;
  const border = isDarkTheme ? 'border-[#2B2D30]' : 'border-[#E5E5E2]';
  const muted = isDarkTheme ? 'text-[#A6A8AD]' : 'text-[#575753]';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section className={`border-t ${border}`}>
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-6 py-12 md:flex-row md:items-center lg:px-10">
        <div className="max-w-md">
          <h2 className="font-display text-2xl font-semibold">
            {plugin.settings.heading || 'Join the studio dispatch'}
          </h2>
          <p className={`mt-1 text-xs ${muted}`}>
            {plugin.settings.subtitle ||
              'Occasional notes on restocks, new arrivals, and private offers.'}
          </p>
        </div>

        {subscribed ? (
          <p className="text-xs font-medium text-[#2C4A3E]">
            Thank you for subscribing.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex w-full max-w-sm gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              aria-label="Email address for newsletter"
              className={`min-h-[42px] flex-1 border px-3 text-xs focus:outline-none ${
                isDarkTheme
                  ? 'border-[#2B2D30] bg-[#1C1E20] text-white'
                  : 'border-[#E5E5E2] bg-white text-[#141413]'
              }`}
            />
            <button
              type="submit"
              style={{backgroundColor: accentColor}}
              className="min-h-[42px] cursor-pointer px-5 text-xs font-medium text-white whitespace-nowrap"
            >
              {plugin.settings.buttonLabel || 'Subscribe'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

export function SocialLinksPlugin({
  plugin,
}: {
  plugin: PluginConfig | undefined;
}) {
  if (!plugin || !plugin.active) return null;
  const links = [
    {label: 'Instagram', url: plugin.settings.instagram ?? ''},
    {label: 'Facebook', url: plugin.settings.facebook ?? ''},
    {label: 'YouTube', url: plugin.settings.youtube ?? ''},
  ].filter((l) => isSafeHttpUrl(l.url));

  if (links.length === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium">
      {links.map((link) => (
        <a
          key={link.label}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-current/35 underline-offset-4 hover:decoration-current"
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}

export function FloatingPlugins({
  plugins,
  accentColor,
}: {
  plugins: PluginConfig[];
  accentColor: string;
}) {
  const [cookieAccepted, setCookieAccepted] = useState(() => {
    try {
      return window.localStorage.getItem('kura_cookie_ok') === '1';
    } catch {
      return false;
    }
  });
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const whatsapp = plugins.find((p) => p.id === 'whatsapp-chat' && p.active);
  const waPhone = (whatsapp?.settings.phone ?? '').replace(/[^\d]/g, '');
  const waGreeting = encodeURIComponent(
    whatsapp?.settings.greeting || 'Hello! I have a question.',
  );

  const cookie = plugins.find((p) => p.id === 'cookie-consent' && p.active);
  const scrollTop = plugins.find((p) => p.id === 'scroll-top' && p.active);

  const acceptCookies = () => {
    setCookieAccepted(true);
    try {
      window.localStorage.setItem('kura_cookie_ok', '1');
    } catch {
      // Ignore
    }
  };

  return (
    <>
      {cookie && !cookieAccepted && (
        <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto flex max-w-2xl flex-col items-start justify-between gap-3 border border-[#E5E5E2] bg-white px-5 py-3.5 text-[#141413] sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-[#575753]">
            {cookie.settings.message ||
              'We use essential cookies to keep your shopping bag saved.'}
          </p>
          <button
            type="button"
            onClick={acceptCookies}
            style={{backgroundColor: accentColor}}
            className="min-h-[34px] shrink-0 cursor-pointer px-4 text-xs font-medium text-white"
          >
            {cookie.settings.buttonLabel || 'Accept'}
          </button>
        </div>
      )}

      <div className="fixed right-5 bottom-5 z-30 flex flex-col items-end gap-2.5">
        {scrollTop && showTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
            aria-label={scrollTop.settings.label || 'Back to top'}
            className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] transition-colors hover:bg-[#141413] hover:text-white"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}

        {whatsapp && waPhone && (
          <a
            href={`https://wa.me/${waPhone}?text=${waGreeting}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{backgroundColor: accentColor}}
            className="inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{whatsapp.settings.buttonLabel || 'Chat on WhatsApp'}</span>
          </a>
        )}
      </div>
    </>
  );
}
