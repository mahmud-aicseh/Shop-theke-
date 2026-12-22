import {HeadingFont} from '../types';

interface HeaderProps {
  brandName: string;
  accentColor: string;
  isDarkTheme: boolean;
  headingFont: HeadingFont;
  bagCount: number;
  savedCount: number;
  savedOnly: boolean;
  onToggleSavedOnly: () => void;
  onOpenBag: () => void;
  onOpenOrders: () => void;
  onOpenDashboard: () => void;
  onSelectCatalog: () => void;
}

export function Header({
  brandName,
  accentColor,
  isDarkTheme,
  headingFont,
  bagCount,
  savedCount,
  savedOnly,
  onToggleSavedOnly,
  onOpenBag,
  onOpenOrders,
  onOpenDashboard,
  onSelectCatalog,
}: HeaderProps) {
  const headerSurface = isDarkTheme
    ? 'border-[#2B2D30] bg-[#141516]/95 text-[#F5F5F3]'
    : 'border-[#E5E5E2] bg-[#FAFAFA]/95 text-[#141413]';
  const navMuted = isDarkTheme
    ? 'text-[#A6A8AD] hover:text-white'
    : 'text-[#575753] hover:text-[#141413]';

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-sm transition-colors ${headerSurface}`}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className={`text-2xl font-semibold tracking-[0.14em] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
            headingFont === 'editorial' ? 'font-display' : 'font-sans'
          }`}
        >
          {brandName}
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          <a
            href="#catalog"
            onClick={onSelectCatalog}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline hover:underline-offset-4 ${navMuted}`}
          >
            Catalog
          </a>
          <a
            href="#philosophy"
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline hover:underline-offset-4 ${navMuted}`}
          >
            Philosophy
          </a>
          <button
            type="button"
            onClick={onToggleSavedOnly}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline hover:underline-offset-4 ${
              savedOnly
                ? 'underline underline-offset-4'
                : navMuted
            }`}
          >
            {savedCount > 0 ? `Saved (${savedCount})` : 'Saved'}
          </button>
          <button
            type="button"
            onClick={onOpenOrders}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline hover:underline-offset-4 ${navMuted}`}
          >
            Orders
          </button>
          <button
            type="button"
            onClick={onOpenDashboard}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline hover:underline-offset-4 ${navMuted}`}
          >
            Dashboard
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            style={{backgroundColor: accentColor}}
            className="min-h-[40px] cursor-pointer whitespace-nowrap shrink-0 px-5 py-2 text-xs font-medium tracking-wide text-white tabular-nums transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            Bag ({bagCount})
          </button>
        </div>
      </div>
    </header>
  );
}
