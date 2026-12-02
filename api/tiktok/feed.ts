const ALLOWED_REGIONS = new Set(['PK', 'US', 'GB', 'AE', 'IN', 'TR', 'SA', 'CA', 'DE', 'FR']);

interface CachedFeed {
  fetchedAt: number;
  videos: FeedVideoItem[];
}

interface FeedVideoItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorAvatarBg: string;
  authorInitials: string;
  authorAvatarImage?: string;
  authorVerified: boolean;
  caption: string;
  hashtags: string[];
  musicTitle: string;
  category: string;
  durationSec: number;
  sceneTheme: string;
  videoUrl: string;
  imageUrl?: string;
  tiktokVideoId: string;
  tiktokShareUrl: string;
  views: number;
  likes: number;
  commentsCount: number;
  bookmarks: number;
  shares: number;
  createdAt: string;
  createdTimestamp: number;
}

const feedCache = new Map<string, CachedFeed>();
const FEED_CACHE_TTL_MS = 90 * 1000;

function shuffleVideos<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sanitizeHttpsUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1200) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return undefined;
  }
  return undefined;
}

function extractHashtags(title: string): string[] {
  const matches = title.match(/#[a-zA-Z0-9_\u0600-\u06FF]+/g) || [];
  const tags = matches.map((m) => m.slice(1)).filter(Boolean).slice(0, 6);
  return tags.length > 0 ? tags : ['tiktok', 'fyp', 'viral'];
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawRegion = (url.searchParams.get('region') || 'PK').toUpperCase();
  const region = ALLOWED_REGIONS.has(rawRegion) ? rawRegion : 'PK';
  const forceFresh = url.searchParams.get('fresh') === '1';

  const cached = feedCache.get(region);
  if (
    !forceFresh &&
    cached &&
    Date.now() - cached.fetchedAt < FEED_CACHE_TTL_MS &&
    cached.videos.length > 0
  ) {
    return Response.json({ region, videos: shuffleVideos(cached.videos) });
  }

  try {
    const res = await fetch(
      `https://www.tikwm.com/api/feed/list?region=${encodeURIComponent(region)}&count=20`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; AsadTikTok/1.0)',
        },
        signal: AbortSignal.timeout(6500),
      }
    );

    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      return Response.json({ region, videos: cached?.videos || [] });
    }

    const json = (await res.json()) as {
      code?: number;
      data?: Array<{
        video_id?: string;
        title?: string;
        cover?: string;
        origin_cover?: string;
        duration?: number;
        play?: string;
        images?: string[];
        play_count?: number;
        digg_count?: number;
        comment_count?: number;
        share_count?: number;
        collect_count?: number;
        create_time?: number;
        music_info?: { title?: string; author?: string };
        author?: { id?: string; unique_id?: string; nickname?: string; avatar?: string };
      }>;
    };

    const items = Array.isArray(json?.data) ? json.data : [];
    const videos: FeedVideoItem[] = [];

    for (const item of items) {
      const videoId = typeof item?.video_id === 'string' ? item.video_id.trim() : '';
      const playUrl = sanitizeHttpsUrl(item?.play);
      const durationSec = Number(item?.duration) || 0;
      const isPhotoSlideshow = Array.isArray(item?.images) && item.images.length > 0;
      const handle = (item?.author?.unique_id || '')
        .replace(/[^a-zA-Z0-9_.]/g, '')
        .slice(0, 32);

      if (
        !/^\d{8,25}$/.test(videoId) ||
        !playUrl ||
        !handle ||
        isPhotoSlideshow ||
        durationSec <= 0 ||
        playUrl.toLowerCase().includes('.mp3')
      ) {
        continue;
      }

      const displayName = (item.author?.nickname || handle).trim().slice(0, 60);
      const initials =
        displayName
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('') || handle.slice(0, 2).toUpperCase();
      const caption = (item.title || `Trending on TikTok by @${handle}`).trim().slice(0, 280);
      const musicTitle =
        item.music_info?.title?.trim() ||
        `Original Sound - ${displayName}`;

      videos.push({
        id: `tt-live-${videoId}`,
        authorId: `tt-handle-${handle.toLowerCase()}`,
        authorUsername: handle,
        authorName: displayName,
        authorAvatarBg: 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]',
        authorInitials: initials,
        authorAvatarImage: sanitizeHttpsUrl(item.author?.avatar),
        authorVerified: false,
        caption,
        hashtags: extractHashtags(caption),
        musicTitle: musicTitle.slice(0, 90),
        category: 'Daily Life',
        durationSec: Math.max(5, Math.min(180, Math.round(Number(item.duration) || 15))),
        sceneTheme: 'neon_city',
        videoUrl: playUrl,
        imageUrl: sanitizeHttpsUrl(item.cover) || sanitizeHttpsUrl(item.origin_cover),
        tiktokVideoId: videoId,
        tiktokShareUrl: `https://www.tiktok.com/@${handle}/video/${videoId}`,
        views: Math.max(1, Number(item.play_count) || 1000),
        likes: Math.max(0, Number(item.digg_count) || 100),
        commentsCount: Math.max(0, Number(item.comment_count) || 10),
        bookmarks: Math.max(0, Number(item.collect_count) || 12),
        shares: Math.max(0, Number(item.share_count) || 8),
        createdAt: `TikTok ${region}`,
        createdTimestamp: (Number(item.create_time) || Math.floor(Date.now() / 1000)) * 1000,
      });
    }

    const shuffled = shuffleVideos(videos);
    if (shuffled.length > 0) {
      feedCache.set(region, { fetchedAt: Date.now(), videos: shuffled });
    }

    return Response.json({ region, videos: shuffled });
  } catch {
    return Response.json({ region, videos: shuffleVideos(cached?.videos || []) });
  }
}
