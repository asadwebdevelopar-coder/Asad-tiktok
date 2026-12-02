import React, { useState, useRef } from 'react';
import { Heart, ChevronRight, X, Search, Globe, Loader2 } from 'lucide-react';
import { EXPLORE_CATEGORIES } from '../data/mockData';
import { VideoPost } from '../types/app';
import { UserAvatar, formatCompactNumber } from './CommonUI';
import { SceneThumbnail } from './VideoScenePlayer';
import { ForYouFeed } from './ForYouFeed';

interface ExploreViewProps {
  videos: VideoPost[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleLike: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onToggleFollow: (authorId: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onShareVideo: (videoId: string) => void;
  onQuickImportTikTok?: (input: string) => Promise<void>;
  onOpenSearchedCreator?: (query: string) => void;
  isResolvingSearch?: boolean;
  onLoadMore?: () => void;
}

export function ExploreView({
  videos,
  searchQuery,
  onSearchChange,
  isMuted,
  onToggleMute,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onAddComment,
  onShareVideo,
  onQuickImportTikTok,
  onOpenSearchedCreator,
  isResolvingSearch = false,
  onLoadMore,
}: ExploreViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [playerStartIndex, setPlayerStartIndex] = useState<number | null>(null);
  const [globalLinkInput, setGlobalLinkInput] = useState('');
  const [globalImporting, setGlobalImporting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const catScrollRef = useRef<HTMLDivElement | null>(null);

  const filtered = videos.filter((v) => {
    const matchesCat =
      selectedCategory === 'All' ||
      v.category.toLowerCase() === selectedCategory.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      v.caption.toLowerCase().includes(q) ||
      v.authorName.toLowerCase().includes(q) ||
      v.authorUsername.toLowerCase().includes(q) ||
      v.hashtags.some((h) => h.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white pt-14 pb-20 md:pt-0 md:pb-10">
      {/* Sticky Category Filter Bar */}
      <div className="sticky top-13 md:top-0 z-20 bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-900 px-4 md:px-6 py-3 flex items-center gap-2">
        <div
          ref={catScrollRef}
          className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          {EXPLORE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            catScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' })
          }
          aria-label="Scroll categories right"
          className="hidden sm:flex w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 items-center justify-center shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Global TikTok Video / Creator Quick Import */}
      {onQuickImportTikTok && (
        <div className="px-4 md:px-6 pt-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!globalLinkInput.trim()) return;
              setGlobalImporting(true);
              setGlobalError(null);
              try {
                await onQuickImportTikTok(globalLinkInput.trim());
                setGlobalLinkInput('');
              } catch (err) {
                setGlobalError(
                  err instanceof Error ? err.message : 'Enter a valid TikTok video link or @username.'
                );
              } finally {
                setGlobalImporting(false);
              }
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 shrink-0">
              <Globe className="w-4 h-4 text-[#FE2C55]" />
              <span>Global TikTok:</span>
            </div>
            <input
              type="text"
              value={globalLinkInput}
              onChange={(e) => setGlobalLinkInput(e.target.value)}
              placeholder="Paste any worldwide tiktok.com video link or @username..."
              className="flex-1 h-9 px-3 rounded-lg bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none focus:border-[#FE2C55]"
            />
            <button
              type="submit"
              disabled={globalImporting || !globalLinkInput.trim()}
              className="h-9 px-4 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 shrink-0"
            >
              {globalImporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Watch &amp; Add</span>
            </button>
          </form>
          {globalError && (
            <p className="text-xs text-rose-500 mt-1.5 px-1">{globalError}</p>
          )}
        </div>
      )}

      {/* Active search chip + Open TikTok ID button */}
      {searchQuery.trim() && (
        <div className="px-4 md:px-6 pt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-500">
              Showing results for <span className="font-semibold text-zinc-900 dark:text-white">“{searchQuery}”</span>
            </p>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="text-xs font-semibold text-[#FE2C55] hover:underline"
            >
              Clear search
            </button>
          </div>
          {onOpenSearchedCreator && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="min-w-0">
                <p className="text-sm font-display font-bold truncate">
                  Open TikTok ID: {searchQuery.trim().startsWith('@') || /^https?:\/\//i.test(searchQuery.trim()) ? searchQuery.trim() : `@${searchQuery.trim().replace(/\s+/g, '')}`}
                </p>
                <p className="text-xs text-zinc-500">
                  Kisi bhi doosre TikTok creator ki ID ya video link yahan seedha kholein.
                </p>
              </div>
              <button
                type="button"
                disabled={isResolvingSearch}
                onClick={() => onOpenSearchedCreator(searchQuery.trim())}
                className="h-9 px-4 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
              >
                {isResolvingSearch && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Open ID</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Responsive Multi-Column Video Card Grid */}
      <div className="p-4 md:p-6">
        {filtered.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center gap-3">
            <Search className="w-10 h-10 text-zinc-400" />
            <div>
              <p className="font-display font-bold text-base">No local videos matched</p>
              <p className="text-sm text-zinc-500 mt-1">
                Upar “Open ID” dabayein taake is TikTok ID ya link ko direct khola ja sake.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
            {filtered.map((video, idx) => (
              <div
                key={video.id}
                onClick={() => setPlayerStartIndex(idx)}
                className="group cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-zinc-900 border border-zinc-200 dark:border-zinc-800/70">
                  <SceneThumbnail
                    theme={video.sceneTheme}
                    imageUrl={video.imageUrl}
                    videoUrl={video.videoUrl}
                    className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-center justify-between text-white">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          video.isLiked ? 'text-[#FE2C55] fill-[#FE2C55]' : 'text-white'
                        }`}
                      />
                      {formatCompactNumber(video.likes)}
                    </span>
                    <span className="text-[11px] font-mono text-white/80">
                      0:{String(video.durationSec).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                <div className="pt-2.5 space-y-1.5">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                    {video.caption}{' '}
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {video.hashtags.slice(0, 3).map((h) => `#${h}`).join(' ')}
                    </span>
                  </p>
                  <div className="flex items-center gap-2">
                    <UserAvatar
                      initials={video.authorInitials}
                      gradient={video.authorAvatarBg}
                      imageUrl={video.authorAvatarImage}
                      size="xs"
                    />
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {video.authorName}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Vertical Bottom-to-Top Feed Player */}
      {playerStartIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
          <button
            type="button"
            onClick={() => setPlayerStartIndex(null)}
            className="fixed top-4 left-4 z-[60] w-10 h-10 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center border border-white/15 backdrop-blur-md"
            aria-label="Close vertical player"
          >
            <X className="w-5 h-5" />
          </button>
          <ForYouFeed
            videos={filtered}
            initialIndex={playerStartIndex}
            isMuted={isMuted}
            onToggleMute={onToggleMute}
            onToggleLike={onToggleLike}
            onToggleBookmark={onToggleBookmark}
            onToggleFollow={onToggleFollow}
            onAddComment={onAddComment}
            onShareVideo={onShareVideo}
            onLoadMore={onLoadMore}
          />
        </div>
      )}
    </div>
  );
}
