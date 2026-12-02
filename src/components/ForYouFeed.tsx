import React, { useState, useRef, useEffect } from 'react';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Music2,
  Plus,
  Check,
  ChevronUp,
  ChevronDown,
  X,
  Send,
  Link2,
  Repeat2,
  Code2,
  Share,
} from 'lucide-react';
import { CreatorProfile, VideoPost } from '../types/app';
import { UserAvatar, VerifiedBadge, formatCompactNumber } from './CommonUI';
import { VideoScenePlayer } from './VideoScenePlayer';

interface ShareRecipient {
  id: string;
  username: string;
  displayName: string;
  avatarBg: string;
  avatarInitials: string;
}

const DEFAULT_SHARE_RECIPIENTS: ShareRecipient[] = [
  { id: 'sr1', username: 'asad_dev', displayName: 'ASAD Developer', avatarBg: 'from-cyan-600 to-blue-700', avatarInitials: 'AD' },
  { id: 'sr2', username: '421539', displayName: '421539', avatarBg: 'from-violet-600 to-fuchsia-700', avatarInitials: '42' },
  { id: 'sr3', username: 'king_abdullah', displayName: 'KING ABDULLAH', avatarBg: 'from-amber-600 to-red-700', avatarInitials: 'KA' },
  { id: 'sr4', username: 'hashimali2564', displayName: 'HashimAli 2564', avatarBg: 'from-emerald-600 to-teal-700', avatarInitials: 'HA' },
  { id: 'sr5', username: 'aliraza339wb', displayName: 'Ali Raza 339WB', avatarBg: 'from-rose-600 to-pink-700', avatarInitials: 'AR' },
  { id: 'sr6', username: 'ubaid_dev', displayName: 'ubaid', avatarBg: 'from-sky-600 to-indigo-700', avatarInitials: 'UB' },
  { id: 'sr7', username: 'alihaider730', displayName: 'Ali Haider 730', avatarBg: 'from-orange-500 to-rose-600', avatarInitials: 'AH' },
];

interface ForYouFeedProps {
  videos: VideoPost[];
  creators?: CreatorProfile[];
  title?: string;
  initialIndex?: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleLike: (videoId: string) => void;
  onToggleBookmark: (videoId: string) => void;
  onToggleFollow: (authorId: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onShareVideo: (videoId: string) => void;
  onShareToRecipient?: (recipient: ShareRecipient, video: VideoPost, note: string) => void;
  onOpenAuthorProfile?: (video: VideoPost) => void;
  onLoadMore?: () => void;
  onVideoFailed?: (videoId: string) => void;
  onVideoViewed?: (video: VideoPost) => void;
  isLoadingFeed?: boolean;
  onRefreshFeed?: () => void;
}

export function ForYouFeed({
  videos,
  creators = [],
  initialIndex = 0,
  isMuted,
  onToggleMute,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onAddComment,
  onShareVideo,
  onShareToRecipient,
  onOpenAuthorProfile,
  onLoadMore,
  onVideoFailed,
  onVideoViewed,
  isLoadingFeed = false,
  onRefreshFeed,
}: ForYouFeedProps) {
  const safeInitial = Math.max(0, Math.min(Math.max(0, videos.length - 1), initialIndex));
  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const [autoScroll, setAutoScroll] = useState(true);
  const [expandedCaption, setExpandedCaption] = useState<Record<string, boolean>>({});
  const [commentsVideoId, setCommentsVideoId] = useState<string | null>(null);
  const [shareVideoId, setShareVideoId] = useState<string | null>(null);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [shareNote, setShareNote] = useState('');
  const [commentInput, setCommentInput] = useState('');
  const [feedToast, setFeedToast] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wheelLockUntilRef = useRef<number>(0);
  const lastWheelTsRef = useRef<number>(0);
  const lastWheelDeltaRef = useRef<number>(0);
  const programmaticScrollUntilRef = useRef<number>(0);
  const scrollSettleTimerRef = useRef<number | null>(null);
  const activeIndexRef = useRef(safeInitial);
  activeIndexRef.current = activeIndex;

  useEffect(() => {
    const target = Math.max(0, Math.min(Math.max(0, videos.length - 1), initialIndex));
    setActiveIndex(target);
    if (containerRef.current) {
      containerRef.current.scrollTop = target * containerRef.current.clientHeight;
    }
  }, [initialIndex, videos.length]);

  const showFeedToast = (msg: string) => {
    setFeedToast(msg);
    setTimeout(() => setFeedToast(null), 2400);
  };

  const shareRecipients: ShareRecipient[] = [
    ...DEFAULT_SHARE_RECIPIENTS,
    ...creators
      .filter((c) => !DEFAULT_SHARE_RECIPIENTS.some((r) => r.username === c.username))
      .map((c) => ({
        id: c.id,
        username: c.username,
        displayName: c.displayName,
        avatarBg: c.avatarBg,
        avatarInitials: c.avatarInitials,
      })),
  ];

  // Clamp activeIndex only if list shrinks below current index; never jump user back to top
  useEffect(() => {
    if (videos.length > 0 && activeIndexRef.current >= videos.length) {
      const clamped = videos.length - 1;
      setActiveIndex(clamped);
      if (containerRef.current) {
        containerRef.current.scrollTop = clamped * containerRef.current.clientHeight;
      }
    }
  }, [videos.length]);

  // Automatically fetch more regional TikTok videos when scrolling near the end
  useEffect(() => {
    if (onLoadMore && videos.length > 0 && activeIndex >= videos.length - 3) {
      onLoadMore();
    }
  }, [activeIndex, videos.length, onLoadMore]);

  // Mark active video as viewed after 1.2s so previously seen videos never repeat
  useEffect(() => {
    if (!onVideoViewed) return;
    const current = videos[activeIndex];
    if (!current) return;
    const timer = window.setTimeout(() => {
      onVideoViewed(current);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [activeIndex, videos, onVideoViewed]);

  const scrollToIndex = (nextIdx: number) => {
    const container = containerRef.current;
    if (!container || videos.length === 0) return;
    const clamped = Math.max(0, Math.min(videos.length - 1, nextIdx));
    if (scrollSettleTimerRef.current) {
      window.clearTimeout(scrollSettleTimerRef.current);
      scrollSettleTimerRef.current = null;
    }
    programmaticScrollUntilRef.current = Date.now() + 680;
    setActiveIndex(clamped);
    container.scrollTo({
      top: clamped * container.clientHeight,
      behavior: 'smooth',
    });
  };

  // Non-passive wheel handler: strictly 1 video per deliberate wheel/trackpad gesture
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      if (commentsVideoId || shareVideoId) return;
      e.preventDefault();
      const absDelta = Math.abs(e.deltaY);
      const now = Date.now();
      const dt = now - lastWheelTsRef.current;
      const isInertiaTail = dt < 90 && absDelta <= Math.abs(lastWheelDeltaRef.current) * 1.05;
      lastWheelTsRef.current = now;
      lastWheelDeltaRef.current = e.deltaY;

      if (absDelta < 18 || isInertiaTail) return;
      if (now < wheelLockUntilRef.current) return;

      const next = activeIndexRef.current + (e.deltaY > 0 ? 1 : -1);
      const clamped = Math.max(0, Math.min(videos.length - 1, next));
      if (clamped !== activeIndexRef.current) {
        wheelLockUntilRef.current = now + 620;
        programmaticScrollUntilRef.current = now + 680;
        if (scrollSettleTimerRef.current) {
          window.clearTimeout(scrollSettleTimerRef.current);
          scrollSettleTimerRef.current = null;
        }
        setActiveIndex(clamped);
        container.scrollTo({
          top: clamped * container.clientHeight,
          behavior: 'smooth',
        });
      }
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [videos.length, commentsVideoId, shareVideoId]);

  // Arrow key navigation (ArrowDown / ArrowUp)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (commentsVideoId || shareVideoId) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [videos.length, commentsVideoId, shareVideoId]);

  // Debounced scroll-settle sync for touch swipes & scrollbar drags (never fights animations)
  const handleScroll = () => {
    if (Date.now() < programmaticScrollUntilRef.current) return;
    if (scrollSettleTimerRef.current) {
      window.clearTimeout(scrollSettleTimerRef.current);
    }
    scrollSettleTimerRef.current = window.setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      if (Date.now() < programmaticScrollUntilRef.current) return;
      const h = container.clientHeight;
      if (h > 0) {
        const idx = Math.max(0, Math.min(videos.length - 1, Math.round(container.scrollTop / h)));
        setActiveIndex((prev) => (prev !== idx ? idx : prev));
      }
    }, 110);
  };

  useEffect(() => {
    return () => {
      if (scrollSettleTimerRef.current) {
        window.clearTimeout(scrollSettleTimerRef.current);
      }
    };
  }, []);

  const activeCommentsVideo = videos.find((v) => v.id === commentsVideoId) || null;
  const activeShareVideo = videos.find((v) => v.id === shareVideoId) || null;

  if (videos.length === 0) {
    return (
      <div className="w-full h-[calc(100dvh-3.5rem)] md:h-screen shrink-0 flex flex-col items-center justify-center p-6 text-center bg-black text-white gap-4">
        <img
          src="/asad-logo.png"
          alt="Asad TikTok"
          className="w-20 h-20 rounded-2xl object-cover shadow-xl border border-white/10"
        />
        <div className="space-y-1.5">
          <p className="font-display font-bold text-lg">
            {isLoadingFeed ? 'Loading new TikToks...' : 'No videos loaded yet'}
          </p>
          <p className="text-xs text-zinc-400 max-w-xs">
            {isLoadingFeed
              ? 'Duniya bhar ki taza aur nayi TikTok videos load ho rahi hain.'
              : 'Follow creators ya neeche button daba kar nayi TikTok videos load karein.'}
          </p>
        </div>
        {onRefreshFeed && !isLoadingFeed && (
          <button
            type="button"
            onClick={onRefreshFeed}
            className="px-5 py-2.5 rounded-full bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold transition-colors"
          >
            Load New TikToks
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-[calc(100dvh-3.5rem)] md:h-screen shrink-0 bg-black overflow-hidden">
      {/* Vertical Snap Feed Container */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="w-full h-full overflow-y-scroll overscroll-y-contain snap-y snap-mandatory touch-pan-y no-scrollbar"
      >
        {videos.map((video, idx) => {
          const isCurrent = idx === activeIndex;
          const isCaptionOpen = !!expandedCaption[video.id];

          return (
            <div
              key={video.id}
              data-index={idx}
              className="w-full h-full shrink-0 snap-start snap-always flex items-center justify-center md:py-4 md:px-6 relative"
            >
              <div className="relative flex items-end gap-4 h-full w-full md:w-auto justify-center">
                {/* Main Video Viewport (Full-bleed on mobile, crisp 9:16 theatre card on desktop) */}
                <div className="relative w-full h-full md:aspect-[9/16] md:max-w-[480px] md:rounded-2xl overflow-hidden bg-zinc-950 shadow-2xl border-0 md:border md:border-white/10">
                  <VideoScenePlayer
                    sceneTheme={video.sceneTheme}
                    videoUrl={video.videoUrl}
                    imageUrl={video.imageUrl}
                    audioUrl={video.audioUrl}
                    slideshowImages={video.slideshowImages}
                    durationSec={video.durationSec}
                    isActive={isCurrent}
                    isMuted={isMuted}
                    onToggleMute={onToggleMute}
                    autoScroll={autoScroll}
                    onToggleAutoScroll={() => setAutoScroll((a) => !a)}
                    tiktokVideoId={video.tiktokVideoId}
                    tiktokShareUrl={video.tiktokShareUrl}
                    onEnded={() => {
                      if (autoScroll) {
                        if (idx + 1 < videos.length) {
                          scrollToIndex(idx + 1);
                        } else if (onLoadMore) {
                          onLoadMore();
                        }
                      }
                    }}
                    onDoubleTapLike={() => {
                      if (!video.isLiked) onToggleLike(video.id);
                    }}
                    onMediaError={() => onVideoFailed?.(video.id)}
                  />

                  {/* Bottom-Left Creator & Caption Overlay */}
                  <div className="absolute bottom-14 left-0 right-16 md:right-4 z-20 px-3.5 pb-2 pointer-events-none">
                    <div className="pointer-events-auto space-y-1.5">
                      {video.aiLabel && (
                        <span className="inline-block px-2 py-0.5 rounded bg-black/55 backdrop-blur-xs text-[10px] font-medium text-zinc-200">
                          Contains AI-generated media
                        </span>
                      )}

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAuthorProfile?.(video);
                          }}
                          className="font-display font-bold text-[15px] text-white drop-shadow hover:underline text-left"
                        >
                          {video.authorName}
                        </button>
                        {video.authorVerified && <VerifiedBadge />}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFollow(video.authorId);
                          }}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                            video.isFollowingAuthor
                              ? 'bg-white/20 text-white hover:bg-white/30'
                              : 'bg-[#FE2C55] text-white hover:bg-[#e8254b]'
                          }`}
                        >
                          {video.isFollowingAuthor ? 'Following' : 'Follow'}
                        </button>
                      </div>

                      <div className="text-[13px] text-white/95 leading-snug drop-shadow">
                        <p className={isCaptionOpen ? '' : 'line-clamp-2'}>
                          {video.caption}{' '}
                          <span className="font-semibold text-white">
                            {video.hashtags.map((h) => `#${h}`).join(' ')}
                          </span>
                        </p>
                        {(video.caption.length > 48 || video.hashtags.length > 2) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedCaption((prev) => ({
                                ...prev,
                                [video.id]: !prev[video.id],
                              }));
                            }}
                            className="text-xs font-semibold text-white/80 hover:text-white mt-0.5"
                          >
                            {isCaptionOpen ? 'less' : 'more'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-white/90 pt-0.5 overflow-hidden max-w-[260px]">
                        <Music2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{video.musicTitle}</span>
                      </div>
                    </div>
                  </div>

                  {/* Mobile Overlaid Right Action Rail */}
                  <div className="md:hidden absolute right-2.5 bottom-20 z-20 flex flex-col items-center gap-4">
                    <ActionRail
                      video={video}
                      onToggleFollow={onToggleFollow}
                      onToggleLike={onToggleLike}
                      onOpenComments={() => setCommentsVideoId(video.id)}
                      onToggleBookmark={onToggleBookmark}
                      onOpenShare={() => setShareVideoId(video.id)}
                      onOpenAuthorProfile={onOpenAuthorProfile}
                    />
                  </div>
                </div>

                {/* Desktop External Right Action Rail */}
                <div className="hidden md:flex flex-col items-center gap-4 pb-4">
                  <ActionRail
                    video={video}
                    onToggleFollow={onToggleFollow}
                    onToggleLike={onToggleLike}
                    onOpenComments={() => setCommentsVideoId(video.id)}
                    onToggleBookmark={onToggleBookmark}
                    onOpenShare={() => setShareVideoId(video.id)}
                    onOpenAuthorProfile={onOpenAuthorProfile}
                    desktop
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Right-Edge Up/Down Scroll Navigation Buttons */}
      <div className="hidden md:flex flex-col gap-2.5 fixed right-5 top-1/2 -translate-y-1/2 z-30">
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="Previous video"
          className="w-11 h-11 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 text-white flex items-center justify-center disabled:opacity-35 transition-all"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex === videos.length - 1}
          aria-label="Next video"
          className="w-11 h-11 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 text-white flex items-center justify-center disabled:opacity-35 transition-all"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {/* Comments Slide-Over / Bottom Sheet */}
      {activeCommentsVideo && (
        <div className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setCommentsVideoId(null)}
          />
          <div className="relative z-10 w-full md:w-[400px] h-[72vh] md:h-full bg-white dark:bg-[#16161A] text-zinc-900 dark:text-white rounded-t-3xl md:rounded-none flex flex-col shadow-2xl border-t md:border-l border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">
                Comments ({formatCompactNumber(activeCommentsVideo.commentsCount)})
              </h3>
              <button
                type="button"
                onClick={() => setCommentsVideoId(null)}
                className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
                aria-label="Close comments"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto sleek-scroll p-4 space-y-4">
              {activeCommentsVideo.comments.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 text-zinc-500">
                  <MessageCircle className="w-10 h-10 mb-2 opacity-40" />
                  <p className="text-sm font-medium">No comments yet</p>
                  <p className="text-xs mt-0.5">Be the first to share your thoughts.</p>
                </div>
              ) : (
                activeCommentsVideo.comments.map((c) => (
                  <div key={c.id} className="flex items-start gap-3">
                    <UserAvatar
                      initials={c.avatarInitials}
                      gradient={c.avatarBg}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        {c.displayName}
                      </p>
                      <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-0.5 break-words">
                        {c.text}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1">{c.timeAgo}</p>
                    </div>
                    <div className="flex flex-col items-center text-xs text-zinc-500">
                      <Heart className="w-4 h-4" />
                      <span className="tabular-nums text-[11px] mt-0.5">{c.likes}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentInput.trim()) return;
                onAddComment(activeCommentsVideo.id, commentInput.trim());
                setCommentInput('');
              }}
              className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add comment..."
                className="flex-1 h-10 px-4 rounded-full bg-zinc-100 dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#FE2C55]/50"
              />
              <button
                type="submit"
                disabled={!commentInput.trim()}
                className="w-10 h-10 rounded-full bg-[#FE2C55] text-white flex items-center justify-center disabled:opacity-40 hover:bg-[#e8254b] transition-colors"
                aria-label="Post comment"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Share To Modal (matches 00:04 - 00:24 in walkthrough) */}
      {activeShareVideo && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => {
              setShareVideoId(null);
              setSelectedRecipients([]);
              setShareNote('');
            }}
          />
          <div className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1B1B1E] text-zinc-900 dark:text-white p-5 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="w-8" />
              <h3 className="font-display font-bold text-base">Share to</h3>
              <button
                type="button"
                onClick={() => {
                  setShareVideoId(null);
                  setSelectedRecipients([]);
                  setShareNote('');
                }}
                className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
                aria-label="Close share"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Horizontal Recipient Avatar Strip */}
            <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-1">
              {shareRecipients.map((rec) => {
                const isSelected = selectedRecipients.includes(rec.id);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() =>
                      setSelectedRecipients((prev) =>
                        prev.includes(rec.id) ? prev.filter((id) => id !== rec.id) : [...prev, rec.id]
                      )
                    }
                    className="flex flex-col items-center gap-1.5 w-16 shrink-0 group"
                  >
                    <div className="relative">
                      <UserAvatar
                        initials={rec.avatarInitials}
                        gradient={rec.avatarBg}
                        size="md"
                      />
                      {isSelected && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#FE2C55] border-2 border-white dark:border-[#1B1B1E] text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 line-clamp-2 text-center leading-tight">
                      {rec.displayName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Action Icons Row (Repost, Copy, WhatsApp, Embed, Facebook) */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  onShareVideo(activeShareVideo.id);
                  setShareVideoId(null);
                  showFeedToast('Reposted to your profile');
                }}
                className="flex flex-col items-center gap-1.5 min-w-[60px]"
              >
                <div className="w-11 h-11 rounded-full bg-amber-500 text-white flex items-center justify-center">
                  <Repeat2 className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">Repost</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `${window.location.origin}/@${activeShareVideo.authorUsername}/video/${activeShareVideo.id}`
                  );
                  onShareVideo(activeShareVideo.id);
                  setShareVideoId(null);
                  showFeedToast('Copied');
                }}
                className="flex flex-col items-center gap-1.5 min-w-[60px]"
              >
                <div className="w-11 h-11 rounded-full bg-sky-500 text-white flex items-center justify-center">
                  <Link2 className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">Copy</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onShareVideo(activeShareVideo.id);
                  setShareVideoId(null);
                  showFeedToast('Shared to WhatsApp');
                }}
                className="flex flex-col items-center gap-1.5 min-w-[60px]"
              >
                <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `<blockquote class="tiktok-embed" data-video-id="${activeShareVideo.id}"></blockquote>`
                  );
                  onShareVideo(activeShareVideo.id);
                  setShareVideoId(null);
                  showFeedToast('Embed code copied');
                }}
                className="flex flex-col items-center gap-1.5 min-w-[60px]"
              >
                <div className="w-11 h-11 rounded-full bg-zinc-700 text-white flex items-center justify-center">
                  <Code2 className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">Embed</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onShareVideo(activeShareVideo.id);
                  setShareVideoId(null);
                  showFeedToast('Shared to Facebook');
                }}
                className="flex flex-col items-center gap-1.5 min-w-[60px]"
              >
                <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center">
                  <Share className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">Facebook</span>
              </button>
            </div>

            {/* Write a message & Send bar when recipients selected */}
            {selectedRecipients.length > 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const chosen = shareRecipients.filter((r) => selectedRecipients.includes(r.id));
                  chosen.forEach((rec) => onShareToRecipient?.(rec, activeShareVideo, shareNote.trim()));
                  onShareVideo(activeShareVideo.id);
                  const names = chosen.map((c) => c.displayName).join(', ');
                  setShareVideoId(null);
                  setSelectedRecipients([]);
                  setShareNote('');
                  showFeedToast(`Sent to ${names}`);
                }}
                className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5"
              >
                <input
                  type="text"
                  value={shareNote}
                  onChange={(e) => setShareNote(e.target.value)}
                  placeholder="Write a message..."
                  className="w-full h-10 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FE2C55]"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold transition-colors"
                >
                  Send
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Top Centered Toast (Sent to ... / Copied) */}
      {feedToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-lg bg-zinc-900/95 text-white text-xs font-semibold shadow-2xl border border-white/10">
          {feedToast}
        </div>
      )}
    </div>
  );
}

function ActionRail({
  video,
  onToggleFollow,
  onToggleLike,
  onOpenComments,
  onToggleBookmark,
  onOpenShare,
  onOpenAuthorProfile,
  desktop = false,
}: {
  video: VideoPost;
  onToggleFollow: (authorId: string) => void;
  onToggleLike: (videoId: string) => void;
  onOpenComments: () => void;
  onToggleBookmark: (videoId: string) => void;
  onOpenShare: () => void;
  onOpenAuthorProfile?: (video: VideoPost) => void;
  desktop?: boolean;
}) {
  const btnBg = desktop
    ? 'bg-zinc-800/90 hover:bg-zinc-700 text-white'
    : 'bg-black/45 backdrop-blur-xs text-white';

  return (
    <>
      {/* Avatar + Quick Follow */}
      <div className="relative mb-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenAuthorProfile?.(video);
          }}
          aria-label={`Open @${video.authorUsername} profile`}
          className="block rounded-full cursor-pointer ring-2 ring-white/25 hover:ring-white transition-all focus:outline-none"
        >
          <UserAvatar
            initials={video.authorInitials}
            gradient={video.authorAvatarBg}
            imageUrl={video.authorAvatarImage}
            size="md"
          />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFollow(video.authorId);
          }}
          aria-label={video.isFollowingAuthor ? 'Following' : 'Follow author'}
          className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-white shadow transition-colors ${
            video.isFollowingAuthor ? 'bg-zinc-700' : 'bg-[#FE2C55]'
          }`}
        >
          {video.isFollowingAuthor ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3 stroke-[3]" />}
        </button>
      </div>

      {/* Like */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleLike(video.id);
        }}
        className="flex flex-col items-center gap-1"
      >
        <div
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-90 ${btnBg}`}
        >
          <Heart
            className={`w-6 h-6 transition-colors ${
              video.isLiked ? 'text-[#FE2C55] fill-[#FE2C55]' : 'text-white fill-white/10'
            }`}
          />
        </div>
        <span className="text-xs font-semibold text-white tabular-nums drop-shadow">
          {formatCompactNumber(video.likes)}
        </span>
      </button>

      {/* Comments */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenComments();
        }}
        className="flex flex-col items-center gap-1"
      >
        <div className={`w-11 h-11 rounded-full flex items-center justify-center ${btnBg}`}>
          <MessageCircle className="w-6 h-6 text-white fill-white/10" />
        </div>
        <span className="text-xs font-semibold text-white tabular-nums drop-shadow">
          {formatCompactNumber(video.commentsCount)}
        </span>
      </button>

      {/* Bookmark */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleBookmark(video.id);
        }}
        className="flex flex-col items-center gap-1"
      >
        <div className={`w-11 h-11 rounded-full flex items-center justify-center ${btnBg}`}>
          <Bookmark
            className={`w-6 h-6 transition-colors ${
              video.isBookmarked ? 'text-amber-400 fill-amber-400' : 'text-white fill-white/10'
            }`}
          />
        </div>
        <span className="text-xs font-semibold text-white tabular-nums drop-shadow">
          {formatCompactNumber(video.bookmarks)}
        </span>
      </button>

      {/* Share */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenShare();
        }}
        className="flex flex-col items-center gap-1"
      >
        <div className={`w-11 h-11 rounded-full flex items-center justify-center ${btnBg}`}>
          <Share2 className="w-6 h-6 text-white" />
        </div>
        <span className="text-xs font-semibold text-white tabular-nums drop-shadow">
          {formatCompactNumber(video.shares)}
        </span>
      </button>
    </>
  );
}
