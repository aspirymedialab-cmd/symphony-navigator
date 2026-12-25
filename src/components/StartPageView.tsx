import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CloudSun,
  Code2,
  Cpu,
  Globe,
  Layers,
  Mail,
  Newspaper,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  BACKEND_LABELS,
  HostPlatform,
  NativeBackendType,
  WebGPUContextState,
} from '../engine/gal/types';
import {
  MARKET_SNAPSHOT,
  PORTAL_CATEGORIES,
  PORTAL_STORIES,
  PortalCategory,
  PortalStory,
  TRENDING_TOPICS,
  WEATHER_PRESETS,
} from '../engine/portalContent';

export interface StartPageViewProps {
  platform: HostPlatform;
  activeBackend: NativeBackendType;
  webgpuState: WebGPUContextState | null;
  onNavigate: (url: string) => void;
  onSelectPlatform: (platform: HostPlatform) => void;
}

const ENGINE_SHORTCUTS = [
  { url: 'symphony://graphics', title: 'Graphics Layer', meta: '7 Backends', icon: Layers },
  { url: 'symphony://sandbox', title: 'Web Stack Sandbox', meta: '12 Presets', icon: Code2 },
  { url: 'symphony://kvm', title: 'KVM & virtio-gpu', meta: 'Ring Buffer', icon: Cpu },
  { url: 'symphony://standards', title: 'W3C & Web 3.5', meta: '33 Probes', icon: ShieldCheck },
  { url: 'symphony://architecture', title: 'Source Inspector', meta: '6 Languages', icon: Globe },
];

const PortalImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400">
        <Newspaper className="w-8 h-8 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const StartPageView: React.FC<StartPageViewProps> = ({
  platform,
  activeBackend,
  webgpuState,
  onNavigate,
  onSelectPlatform,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PortalCategory>('Top Stories');
  const [selectedStory, setSelectedStory] = useState<PortalStory | null>(null);
  const [weatherIndex, setWeatherIndex] = useState(0);
  const [mailOpen, setMailOpen] = useState(false);

  const weather = WEATHER_PRESETS[weatherIndex];

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PORTAL_STORIES.filter((story) => {
      const catOk = activeCategory === 'Top Stories' || story.category === activeCategory;
      const queryOk =
        !q ||
        story.title.toLowerCase().includes(q) ||
        story.summary.toLowerCase().includes(q) ||
        story.category.toLowerCase().includes(q) ||
        story.source.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [activeCategory, searchQuery]);

  const leadStory = filteredStories[0] ?? null;
  const secondaryStories = filteredStories.slice(1, 5);
  const briefStories = filteredStories.slice(5);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith('http://') ||
      lower.startsWith('https://') ||
      lower.startsWith('symphony://') ||
      (trimmed.includes('.') && !trimmed.includes(' '))
    ) {
      onNavigate(trimmed);
      return;
    }
    if (filteredStories.length === 1) {
      setSelectedStory(filteredStories[0]);
      return;
    }
    setActiveCategory('Top Stories');
  };

  const handleWebSearch = () => {
    const q = searchQuery.trim();
    const target = q
      ? `https://search.yahoo.com/search?p=${encodeURIComponent(q)}`
      : 'https://www.yahoo.com';
    onNavigate(target);
  };

  return (
    <div className="min-h-full bg-white dark:bg-[#0D1117]">
      {/* Yahoo-Style Portal Masthead & Search */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161D]">
        <div className="mx-auto max-w-[1280px] px-5 pt-4 pb-3 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('Top Stories');
                setSearchQuery('');
                setSelectedStory(null);
              }}
              className="text-left font-display text-3xl font-extrabold tracking-tight text-[#6001D2] dark:text-[#A78BFA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              symphony<span className="text-[#6001D2] dark:text-[#C4B5FD]">!</span>
            </button>

            <form
              onSubmit={handleSearchSubmit}
              className="flex-1 flex items-center max-w-2xl"
              role="search"
            >
              <div className="relative flex-1 flex items-center">
                <input
                  type="search"
                  aria-label="Search Symphony portal or enter a URL"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stories, topics, or type a URL..."
                  className="w-full h-11 pl-4 pr-10 text-sm bg-slate-50 dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 border-r-0 rounded-l-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#6001D2] dark:focus:border-[#A78BFA]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                aria-label="Search portal"
                className="h-11 px-5 bg-[#6001D2] hover:bg-[#5000B0] dark:bg-[#7C3AED] dark:hover:bg-[#6D28D9] text-white rounded-r-md flex items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>

            <div className="flex items-center gap-4 md:ml-auto shrink-0">
              <button
                type="button"
                onClick={handleWebSearch}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#6001D2] dark:hover:text-[#C4B5FD] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Web Search
              </button>
              <button
                type="button"
                onClick={() => setMailOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6001D2] dark:text-[#C4B5FD] border border-[#6001D2]/30 dark:border-[#A78BFA]/40 rounded-md hover:bg-[#6001D2]/5 dark:hover:bg-[#A78BFA]/10 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                Mail
              </button>
            </div>
          </div>

          {/* Portal Category Navigation Strip */}
          <nav
            aria-label="Portal sections"
            className="flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800/80 pt-2.5 overflow-x-auto"
          >
            <div className="flex items-center gap-5 shrink-0">
              {PORTAL_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`text-sm font-medium pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === category
                      ? 'border-[#6001D2] dark:border-[#A78BFA] text-[#6001D2] dark:text-[#C4B5FD]'
                      : 'border-transparent text-slate-700 dark:text-slate-300 hover:text-[#6001D2] dark:hover:text-[#C4B5FD]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              <span>{platform}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {BACKEND_LABELS[activeBackend]}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {webgpuState
                  ? webgpuState.status === 'native-ready'
                    ? 'WebGPU native'
                    : 'WebGPU bridged'
                  : 'WebGPU ready'}
              </span>
            </div>
          </nav>

          {mailOpen && (
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161B22] flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Symphony Inbox Preview
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  3 unread engine digests: Rust/Flutter/Kotlin GAL release, 33 W3C probe report, and WebSQL sandbox notes.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMailOpen(false);
                    setActiveCategory('Engine');
                  }}
                  className="font-medium text-[#6001D2] dark:text-[#C4B5FD] hover:underline whitespace-nowrap cursor-pointer"
                >
                  View Engine Digests
                </button>
                <button
                  type="button"
                  onClick={() => setMailOpen(false)}
                  aria-label="Close inbox preview"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main 2-Column Yahoo Portal Body */}
      <div className="mx-auto max-w-[1280px] px-5 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Primary News & Editorial Stream */}
          <div className="lg:col-span-8 space-y-7">
            {leadStory ? (
              <article
                onClick={() => setSelectedStory(leadStory)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedStory(leadStory);
                }}
                tabIndex={0}
                role="button"
                className="group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6001D2] rounded-lg overflow-hidden"
              >
                {leadStory.image ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800">
                    <PortalImage
                      src={leadStory.image}
                      alt={leadStory.imageAlt || leadStory.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 space-y-2">
                      <div className="text-xs font-medium text-white/85">
                        {leadStory.kicker} · {leadStory.source} · {leadStory.publishedAt}
                      </div>
                      <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-white leading-tight max-w-2xl [text-wrap:balance]">
                        {leadStory.title}
                      </h1>
                      <p className="hidden sm:block text-sm text-white/85 max-w-[60ch] leading-relaxed">
                        {leadStory.summary}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161B22] space-y-2">
                    <div className="text-xs text-[#6001D2] dark:text-[#C4B5FD] font-medium">
                      {leadStory.kicker} · {leadStory.source} · {leadStory.publishedAt}
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
                      {leadStory.title}
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {leadStory.summary}
                    </p>
                  </div>
                )}
              </article>
            ) : (
              <div className="p-10 rounded-lg border border-slate-200 dark:border-slate-800 text-center space-y-2">
                <Newspaper className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No stories matched &ldquo;{searchQuery}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('Top Stories');
                  }}
                  className="text-xs font-medium text-[#6001D2] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                >
                  Reset feed
                </button>
              </div>
            )}

            {/* Secondary Photo Stories Grid */}
            {secondaryStories.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {secondaryStories.map((story) => (
                  <article
                    key={story.id}
                    onClick={() => setSelectedStory(story)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedStory(story);
                    }}
                    tabIndex={0}
                    role="button"
                    className="group cursor-pointer flex flex-col gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6001D2] rounded-lg"
                  >
                    {story.image && (
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800">
                        <PortalImage
                          src={story.image}
                          alt={story.imageAlt || story.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-[#6001D2] dark:text-[#C4B5FD]">
                          {story.category}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{story.source}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{story.publishedAt}</span>
                      </div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#6001D2] dark:group-hover:text-[#C4B5FD] leading-snug transition-colors">
                        {story.title}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {story.summary}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Compact Headlines & Engine Briefs */}
            {briefStories.length > 0 && (
              <section className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Latest from Symphony &amp; Web Engineering
                </h2>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {briefStories.map((story) => (
                    <article
                      key={story.id}
                      onClick={() => setSelectedStory(story)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedStory(story);
                      }}
                      tabIndex={0}
                      role="button"
                      className="group py-3.5 flex items-start justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6001D2] rounded"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-[#6001D2] dark:text-[#C4B5FD]">
                            {story.kicker}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{story.readTime}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#6001D2] dark:group-hover:text-[#C4B5FD] transition-colors">
                          {story.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {story.summary}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#6001D2] dark:group-hover:text-[#C4B5FD] shrink-0 mt-1 transition-colors" />
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Portal Utility Rail */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Trending Now */}
            <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Trending Now
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Click to filter
                </span>
              </div>
              <ol className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                {TRENDING_TOPICS.map((topic, index) => (
                  <li key={topic}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory('Top Stories');
                        setSearchQuery(topic);
                      }}
                      className="flex items-baseline gap-2 text-left text-slate-800 dark:text-slate-200 hover:text-[#6001D2] dark:hover:text-[#C4B5FD] cursor-pointer transition-colors"
                    >
                      <span className="font-mono font-semibold text-[#6001D2] dark:text-[#A78BFA] tabular-nums w-4 shrink-0">
                        {index + 1}.
                      </span>
                      <span className="font-medium truncate">{topic}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            {/* Weather Card */}
            <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#161B22] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Weather
                </h2>
                <button
                  type="button"
                  onClick={() => setWeatherIndex((i) => (i + 1) % WEATHER_PRESETS.length)}
                  className="text-[11px] font-medium text-[#6001D2] dark:text-[#C4B5FD] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Next city
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CloudSun className="w-8 h-8 text-amber-500 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {weather.city}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {weather.condition} · {weather.humidity} humidity
                    </div>
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {weather.tempC}°C
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    H {weather.highC}° · L {weather.lowC}°
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                Sample city forecast preview
              </div>
            </section>

            {/* Markets Watchlist */}
            <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Markets
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Snapshot
                </span>
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {MARKET_SNAPSHOT.map((quote) => (
                  <li key={quote.symbol} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {quote.name}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {quote.symbol}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-slate-900 dark:text-slate-100">{quote.price}</div>
                      <div
                        className={`inline-flex items-center gap-0.5 font-medium ${
                          quote.positive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {quote.positive ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {quote.change}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Symphony Browser Engine Workspaces */}
            <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Symphony Engine Tools
                </h2>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded">
                  {(['windows', 'linux', 'macos'] as HostPlatform[]).map((os) => (
                    <button
                      key={os}
                      type="button"
                      onClick={() => onSelectPlatform(os)}
                      className={`px-1.5 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                        platform === os
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {os === 'windows' ? 'Win' : os === 'linux' ? 'Lin' : 'Mac'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {ENGINE_SHORTCUTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => onNavigate(item.url)}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-slate-400 group-hover:text-[#6001D2] dark:group-hover:text-[#C4B5FD] shrink-0 transition-colors" />
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-[#6001D2] dark:group-hover:text-[#C4B5FD] truncate transition-colors">
                          {item.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                        {item.meta}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>

        {/* Quiet Portal Footer */}
        <footer className="mt-10 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>Symphony Web Kit · Netscape/Mozilla offshoot · IE10 shell lineage</div>
          <div className="flex flex-wrap items-center gap-4">
            {ENGINE_SHORTCUTS.map((item) => (
              <button
                key={item.url}
                type="button"
                onClick={() => onNavigate(item.url)}
                className="hover:text-[#6001D2] dark:hover:text-[#C4B5FD] cursor-pointer whitespace-nowrap"
              >
                {item.title}
              </button>
            ))}
          </div>
        </footer>
      </div>

      {/* Article Reader Drawer / Modal */}
      {selectedStory && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setSelectedStory(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedStory.title}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-lg bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedStory.image && (
              <div className="aspect-[16/9] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                <PortalImage
                  src={selectedStory.image}
                  alt={selectedStory.imageAlt || selectedStory.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-[#6001D2] dark:text-[#C4B5FD]">
                    {selectedStory.category}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{selectedStory.source}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{selectedStory.publishedAt}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{selectedStory.readTime}</span>
                </div>
                <button
                  type="button"
                  aria-label="Close article"
                  onClick={() => setSelectedStory(null)}
                  className="text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance]">
                {selectedStory.title}
              </h2>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                By {selectedStory.author}
              </div>

              <div className="space-y-3 pt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedStory.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                {selectedStory.internalRoute ? (
                  <button
                    type="button"
                    onClick={() => {
                      const route = selectedStory.internalRoute!;
                      setSelectedStory(null);
                      onNavigate(route);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#6001D2] hover:bg-[#5000B0] dark:bg-[#7C3AED] dark:hover:bg-[#6D28D9] rounded-md cursor-pointer"
                  >
                    Open Related Workspace
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setSelectedStory(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
