import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';
import {
  INITIAL_CREATORS,
  INITIAL_NOTIFICATIONS,
  INITIAL_VIDEOS,
} from './data/mockData';
import {
  ChatConversation,
  CommentItem,
  CreatorProfile,
  MainRoute,
  NotificationItem,
  StudioSection,
  ThemeMode,
  VideoPost,
} from './types/app';
import { LeftSidebar } from './components/LeftSidebar';
import { MobileNav } from './components/MobileNav';
import { ForYouFeed } from './components/ForYouFeed';
import { ExploreView } from './components/ExploreView';
import { FriendsView } from './components/FriendsView';
import { LiveView } from './components/LiveView';
import { MessagesDrawer, NotificationsDrawer } from './components/Drawers';
import { ProfileView } from './components/ProfileView';
import { CreatorProfileView } from './components/CreatorProfileView';
import { StudioSuite } from './components/StudioSuite';
import {
  EffectHousePage,
  GetAppPage,
  GetCoinsPage,
  HelpCenterPage,
  PromotePage,
  SellerShopPage,
  SettingsPage,
} from './components/ExtraPages';
import { FirstVisitInstallPrompt, OfflineIndicator } from './components/PWAInstallBanner';
import { ResolvedTikTokResult, TikTokLinkModal } from './components/TikTokLinkModal';
import {
  deleteMediaBlob,
  getMediaBlobInfo,
  getMediaBlobUrl,
  loadAppState,
  requestDurableStorage,
  sanitizeUserForStorage,
  saveAppState,
} from './utils/storage';

const SESSION_STORAGE_KEY = 'tiktok_studio_session_v1';
const MESSAGES_STORAGE_KEY = 'tiktok_studio_messages_v1';

const GUEST_USER: CreatorProfile = {
  id: 'guest',
  username: 'guest',
  displayName: 'Guest',
  bio: '',
  avatarBg: 'from-zinc-700 to-zinc-900',
  avatarInitials: 'G',
  followers: 0,
  following: 0,
  likes: 0,
  isFollowing: false,
};

function loadInitialSession(): { loggedIn: boolean; user: CreatorProfile } {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw || raw === 'logged_out') return { loggedIn: false, user: GUEST_USER };
    const parsed = JSON.parse(raw) as CreatorProfile;
    if (parsed && parsed.username) return { loggedIn: true, user: parsed };
  } catch {
    // fallback to guest
  }
  return { loggedIn: false, user: GUEST_USER };
}

function loadInitialConversations(loggedIn: boolean): ChatConversation[] {
  if (!loggedIn) return [];
  try {
    const raw = localStorage.getItem(MESSAGES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ChatConversation[];
    }
  } catch {
    // fallback to empty
  }
  return [];
}

const TIKTOK_FEED_REGIONS = [
  'PK', 'US', 'GB', 'AE', 'TR', 'SA', 'CA', 'DE', 'FR', 'IN', 'ID', 'BR', 'MY', 'EG', 'JP', 'KR',
] as const;
const SEEN_VIDEOS_STORAGE_KEY = 'asad_tiktok_seen_v1';

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadSeenVideoKeys(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_VIDEOS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((k): k is string => typeof k === 'string'));
    }
  } catch {
    // ignore
  }
  return new Set();
}

function persistSeenVideoKeys(keys: Set<string>) {
  try {
    const arr = Array.from(keys);
    const trimmed = arr.length > 800 ? arr.slice(arr.length - 800) : arr;
    localStorage.setItem(SEEN_VIDEOS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

function getVideoPriority(v: VideoPost): number {
  if (/^v\d{1,2}$/.test(v.id)) return 3;
  if (v.id.startsWith('tt-global-')) return 2;
  if (v.id.startsWith('tt-live-')) return 1;
  return 0; // User uploaded/imported/community posts first
}

function prioritizeVideos(list: VideoPost[], preserveLiveOrder = false): VideoPost[] {
  const seen = new Set<string>();
  const deduped: VideoPost[] = [];
  for (const item of list) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    deduped.push(item);
  }
  return deduped.sort((a, b) => {
    const pa = getVideoPriority(a);
    const pb = getVideoPriority(b);
    if (pa !== pb) return pa - pb;
    if (pa === 1 && preserveLiveOrder) return 0;
    return (b.createdTimestamp || 0) - (a.createdTimestamp || 0);
  });
}

const DEFAULT_PUBLIC_VIDEOS: VideoPost[] = prioritizeVideos(
  INITIAL_VIDEOS.filter((v) => v.authorId !== 'me').map((v) => ({
    ...v,
    isFollowingAuthor: false,
    isLiked: false,
    isBookmarked: false,
  }))
);

export default function App() {
  const initialSession = loadInitialSession();
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(initialSession.loggedIn);
  const [currentUser, setCurrentUser] = useState<CreatorProfile>(initialSession.user);
  const [isHydrated, setIsHydrated] = useState(false);

  const [route, setRoute] = useState<MainRoute>('foryou');
  const [studioSection, setStudioSection] = useState<StudioSection>('home');
  const [studioUploadKind, setStudioUploadKind] = useState<'videos' | 'photos'>('videos');
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'notifications' | 'messages'>('none');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [language, setLanguage] = useState('English (US)');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMuted, setIsMuted] = useState(true);

  const [creators, setCreators] = useState<CreatorProfile[]>(
    INITIAL_CREATORS.map((c) => ({ ...c, isFollowing: false }))
  );
  const [followersList, setFollowersList] = useState<CreatorProfile[]>([]);
  const [videos, setVideos] = useState<VideoPost[]>(DEFAULT_PUBLIC_VIDEOS);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS.map((n) => ({ ...n, isFollowingBack: false }))
  );
  const [conversations, setConversations] = useState<ChatConversation[]>(() =>
    loadInitialConversations(initialSession.loggedIn)
  );

  const [footerModalTopic, setFooterModalTopic] = useState<string | null>(null);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'connect' | 'lookup' | 'create'>('connect');
  const [linkedAccounts, setLinkedAccounts] = useState<CreatorProfile[]>(() =>
    initialSession.loggedIn ? [initialSession.user] : []
  );
  // Server-verified TikTok OAuth Bearer token held in memory only
  const [tiktokSessionToken, setTiktokSessionToken] = useState<string | null>(null);
  const [viewedCreator, setViewedCreator] = useState<CreatorProfile | null>(null);
  const [isLoadingFeed, setIsLoadingFeed] = useState<boolean>(true);
  const [isResolvingSearch, setIsResolvingSearch] = useState<boolean>(false);
  const loadedRegionsRef = useRef<Set<string>>(new Set());
  const loadingRegionsRef = useRef<Set<string>>(new Set());
  const seenKeysRef = useRef<Set<string>>(loadSeenVideoKeys());

  const isVideoAlreadySeen = (item: { id?: string; tiktokVideoId?: string }) => {
    const seen = seenKeysRef.current;
    if (item.id && seen.has(item.id)) return true;
    if (item.tiktokVideoId && seen.has(`vid:${item.tiktokVideoId}`)) return true;
    return false;
  };

  const handleMarkVideoViewed = useCallback((video: VideoPost) => {
    if (!video?.id) return;
    if (!video.id.startsWith('tt-live-')) return;
    let changed = false;
    if (!seenKeysRef.current.has(video.id)) {
      seenKeysRef.current.add(video.id);
      changed = true;
    }
    if (video.tiktokVideoId && !seenKeysRef.current.has(`vid:${video.tiktokVideoId}`)) {
      seenKeysRef.current.add(`vid:${video.tiktokVideoId}`);
      changed = true;
    }
    if (changed) {
      persistSeenVideoKeys(seenKeysRef.current);
    }
  }, []);

  const loadLiveTikTokFeed = useCallback(
    async (
      region: string,
      options?: { fresh?: boolean; prepend?: boolean; allowSeenFallback?: boolean }
    ): Promise<number> => {
      if (!options?.fresh && (loadedRegionsRef.current.has(region) || loadingRegionsRef.current.has(region))) {
        return 0;
      }
      if (loadingRegionsRef.current.has(region)) return 0;
      loadingRegionsRef.current.add(region);
      loadedRegionsRef.current.add(region);
      try {
        const res = await fetch(
          `/api/tiktok/feed?region=${encodeURIComponent(region)}${options?.fresh ? '&fresh=1' : ''}`
        );
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return 0;
        const data = (await res.json()) as { videos?: Partial<VideoPost>[] };
        if (!Array.isArray(data.videos) || data.videos.length === 0) return 0;

        const allNormalized: VideoPost[] = data.videos
          .filter((item) => item && item.id && item.videoUrl && item.authorUsername)
          .map((item) => ({
            id: String(item.id),
            authorId: String(item.authorId || `tt-handle-${String(item.authorUsername).toLowerCase()}`),
            authorUsername: String(item.authorUsername),
            authorName: String(item.authorName || item.authorUsername),
            authorAvatarBg: String(item.authorAvatarBg || 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]'),
            authorInitials: String(item.authorInitials || 'TT'),
            authorAvatarImage:
              typeof item.authorAvatarImage === 'string' ? item.authorAvatarImage : undefined,
            authorVerified: Boolean(item.authorVerified),
            caption: String(item.caption || 'Trending on TikTok'),
            hashtags: Array.isArray(item.hashtags) ? item.hashtags : ['tiktok', 'fyp'],
            musicTitle: String(item.musicTitle || 'Original Sound'),
            category: String(item.category || 'Daily Life'),
            durationSec: Number(item.durationSec) || 15,
            sceneTheme: 'neon_city',
            videoUrl: String(item.videoUrl),
            imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
            tiktokVideoId: typeof item.tiktokVideoId === 'string' ? item.tiktokVideoId : undefined,
            tiktokShareUrl: typeof item.tiktokShareUrl === 'string' ? item.tiktokShareUrl : undefined,
            views: Number(item.views) || 1000,
            likes: Number(item.likes) || 100,
            commentsCount: Number(item.commentsCount) || 10,
            bookmarks: Number(item.bookmarks) || 10,
            shares: Number(item.shares) || 5,
            isLiked: false,
            isBookmarked: false,
            isFollowingAuthor: false,
            privacy: 'Everyone',
            createdAt: String(item.createdAt || `TikTok ${region}`),
            createdTimestamp: Number(item.createdTimestamp) || Date.now(),
            comments: [],
          }));

        let unseen = allNormalized.filter((item) => !isVideoAlreadySeen(item));
        if (unseen.length === 0 && options?.allowSeenFallback) {
          unseen = allNormalized;
        }
        const shuffled = shuffleList(unseen);
        if (shuffled.length === 0) return 0;

        setVideos((prev) => {
          const freshById = new Map(shuffled.map((v) => [v.id, v]));
          const existingVideoIds = new Set(
            prev.map((v) => v.tiktokVideoId).filter((id): id is string => Boolean(id))
          );
          const updatedExisting = prev
            .filter((v) => !(options?.prepend && v.id.startsWith('tt-live-') && isVideoAlreadySeen(v)))
            .map((existing) => {
              const fresh = freshById.get(existing.id);
              if (!fresh) return existing;
              freshById.delete(existing.id);
              return {
                ...existing,
                videoUrl: fresh.videoUrl,
                imageUrl: fresh.imageUrl || existing.imageUrl,
                authorAvatarImage: fresh.authorAvatarImage || existing.authorAvatarImage,
                likes: fresh.likes,
                views: fresh.views,
                commentsCount: fresh.commentsCount,
                shares: fresh.shares,
              };
            });

          const brandNew = Array.from(freshById.values()).filter(
            (v) => !v.tiktokVideoId || !existingVideoIds.has(v.tiktokVideoId)
          );

          if (options?.prepend) {
            const nonLive = updatedExisting.filter((v) => !v.id.startsWith('tt-live-'));
            const olderLive = updatedExisting.filter((v) => v.id.startsWith('tt-live-'));
            return prioritizeVideos([...nonLive, ...brandNew, ...olderLive], true);
          }
          return prioritizeVideos([...updatedExisting, ...brandNew], true);
        });

        return shuffled.length;
      } catch {
        return 0;
      } finally {
        loadingRegionsRef.current.delete(region);
        setIsLoadingFeed(false);
      }
    },
    []
  );

  const handleLoadMoreTikToks = useCallback(async () => {
    const remaining = shuffleList(
      TIKTOK_FEED_REGIONS.filter((r) => !loadedRegionsRef.current.has(r))
    );
    const candidates =
      remaining.length > 0 ? remaining : shuffleList([...TIKTOK_FEED_REGIONS]);
    if (remaining.length === 0) {
      loadedRegionsRef.current.clear();
    }
    for (const region of candidates.slice(0, 3)) {
      const count = await loadLiveTikTokFeed(region, { fresh: true });
      if (count > 0) return;
    }
  }, [loadLiveTikTokFeed]);

  const handleRefreshForYou = useCallback(async () => {
    setIsLoadingFeed(true);
    let remaining = shuffleList(
      TIKTOK_FEED_REGIONS.filter((r) => !loadedRegionsRef.current.has(r))
    );
    if (remaining.length < 2) {
      loadedRegionsRef.current.clear();
      remaining = shuffleList([...TIKTOK_FEED_REGIONS]);
    }
    const [r1, r2] = remaining;
    const count1 = r1 ? await loadLiveTikTokFeed(r1, { fresh: true, prepend: true }) : 0;
    const count2 = r2 ? await loadLiveTikTokFeed(r2, { fresh: true, prepend: true }) : 0;
    if (count1 === 0 && count2 === 0 && remaining[2]) {
      // If user already watched hundreds of clips across regions, fetch fresh fallback batch
      await loadLiveTikTokFeed(remaining[2], { fresh: true, prepend: true, allowSeenFallback: true });
    }
    setIsLoadingFeed(false);
  }, [loadLiveTikTokFeed]);

  const handleVideoFailed = useCallback(
    (videoId: string) => {
      setVideos((prev) => {
        const next = prev.filter((v) => v.id !== videoId);
        if (next.length < 4) {
          void handleLoadMoreTikToks();
        }
        return next;
      });
    },
    [handleLoadMoreTikToks]
  );

  // Hydrate persisted app state + uploaded video/photo/avatar blobs from IndexedDB on boot
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      try {
        const saved = await loadAppState();
        if (cancelled) return;

        if (saved) {
          const sessionRaw = localStorage.getItem(SESSION_STORAGE_KEY);
          const explicitlyLoggedOut = sessionRaw === 'logged_out';

          let hydratedUser: CreatorProfile | null = null;
          if (!explicitlyLoggedOut && saved.isLoggedIn && saved.currentUser?.username) {
            hydratedUser = saved.currentUser;
            if (hydratedUser.avatarBlobRef) {
              const avatarUrl = await getMediaBlobUrl(hydratedUser.avatarBlobRef);
              if (avatarUrl) {
                hydratedUser = { ...hydratedUser, avatarImage: avatarUrl };
              }
            }
            if (!cancelled) {
              setIsLoggedIn(true);
              setCurrentUser(hydratedUser);
            }
          }

          if (Array.isArray(saved.linkedAccounts)) {
            const hydratedLinked = await Promise.all(
              saved.linkedAccounts.map(async (acc) => {
                if (acc.avatarBlobRef) {
                  const avatarUrl = await getMediaBlobUrl(acc.avatarBlobRef);
                  if (avatarUrl) return { ...acc, avatarImage: avatarUrl };
                }
                return acc;
              })
            );
            if (!cancelled) {
              setLinkedAccounts(hydratedLinked);
            }
          } else if (hydratedUser && !cancelled) {
            setLinkedAccounts([hydratedUser]);
          }

          if (Array.isArray(saved.creators) && saved.creators.length > 0) {
            setCreators(saved.creators);
          }
          if (Array.isArray(saved.followersList)) {
            setFollowersList(saved.followersList);
          }
          if (Array.isArray(saved.comments)) {
            setComments(saved.comments);
          }
          if (Array.isArray(saved.notifications)) {
            setNotifications(saved.notifications);
          }
          if (Array.isArray(saved.conversations) && !explicitlyLoggedOut) {
            setConversations(saved.conversations);
          }
          if (saved.themeMode) setThemeMode(saved.themeMode);
          if (saved.language) setLanguage(saved.language);

          if (Array.isArray(saved.videos) && saved.videos.length > 0) {
            const rehydratedVideos = await Promise.all(
              saved.videos.map(async (v) => {
                if (!v.blobRef) return v;
                const info = await getMediaBlobInfo(v.blobRef);
                if (!info) return v;
                const isImg =
                  v.mediaKind === 'image' ||
                  (!v.mediaKind && info.mimeType.startsWith('image/'));
                if (isImg) {
                  return { ...v, imageUrl: info.url };
                }
                return { ...v, videoUrl: info.url };
              })
            );
            const cleanedSaved = rehydratedVideos.filter((v) => {
              if (/^v\d{1,2}$/.test(v.id)) return false;
              if (v.id.startsWith('tt-global-')) return false;
              if (v.id.startsWith('tt-live-')) return false;
              return true;
            });
            const savedIds = new Set(cleanedSaved.map((v) => v.id));
            const newPublicDefaults = DEFAULT_PUBLIC_VIDEOS.filter((v) => !savedIds.has(v.id));
            if (!cancelled) {
              setVideos(prioritizeVideos([...cleanedSaved, ...newPublicDefaults], true));
            }
          }
        } else if (initialSession.loggedIn && initialSession.user.avatarBlobRef) {
          const avatarUrl = await getMediaBlobUrl(initialSession.user.avatarBlobRef);
          if (avatarUrl && !cancelled) {
            setCurrentUser((u) => ({ ...u, avatarImage: avatarUrl }));
          }
        }
      } finally {
        if (!cancelled) {
          setIsHydrated(true);
        }
      }
    };

    const loadCommunityPosts = async () => {
      try {
        const res = await fetch('/api/community/posts');
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return;
        const data = (await res.json()) as { posts?: Partial<VideoPost>[] };
        if (cancelled || !Array.isArray(data.posts) || data.posts.length === 0) return;
        const normalized: VideoPost[] = data.posts
          .filter((p) => p && p.id && p.caption && p.authorUsername)
          .map((p) => ({
            id: String(p.id),
            authorId: String(p.authorId || `u-${p.authorUsername}`),
            authorUsername: String(p.authorUsername),
            authorName: String(p.authorName || p.authorUsername),
            authorAvatarBg: String(p.authorAvatarBg || 'from-[#FE2C55] to-indigo-700'),
            authorInitials: String(p.authorInitials || 'TT'),
            authorVerified: Boolean(p.authorVerified),
            caption: String(p.caption),
            hashtags: Array.isArray(p.hashtags) ? p.hashtags : ['fyp'],
            musicTitle: String(p.musicTitle || 'Original Sound'),
            category: String(p.category || 'Daily Life'),
            durationSec: Number(p.durationSec) || 15,
            sceneTheme: (p.sceneTheme as VideoPost['sceneTheme']) || 'neon_city',
            imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : undefined,
            tiktokVideoId: typeof p.tiktokVideoId === 'string' ? p.tiktokVideoId : undefined,
            tiktokShareUrl: typeof p.tiktokShareUrl === 'string' ? p.tiktokShareUrl : undefined,
            views: 1,
            likes: 0,
            commentsCount: 0,
            bookmarks: 0,
            shares: 0,
            isLiked: false,
            isBookmarked: false,
            isFollowingAuthor: false,
            privacy: 'Everyone',
            createdAt: String(p.createdAt || 'Community'),
            createdTimestamp: Number(p.createdTimestamp) || Date.now(),
            comments: [],
          }));
        setVideos((prev) => {
          const existingIds = new Set(prev.map((v) => v.id));
          const fresh = normalized.filter((v) => !existingIds.has(v.id));
          return fresh.length > 0 ? [...fresh, ...prev] : prev;
        });
      } catch {
        // ignore if offline or static host
      }
    };

    void requestDurableStorage();
    void hydrate();
    void loadCommunityPosts();
    const bootRegions = shuffleList([...TIKTOK_FEED_REGIONS]);
    void (async () => {
      const c1 = await loadLiveTikTokFeed(bootRegions[0], { fresh: true });
      const c2 = await loadLiveTikTokFeed(bootRegions[1], { fresh: true });
      if (c1 === 0 && c2 === 0 && bootRegions[2]) {
        await loadLiveTikTokFeed(bootRegions[2], { fresh: true, allowSeenFallback: true });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadLiveTikTokFeed]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else if (themeMode === 'light') {
      root.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    }
  }, [themeMode]);

  // Persist session changes only after hydration so initial mount never clobbers stored state
  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (isLoggedIn) {
        localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify(sanitizeUserForStorage(currentUser))
        );
      } else if (localStorage.getItem(SESSION_STORAGE_KEY) === 'logged_out') {
        localStorage.setItem(SESSION_STORAGE_KEY, 'logged_out');
      }
    } catch {
      // ignore storage errors
    }
  }, [isHydrated, isLoggedIn, currentUser]);

  // Persist conversations changes only after hydration
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // ignore storage errors
    }
  }, [isHydrated, conversations]);

  // Persist full app snapshot (videos, posts, drafts, likes, comments, creators, settings) to IndexedDB
  useEffect(() => {
    if (!isHydrated) return;
    void saveAppState({
      isLoggedIn,
      currentUser,
      linkedAccounts,
      creators,
      followersList,
      videos: videos.filter((v) => !v.id.startsWith('tt-live-')),
      comments,
      notifications,
      conversations,
      themeMode,
      language,
      savedAt: Date.now(),
    });
  }, [
    isHydrated,
    isLoggedIn,
    currentUser,
    linkedAccounts,
    creators,
    followersList,
    videos,
    comments,
    notifications,
    conversations,
    themeMode,
    language,
  ]);

  const handleNavigate = (
    nextRoute: MainRoute,
    nextStudioTab?: StudioSection,
    uploadKind?: 'videos' | 'photos'
  ) => {
    if (
      !isLoggedIn &&
      (nextRoute === 'studio' ||
        nextRoute === 'settings' ||
        nextRoute === 'promote')
    ) {
      setAuthModalOpen(true);
      return;
    }
    setRoute(nextRoute);
    if (nextStudioTab) setStudioSection(nextStudioTab);
    if (uploadKind) setStudioUploadKind(uploadKind);
    setActiveDrawer('none');
  };

  const handleToggleDrawer = (drawer: 'notifications' | 'messages') => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    setActiveDrawer((prev) => (prev === drawer ? 'none' : drawer));
  };

  const handleToggleLike = (videoId: string) => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? {
              ...v,
              isLiked: !v.isLiked,
              likes: v.isLiked ? Math.max(0, v.likes - 1) : v.likes + 1,
            }
          : v
      )
    );
  };

  const handleToggleBookmark = (videoId: string) => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? {
              ...v,
              isBookmarked: !v.isBookmarked,
              bookmarks: v.isBookmarked ? Math.max(0, v.bookmarks - 1) : v.bookmarks + 1,
            }
          : v
      )
    );
  };

  const handleToggleFollow = (authorId: string) => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    const lower = authorId.toLowerCase();
    const targetCreator = creators.find(
      (c) => c.id === authorId || c.username.toLowerCase() === lower
    );
    const targetFollower = followersList.find(
      (f) => f.id === authorId || f.username.toLowerCase() === lower
    );
    const targetVideo = videos.find(
      (v) => v.authorId === authorId || v.authorUsername.toLowerCase() === lower
    );

    const currentStatus = targetCreator
      ? targetCreator.isFollowing
      : targetFollower
      ? targetFollower.isFollowing
      : targetVideo
      ? targetVideo.isFollowingAuthor
      : false;
    const nextFollow = !currentStatus;

    setCreators((prev) =>
      prev.map((c) =>
        c.id === authorId || c.username.toLowerCase() === lower
          ? { ...c, isFollowing: nextFollow }
          : c
      )
    );
    setFollowersList((prev) =>
      prev.map((f) =>
        f.id === authorId || f.username.toLowerCase() === lower
          ? { ...f, isFollowing: nextFollow }
          : f
      )
    );
    setVideos((prev) =>
      prev.map((v) =>
        v.authorId === authorId || v.authorUsername.toLowerCase() === lower
          ? { ...v, isFollowingAuthor: nextFollow }
          : v
      )
    );
    setNotifications((prev) =>
      prev.map((n) =>
        n.username.toLowerCase() === lower ? { ...n, isFollowingBack: nextFollow } : n
      )
    );
    setViewedCreator((prev) =>
      prev && (prev.id === authorId || prev.username.toLowerCase() === lower)
        ? { ...prev, isFollowing: nextFollow }
        : prev
    );
    setCurrentUser((u) => ({
      ...u,
      following: Math.max(0, u.following + (nextFollow ? 1 : -1)),
    }));
  };

  const handleAddComment = (videoId: string, text: string) => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    const targetVideo = videos.find((v) => v.id === videoId);
    if (!targetVideo) return;
    const newComment: CommentItem = {
      id: `cm-${Date.now()}`,
      postId: videoId,
      postTitle: targetVideo.caption,
      postScene: targetVideo.sceneTheme,
      username: currentUser.username,
      displayName: currentUser.displayName,
      avatarBg: currentUser.avatarBg,
      avatarInitials: currentUser.avatarInitials,
      text,
      timeAgo: 'Just now',
      dateISO: new Date().toISOString().slice(0, 10),
      likes: 0,
      liked: false,
      isFollower: true,
      followerCount: currentUser.followers,
    };

    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? {
              ...v,
              commentsCount: v.commentsCount + 1,
              comments: [newComment, ...v.comments],
            }
          : v
      )
    );
    setComments((prev) => [newComment, ...prev]);
  };

  const handleShareVideo = (videoId: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, shares: v.shares + 1 } : v))
    );
  };

  const syncPublicPostToServer = (post: VideoPost) => {
    if (post.isDraft || post.privacy !== 'Everyone') return;
    void fetch('/api/community/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: post.id,
        authorId: post.authorId,
        authorUsername: post.authorUsername,
        authorName: post.authorName,
        authorAvatarBg: post.authorAvatarBg,
        authorInitials: post.authorInitials,
        authorVerified: post.authorVerified,
        caption: post.caption,
        hashtags: post.hashtags,
        musicTitle: post.musicTitle,
        category: post.category,
        durationSec: post.durationSec,
        sceneTheme: post.sceneTheme,
        imageUrl: post.imageUrl?.startsWith('https://') ? post.imageUrl : undefined,
        tiktokVideoId: post.tiktokVideoId,
        tiktokShareUrl: post.tiktokShareUrl,
        createdAt: post.createdAt,
        createdTimestamp: post.createdTimestamp,
      }),
    }).catch(() => {});
  };

  const handlePublishPost = (
    newPostData: Omit<VideoPost, 'id' | 'createdTimestamp' | 'comments'>
  ) => {
    const newPost: VideoPost = {
      ...newPostData,
      id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdTimestamp: Date.now(),
      comments: [],
    };
    setVideos((prev) => [newPost, ...prev]);
    syncPublicPostToServer(newPost);
  };

  const handlePublishBatchPosts = (
    postsData: Omit<VideoPost, 'id' | 'createdTimestamp' | 'comments'>[]
  ) => {
    const baseTs = Date.now();
    const created: VideoPost[] = postsData.map((p, idx) => ({
      ...p,
      id: `v-${baseTs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      createdTimestamp: baseTs + postsData.length - idx,
      comments: [],
    }));
    setVideos((prev) => [...created, ...prev]);
    created.forEach(syncPublicPostToServer);
  };

  const handleSendMessage = (convId: string, text: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              unread: 0,
              messages: [
                ...c.messages,
                {
                  id: `m-${Date.now()}`,
                  sender: 'me',
                  text,
                  time: 'Just now',
                },
              ],
            }
          : c
      )
    );
  };

  const handleMarkConversationRead = (convId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId && c.unread > 0 ? { ...c, unread: 0 } : c))
    );
  };

  const handleShareToRecipient = (
    recipient: { id: string; username: string; displayName: string; avatarBg: string; avatarInitials: string },
    video: VideoPost,
    note: string
  ) => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    const text = note
      ? `${note} — Shared video: "${video.caption}"`
      : `Shared video: "${video.caption}"`;
    const newMsg = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'me' as const,
      text,
      time: 'Just now',
    };

    setConversations((prev) => {
      const existing = prev.find(
        (c) => c.username.toLowerCase() === recipient.username.toLowerCase()
      );
      if (existing) {
        return prev.map((c) =>
          c.id === existing.id
            ? { ...c, unread: 0, lastActive: 'Just now', messages: [...c.messages, newMsg] }
            : c
        );
      }
      const created: ChatConversation = {
        id: `conv-${Date.now()}-${recipient.id}`,
        username: recipient.username,
        displayName: recipient.displayName,
        avatarBg: recipient.avatarBg,
        avatarInitials: recipient.avatarInitials,
        lastActive: 'Just now',
        unread: 0,
        messages: [newMsg],
      };
      return [created, ...prev];
    });
  };

  const upsertLinkedAccount = (account: CreatorProfile) => {
    setLinkedAccounts((prev) => {
      const idx = prev.findIndex(
        (a) =>
          a.id === account.id ||
          a.username.toLowerCase() === account.username.toLowerCase()
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = account;
        return next;
      }
      return [account, ...prev];
    });
  };

  // Logout deletes current account ID, its personal posts, comments, media blobs, and all messages
  const handleConfirmLogoutDelete = () => {
    setLogoutModalOpen(false);
    setActiveDrawer('none');
    setIsLoggedIn(false);

    if (tiktokSessionToken) {
      void fetch('/api/tiktok/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tiktokSessionToken}` },
      }).catch(() => {});
      setTiktokSessionToken(null);
    }

    if (currentUser.avatarBlobRef) {
      void deleteMediaBlob(currentUser.avatarBlobRef);
    }

    const isCurrentUsersPost = (v: VideoPost) =>
      v.authorId === currentUser.id ||
      (currentUser.id === 'me' && v.authorId === 'me') ||
      v.authorUsername.toLowerCase() === currentUser.username.toLowerCase();

    videos
      .filter((v) => isCurrentUsersPost(v) && v.blobRef)
      .forEach((v) => {
        if (v.blobRef) void deleteMediaBlob(v.blobRef);
      });

    setLinkedAccounts((prev) =>
      prev.filter(
        (a) =>
          a.id !== currentUser.id &&
          a.username.toLowerCase() !== currentUser.username.toLowerCase()
      )
    );
    setCurrentUser(GUEST_USER);
    setCreators(INITIAL_CREATORS.map((c) => ({ ...c, isFollowing: false })));
    setFollowersList([]);
    setConversations([]);
    setComments([]);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, 'logged_out');
      localStorage.setItem(MESSAGES_STORAGE_KEY, '[]');
      localStorage.removeItem('tiktok_profile_collections_v1');
    } catch {
      // ignore storage errors
    }
    setVideos((prev) =>
      prev
        .filter((v) => !isCurrentUsersPost(v))
        .map((v) => ({
          ...v,
          isFollowingAuthor: false,
          isLiked: false,
          isBookmarked: false,
        }))
    );
    setNotifications(
      INITIAL_NOTIFICATIONS.map((n) => ({ ...n, isFollowingBack: false }))
    );
    setRoute('foryou');
    setAuthModalTab('connect');
    setAuthModalOpen(true);
  };

  const handleOpenLinkModal = (tab: 'connect' | 'lookup' | 'create' = 'connect') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleSwitchAccount = (account: CreatorProfile) => {
    setCurrentUser(account);
    setIsLoggedIn(true);
    setAuthModalOpen(false);
    setRoute('profile');
  };

  const handleRemoveLinkedAccount = (accountId: string) => {
    setLinkedAccounts((prev) => prev.filter((a) => a.id !== accountId));
  };

  const handleCreateLocalAccount = (freshUser: CreatorProfile) => {
    upsertLinkedAccount(freshUser);
    setCurrentUser(freshUser);
    setIsLoggedIn(true);
    setAuthModalOpen(false);
    setRoute('profile');
  };

  const handleTikTokOAuthSuccess = ({
    sessionToken,
    profile,
    videos: importedVideos,
  }: {
    sessionToken: string;
    profile: CreatorProfile;
    videos: VideoPost[];
  }) => {
    setTiktokSessionToken(sessionToken);
    upsertLinkedAccount(profile);
    setCurrentUser(profile);
    setIsLoggedIn(true);
    if (importedVideos.length > 0) {
      setVideos((prev) => {
        const existingIds = new Set(prev.map((v) => v.id));
        const fresh = importedVideos.filter((v) => !existingIds.has(v.id));
        return [...fresh, ...prev];
      });
    }
    setAuthModalOpen(false);
    setRoute('profile');
  };

  const handleOpenResolvedProfile = (resolved: ResolvedTikTokResult) => {
    const cleanHandle = resolved.username.replace(/^@+/, '').toLowerCase();
    const existing = linkedAccounts.find(
      (a) => a.username.toLowerCase() === cleanHandle
    );
    const targetAccount: CreatorProfile = existing || {
      id: `tt-handle-${cleanHandle}`,
      username: cleanHandle,
      displayName: resolved.displayName || cleanHandle,
      bio: `TikTok ID (@${cleanHandle}) opened on Asad TikTok`,
      avatarBg: 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]',
      avatarInitials: cleanHandle.slice(0, 2).toUpperCase() || 'TT',
      avatarImage: resolved.thumbnailUrl,
      verified: false,
      followers: 0,
      following: 0,
      likes: 0,
      isFollowing: false,
      tiktokLinked: true,
      tiktokProfileUrl: resolved.profileUrl,
    };
    upsertLinkedAccount(targetAccount);
    setCurrentUser(targetAccount);
    setIsLoggedIn(true);
    setAuthModalOpen(false);
    setRoute('profile');
  };

  const handleImportResolvedVideo = (resolved: ResolvedTikTokResult) => {
    const cleanHandle = resolved.username.replace(/^@+/, '').toLowerCase();
    const newPost: VideoPost = {
      id: resolved.tiktokVideoId
        ? `tt-${resolved.tiktokVideoId}`
        : `tt-link-${Date.now()}`,
      authorId: `tt-handle-${cleanHandle}`,
      authorUsername: cleanHandle,
      authorName: resolved.displayName || cleanHandle,
      authorAvatarBg: 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]',
      authorInitials: cleanHandle.slice(0, 2).toUpperCase() || 'TT',
      authorAvatarImage: resolved.authorAvatarImage,
      caption: resolved.caption || `TikTok video from @${cleanHandle}`,
      hashtags: ['tiktok'],
      musicTitle: `Original Sound - ${resolved.displayName || cleanHandle}`,
      category: 'Daily Life',
      durationSec: resolved.durationSec || 15,
      sceneTheme: 'neon_city',
      videoUrl: resolved.videoUrl,
      audioUrl: resolved.audioUrl,
      slideshowImages: resolved.slideshowImages,
      imageUrl: resolved.thumbnailUrl,
      tiktokVideoId: resolved.tiktokVideoId,
      tiktokShareUrl: resolved.shareUrl || resolved.profileUrl,
      views: 1,
      likes: 0,
      commentsCount: 0,
      bookmarks: 0,
      shares: 0,
      isLiked: false,
      isBookmarked: false,
      isFollowingAuthor: false,
      privacy: 'Everyone',
      createdAt: 'Just now',
      createdTimestamp: Date.now(),
      comments: [],
    };
    setVideos((prev) => {
      const filtered = prev.filter((v) => v.id !== newPost.id);
      return [newPost, ...filtered];
    });
    syncPublicPostToServer(newPost);
    setAuthModalOpen(false);
    setRoute('foryou');
  };

  const handleQuickImportTikTokFromExplore = async (rawInput: string) => {
    let resolved: ResolvedTikTokResult | null = null;
    try {
      const res = await fetch('/api/tiktok/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: rawInput }),
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = (await res.json()) as ResolvedTikTokResult & { error?: string };
        if (!res.ok) throw new Error(data.error || 'Could not load that TikTok link.');
        resolved = data;
      }
    } catch (err) {
      if (err instanceof Error && err.message !== 'Failed to fetch') throw err;
    }

    if (!resolved) {
      if (/^https?:\/\//i.test(rawInput)) {
        const parsed = new URL(rawInput);
        const videoId = parsed.pathname.match(/\/video\/(\d{8,25})/)?.[1];
        const username = parsed.pathname.match(/\/@([a-zA-Z0-9_.]{2,32})/)?.[1] || 'tiktok_creator';
        resolved = {
          kind: videoId ? 'video' : 'profile',
          username,
          displayName: `@${username}`,
          profileUrl: `https://www.tiktok.com/@${username}`,
          caption: videoId ? `TikTok video from @${username}` : `@${username} on TikTok`,
          tiktokVideoId: videoId,
          shareUrl: rawInput,
        };
      } else {
        const cleaned = rawInput.replace(/^@+/, '').replace(/\s+/g, '');
        if (!/^[a-zA-Z0-9_.]{2,32}$/.test(cleaned)) {
          throw new Error('Enter a valid TikTok @username or tiktok.com link.');
        }
        resolved = {
          kind: 'profile',
          username: cleaned,
          displayName: `@${cleaned}`,
          profileUrl: `https://www.tiktok.com/@${cleaned}`,
        };
      }
    }

    if (resolved.kind === 'video') {
      handleImportResolvedVideo(resolved);
    } else {
      const cleanHandle = resolved.username.replace(/^@+/, '').toLowerCase();
      const matchedCreator =
        creators.find((c) => c.username.toLowerCase() === cleanHandle) ||
        linkedAccounts.find((a) => a.username.toLowerCase() === cleanHandle);
      const matchedVideo = videos.find(
        (v) => v.authorUsername.toLowerCase() === cleanHandle
      );
      setViewedCreator(
        matchedCreator || {
          id: matchedVideo?.authorId || `tt-handle-${cleanHandle}`,
          username: cleanHandle,
          displayName: matchedVideo?.authorName || resolved.displayName || `@${cleanHandle}`,
          bio: `TikTok ID (@${cleanHandle}) on Asad TikTok`,
          avatarBg: matchedVideo?.authorAvatarBg || 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]',
          avatarInitials:
            matchedVideo?.authorInitials || cleanHandle.slice(0, 2).toUpperCase() || 'TT',
          avatarImage: matchedVideo?.authorAvatarImage || resolved.thumbnailUrl,
          verified: matchedVideo?.authorVerified || false,
          followers: 0,
          following: 0,
          likes: 0,
          isFollowing: matchedVideo?.isFollowingAuthor || false,
          tiktokLinked: true,
          tiktokProfileUrl: resolved.profileUrl,
        }
      );
      setRoute('creator');
    }
  };

  const handleOpenCreatorFromVideo = (video: VideoPost) => {
    const lower = video.authorUsername.toLowerCase();
    if (isLoggedIn && lower === currentUser.username.toLowerCase()) {
      setRoute('profile');
      return;
    }
    const existing = creators.find(
      (c) => c.id === video.authorId || c.username.toLowerCase() === lower
    );
    setViewedCreator(
      existing || {
        id: video.authorId,
        username: video.authorUsername,
        displayName: video.authorName || video.authorUsername,
        bio: `TikTok creator @${video.authorUsername}`,
        avatarBg: video.authorAvatarBg || 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]',
        avatarInitials: video.authorInitials || video.authorUsername.slice(0, 2).toUpperCase(),
        avatarImage: video.authorAvatarImage,
        verified: video.authorVerified,
        followers: 0,
        following: 0,
        likes: video.likes || 0,
        isFollowing: video.isFollowingAuthor,
        tiktokLinked: true,
        tiktokProfileUrl: `https://www.tiktok.com/@${video.authorUsername}`,
      }
    );
    setRoute('creator');
  };

  const handleSearchSubmit = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;
    setSearchQuery(trimmed);

    if (/^https?:\/\//i.test(trimmed)) {
      setIsResolvingSearch(true);
      try {
        await handleQuickImportTikTokFromExplore(trimmed);
      } catch {
        setRoute('explore');
      } finally {
        setIsResolvingSearch(false);
      }
      return;
    }

    const qLower = trimmed.replace(/^@+/, '').toLowerCase();
    const matchedCreator =
      creators.find(
        (c) =>
          c.username.toLowerCase() === qLower ||
          c.displayName.toLowerCase() === trimmed.toLowerCase()
      ) ||
      linkedAccounts.find(
        (a) =>
          a.username.toLowerCase() === qLower ||
          a.displayName.toLowerCase() === trimmed.toLowerCase()
      );
    const matchedVideo = videos.find(
      (v) =>
        v.authorUsername.toLowerCase() === qLower ||
        v.authorName.toLowerCase() === trimmed.toLowerCase()
    );

    if (matchedCreator || matchedVideo) {
      setViewedCreator(
        matchedCreator || {
          id: matchedVideo!.authorId,
          username: matchedVideo!.authorUsername,
          displayName: matchedVideo!.authorName,
          bio: `TikTok creator @${matchedVideo!.authorUsername}`,
          avatarBg: matchedVideo!.authorAvatarBg,
          avatarInitials: matchedVideo!.authorInitials,
          avatarImage: matchedVideo!.authorAvatarImage,
          verified: matchedVideo!.authorVerified,
          followers: 0,
          following: 0,
          likes: matchedVideo!.likes || 0,
          isFollowing: matchedVideo!.isFollowingAuthor,
          tiktokLinked: true,
          tiktokProfileUrl: `https://www.tiktok.com/@${matchedVideo!.authorUsername}`,
        }
      );
      setRoute('creator');
      return;
    }

    const cleanHandle = qLower.replace(/\s+/g, '');
    if (/^[a-z0-9_.]{2,32}$/i.test(cleanHandle)) {
      setIsResolvingSearch(true);
      try {
        await handleQuickImportTikTokFromExplore(`@${cleanHandle}`);
      } catch {
        setViewedCreator({
          id: `tt-handle-${cleanHandle}`,
          username: cleanHandle,
          displayName: `@${cleanHandle}`,
          bio: `TikTok ID (@${cleanHandle}) on Asad TikTok`,
          avatarBg: 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]',
          avatarInitials: cleanHandle.slice(0, 2).toUpperCase() || 'TT',
          followers: 0,
          following: 0,
          likes: 0,
          isFollowing: false,
          tiktokLinked: true,
          tiktokProfileUrl: `https://www.tiktok.com/@${cleanHandle}`,
        });
        setRoute('creator');
      } finally {
        setIsResolvingSearch(false);
      }
      return;
    }

    setRoute('explore');
  };

  const followedCreators = creators.filter((c) => c.isFollowing);
  const followingFeedVideos = videos.filter(
    (v) =>
      !v.isDraft &&
      (v.isFollowingAuthor ||
        followedCreators.some((c) => c.id === v.authorId || c.username.toLowerCase() === v.authorUsername.toLowerCase()))
  );
  const feedVideos = videos.filter((v) => !v.isDraft);
  const unreadMessages = isLoggedIn ? conversations.reduce((acc, c) => acc + c.unread, 0) : 0;

  // Full-page standalone portals (Studio, Settings, Promote, Effect House, Help, Coins, Get App, Shop)
  if (route === 'studio' && isLoggedIn) {
    return (
      <StudioSuite
        activeSection={studioSection}
        initialUploadTab={studioUploadKind}
        onSelectSection={setStudioSection}
        onBackToApp={() => handleNavigate('foryou')}
        currentUser={currentUser}
        posts={videos}
        comments={comments}
        onPublishPost={handlePublishPost}
        onPublishBatchPosts={handlePublishBatchPosts}
        onDeletePost={(id) => {
          const target = videos.find((v) => v.id === id);
          if (target?.blobRef) void deleteMediaBlob(target.blobRef);
          setVideos((prev) => prev.filter((v) => v.id !== id));
        }}
        onTogglePinPost={(id) =>
          setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, isPinned: !v.isPinned } : v)))
        }
        onChangePrivacy={(id, privacy) =>
          setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, privacy } : v)))
        }
        onToggleCommentLike={(cid) =>
          setComments((prev) =>
            prev.map((c) =>
              c.id === cid
                ? { ...c, liked: !c.liked, likes: c.liked ? c.likes - 1 : c.likes + 1 }
                : c
            )
          )
        }
        onDeleteComment={(cid) => setComments((prev) => prev.filter((c) => c.id !== cid))}
        onReplyComment={(cid, text) =>
          setComments((prev) =>
            prev.map((c) =>
              c.id === cid
                ? {
                    ...c,
                    replies: [
                      ...(c.replies || []),
                      { id: String(Date.now()), username: currentUser.username, text, timeAgo: 'Just now' },
                    ],
                  }
                : c
            )
          )
        }
      />
    );
  }

  if (route === 'settings' && isLoggedIn) {
    return (
      <>
        <SettingsPage
          onBack={() => handleNavigate('profile')}
          currentUser={currentUser}
          onOpenUpload={() => handleNavigate('studio', 'upload')}
          onDeleteAccount={() => setLogoutModalOpen(true)}
        />
        {logoutModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1B1E] p-6 text-center space-y-4 border border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-lg">Log out &amp; delete current ID?</h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Logging out will delete your account (@{currentUser.username}), uploaded posts, and messages. You will need to create a new ID to sign in again.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setLogoutModalOpen(false)}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLogoutDelete}
                  className="h-10 rounded-lg bg-[#FE2C55] text-white text-sm font-semibold"
                >
                  Log out
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
  if (route === 'promote' && isLoggedIn) {
    return (
      <PromotePage
        onBack={() => handleNavigate('profile')}
        posts={feedVideos}
        currentUser={currentUser}
      />
    );
  }
  if (route === 'effects') return <EffectHousePage onBack={() => handleNavigate('profile')} />;
  if (route === 'help') return <HelpCenterPage onBack={() => handleNavigate('profile')} />;
  if (route === 'coins') return <GetCoinsPage onBack={() => handleNavigate('foryou')} />;
  if (route === 'getapp') return <GetAppPage onBack={() => handleNavigate('foryou')} />;
  if (route === 'shop') return <SellerShopPage onBack={() => handleNavigate('profile')} />;

  // Standard App Shell with Left Sidebar (Desktop) & Top/Bottom Nav (Mobile)
  const isFeedRoute = route === 'foryou' || route === 'following';
  return (
    <div
      className={`${
        isFeedRoute ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } w-full flex bg-white dark:bg-black text-zinc-900 dark:text-white`}
    >
      <LeftSidebar
        isLoggedIn={isLoggedIn}
        onOpenAuthModal={() => handleOpenLinkModal('connect')}
        onOpenLinkModal={() => handleOpenLinkModal('connect')}
        activeRoute={route}
        onNavigate={handleNavigate}
        activeDrawer={activeDrawer}
        onToggleDrawer={handleToggleDrawer}
        currentUser={currentUser}
        followedCreators={followedCreators}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onRefreshForYou={handleRefreshForYou}
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        language={language}
        onLanguageChange={setLanguage}
        unreadMessages={unreadMessages}
        onOpenFooterModal={(topic) => setFooterModalTopic(topic)}
        onOpenLogoutModal={() => setLogoutModalOpen(true)}
      />

      <MobileNav
        isLoggedIn={isLoggedIn}
        onOpenAuthModal={() => handleOpenLinkModal('connect')}
        onOpenLinkModal={() => handleOpenLinkModal('connect')}
        onOpenLogoutModal={() => setLogoutModalOpen(true)}
        activeRoute={route}
        onNavigate={handleNavigate}
        activeDrawer={activeDrawer}
        onToggleDrawer={handleToggleDrawer}
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        unreadMessages={unreadMessages}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onRefreshForYou={handleRefreshForYou}
      />

      <NotificationsDrawer
        open={activeDrawer === 'notifications'}
        notifications={notifications}
        unreadMessages={unreadMessages}
        onOpenMessages={() => setActiveDrawer('messages')}
        onClose={() => setActiveDrawer('none')}
        onToggleFollowBack={(id) => {
          const notif = notifications.find((n) => n.id === id);
          if (notif) {
            handleToggleFollow(notif.username);
          }
        }}
        onSelectPost={() => {
          setActiveDrawer('none');
          handleNavigate('foryou');
        }}
      />

      <MessagesDrawer
        open={activeDrawer === 'messages'}
        conversations={conversations}
        onClose={() => setActiveDrawer('none')}
        onSendMessage={handleSendMessage}
        onMarkAsRead={handleMarkConversationRead}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        {route === 'foryou' && (
          <ForYouFeed
            videos={feedVideos}
            creators={creators}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onToggleFollow={handleToggleFollow}
            onAddComment={handleAddComment}
            onShareVideo={handleShareVideo}
            onShareToRecipient={handleShareToRecipient}
            onOpenAuthorProfile={handleOpenCreatorFromVideo}
            onLoadMore={handleLoadMoreTikToks}
            onVideoFailed={handleVideoFailed}
            onVideoViewed={handleMarkVideoViewed}
            isLoadingFeed={isLoadingFeed}
            onRefreshFeed={handleRefreshForYou}
          />
        )}

        {route === 'following' && (
          <ForYouFeed
            videos={followingFeedVideos}
            creators={creators}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onToggleFollow={handleToggleFollow}
            onAddComment={handleAddComment}
            onShareVideo={handleShareVideo}
            onShareToRecipient={handleShareToRecipient}
            onOpenAuthorProfile={handleOpenCreatorFromVideo}
            onVideoFailed={handleVideoFailed}
          />
        )}

        {route === 'explore' && (
          <ExploreView
            videos={feedVideos}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onToggleFollow={handleToggleFollow}
            onAddComment={handleAddComment}
            onShareVideo={handleShareVideo}
            onQuickImportTikTok={handleQuickImportTikTokFromExplore}
            onOpenSearchedCreator={handleSearchSubmit}
            isResolvingSearch={isResolvingSearch}
            onLoadMore={handleLoadMoreTikToks}
          />
        )}

        {route === 'friends' && (
          <FriendsView creators={creators} onToggleFollow={handleToggleFollow} />
        )}

        {route === 'live' && (
          <LiveView
            onBack={() => handleNavigate('foryou')}
            onOpenStudio={() => handleNavigate('studio', 'home')}
            onOpenExplore={() => handleNavigate('explore')}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            creators={creators}
            videos={feedVideos}
            onToggleFollow={handleToggleFollow}
          />
        )}

        {route === 'profile' && (
          <ProfileView
            isLoggedIn={isLoggedIn}
            onOpenAuthModal={() => handleOpenLinkModal('connect')}
            onOpenLinkModal={() => handleOpenLinkModal('connect')}
            currentUser={currentUser}
            creators={creators}
            followersList={followersList}
            onToggleFollow={handleToggleFollow}
            onUpdateProfile={(updates) => {
              setCurrentUser((u) => {
                const updated = { ...u, ...updates };
                upsertLinkedAccount(updated);
                return updated;
              });
            }}
            allVideos={videos}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            onToggleLike={handleToggleLike}
            onAddComment={handleAddComment}
            onOpenPromote={() => handleNavigate('promote')}
            onOpenSettings={() => handleNavigate('settings')}
            onOpenAnalytics={() => handleNavigate('studio', 'analytics')}
          />
        )}

        {route === 'creator' && viewedCreator && (
          <CreatorProfileView
            creator={viewedCreator}
            videos={feedVideos}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            onToggleFollow={handleToggleFollow}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onAddComment={handleAddComment}
            onShareVideo={handleShareVideo}
            onSwitchToCreator={(creator) => {
              upsertLinkedAccount(creator);
              setCurrentUser(creator);
              setIsLoggedIn(true);
              setRoute('profile');
            }}
            onQuickImportVideo={handleQuickImportTikTokFromExplore}
            onBack={() => setRoute('foryou')}
          />
        )}
      </div>

      {/* Footer Info Modal */}
      {footerModalTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B1B1E] p-6 space-y-3 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">{footerModalTopic}</h3>
              <button
                type="button"
                onClick={() => setFooterModalTopic(null)}
                className="p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {footerModalTopic === 'Company' &&
                'TikTok is the leading destination for short-form mobile video, empowering creativity and joyful discovery worldwide.'}
              {footerModalTopic === 'Program' &&
                'Explore TikTok for Good, Creator Rewards, Developer Tools, and Effect House community initiatives.'}
              {footerModalTopic === 'Terms & Policies' &&
                'Community Guidelines, Terms of Service, Privacy Policy, and Intellectual Property protections apply across all regions.'}
            </p>
          </div>
        </div>
      )}

      {/* Log Out & Delete ID Confirmation Modal */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1B1E] p-6 text-center space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <h3 className="font-display font-bold text-lg">Log out &amp; delete current ID?</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Logging out will delete your account (@{currentUser.username}), uploaded posts, and messages. You will need to create a new ID to sign in again.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLogoutDelete}
                className="h-10 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      <TikTokLinkModal
        open={authModalOpen}
        initialTab={authModalTab}
        isLoggedIn={isLoggedIn}
        currentUser={currentUser}
        linkedAccounts={linkedAccounts}
        onClose={() => setAuthModalOpen(false)}
        onSwitchAccount={handleSwitchAccount}
        onRemoveLinkedAccount={handleRemoveLinkedAccount}
        onCreateLocalAccount={handleCreateLocalAccount}
        onOpenResolvedProfile={handleOpenResolvedProfile}
        onImportResolvedVideo={handleImportResolvedVideo}
        onTikTokOAuthSuccess={handleTikTokOAuthSuccess}
      />

      <FirstVisitInstallPrompt />
      <OfflineIndicator />
    </div>
  );
}
