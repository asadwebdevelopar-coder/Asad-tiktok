import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const STATE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface PendingOAuthState {
  codeVerifier: string;
  redirectUri: string;
  createdAt: number;
}

interface TikTokProfilePayload {
  openId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarImage?: string;
  verified: boolean;
  followers: number;
  following: number;
  likes: number;
  videoCount: number;
  profileUrl?: string;
}

interface TikTokVideoPayload {
  id: string;
  tiktokVideoId: string;
  caption: string;
  durationSec: number;
  coverImageUrl?: string;
  shareUrl?: string;
  embedLink?: string;
  likes: number;
  commentsCount: number;
  shares: number;
  views: number;
  createdAtSec: number;
}

interface ServerSession {
  accessToken: string;
  openId: string;
  expiresAt: number;
  profile: TikTokProfilePayload;
}

const pendingStates = new Map<string, PendingOAuthState>();
const sessions = new Map<string, ServerSession>();

const ALLOWED_TIKTOK_HOSTS = new Set([
  'www.tiktok.com',
  'tiktok.com',
  'm.tiktok.com',
  'vt.tiktok.com',
  'vm.tiktok.com',
]);

function pruneExpired() {
  const now = Date.now();
  for (const [key, val] of pendingStates.entries()) {
    if (now - val.createdAt > STATE_TTL_MS) {
      pendingStates.delete(key);
    }
  }
  for (const [key, val] of sessions.entries()) {
    if (now > val.expiresAt) {
      sessions.delete(key);
    }
  }
}

function getAppBaseUrl(): string {
  const raw = (process.env.APP_URL || '').trim();
  if (raw && raw !== 'MY_APP_URL' && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, '');
  }
  return `http://localhost:${PORT}`;
}

function getRedirectUri(): string {
  return `${getAppBaseUrl()}/auth/tiktok/callback`;
}

function isRealSecretValue(val: string): boolean {
  const v = val.trim();
  if (v.length < 8) return false;
  const lower = v.toLowerCase();
  if (
    ['skip', 'none', 'optional', 'demo', 'test', 'later', 'placeholder', 'null', 'undefined'].includes(
      lower
    ) ||
    lower.startsWith('my_')
  ) {
    return false;
  }
  return true;
}

function getTikTokCredentials(): { clientKey: string; clientSecret: string } | null {
  const clientKey = (process.env.TIKTOK_CLIENT_KEY || '').trim();
  const clientSecret = (process.env.TIKTOK_CLIENT_SECRET || '').trim();
  if (!isRealSecretValue(clientKey) || !isRealSecretValue(clientSecret)) return null;
  return { clientKey, clientSecret };
}

const DATA_DIR = path.resolve(__dirname, '.data');
const COMMUNITY_FILE = path.join(DATA_DIR, 'community-posts.json');

interface CommunityPostRecord {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorAvatarBg: string;
  authorInitials: string;
  authorVerified?: boolean;
  caption: string;
  hashtags: string[];
  musicTitle: string;
  category: string;
  durationSec: number;
  sceneTheme: string;
  imageUrl?: string;
  tiktokVideoId?: string;
  tiktokShareUrl?: string;
  createdAt: string;
  createdTimestamp: number;
}

function readCommunityPosts(): CommunityPostRecord[] {
  try {
    if (!fs.existsSync(COMMUNITY_FILE)) return [];
    const raw = fs.readFileSync(COMMUNITY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CommunityPostRecord[]) : [];
  } catch {
    return [];
  }
}

function writeCommunityPosts(posts: CommunityPostRecord[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(COMMUNITY_FILE, JSON.stringify(posts.slice(0, 120), null, 2), 'utf8');
  } catch {
    // ignore read-only fs environments
  }
}

function sanitizeHttpsUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return undefined;
  }
  return undefined;
}

function safeJsonForHtml(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

async function fetchTikTokUserProfile(accessToken: string): Promise<TikTokProfilePayload | null> {
  const fields = [
    'open_id',
    'union_id',
    'avatar_url',
    'avatar_large_url',
    'display_name',
    'bio_description',
    'profile_deep_link',
    'is_verified',
    'username',
    'follower_count',
    'following_count',
    'likes_count',
    'video_count',
  ].join(',');

  const res = await fetch(`https://open.tiktok.com/v2/user/info/?fields=${encodeURIComponent(fields)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    data?: {
      user?: {
        open_id?: string;
        username?: string;
        display_name?: string;
        bio_description?: string;
        avatar_url?: string;
        avatar_large_url?: string;
        is_verified?: boolean;
        follower_count?: number;
        following_count?: number;
        likes_count?: number;
        video_count?: number;
        profile_deep_link?: string;
      };
    };
  };

  const u = json?.data?.user;
  if (!u || !u.open_id) return null;

  const fallbackHandle = (u.display_name || `tiktok_${u.open_id.slice(0, 6)}`)
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24) || `tiktok_${u.open_id.slice(0, 6)}`;

  const cleanUsername = (u.username || fallbackHandle).replace(/^@+/, '');

  return {
    openId: u.open_id,
    username: cleanUsername,
    displayName: u.display_name || cleanUsername,
    bio: u.bio_description || 'Connected via TikTok',
    avatarImage: u.avatar_large_url || u.avatar_url || undefined,
    verified: Boolean(u.is_verified),
    followers: Number(u.follower_count) || 0,
    following: Number(u.following_count) || 0,
    likes: Number(u.likes_count) || 0,
    videoCount: Number(u.video_count) || 0,
    profileUrl: u.profile_deep_link || `https://www.tiktok.com/@${cleanUsername}`,
  };
}

async function fetchTikTokUserVideos(accessToken: string): Promise<TikTokVideoPayload[]> {
  const fields = [
    'id',
    'title',
    'video_description',
    'duration',
    'cover_image_url',
    'share_url',
    'embed_link',
    'create_time',
    'like_count',
    'comment_count',
    'share_count',
    'view_count',
  ].join(',');

  try {
    const res = await fetch(`https://open.tiktok.com/v2/video/list/?fields=${encodeURIComponent(fields)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ max_count: 20 }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: {
        videos?: Array<{
          id?: string;
          title?: string;
          video_description?: string;
          duration?: number;
          cover_image_url?: string;
          share_url?: string;
          embed_link?: string;
          create_time?: number;
          like_count?: number;
          comment_count?: number;
          share_count?: number;
          view_count?: number;
        }>;
      };
    };

    const list = json?.data?.videos;
    if (!Array.isArray(list)) return [];
    return list
      .filter((v) => v && v.id)
      .map((v) => ({
        id: `tt-${v.id}`,
        tiktokVideoId: String(v.id),
        caption: v.video_description || v.title || 'TikTok video',
        durationSec: Math.max(5, Math.round(Number(v.duration) || 15)),
        coverImageUrl: v.cover_image_url || undefined,
        shareUrl: v.share_url || undefined,
        embedLink: v.embed_link || undefined,
        likes: Number(v.like_count) || 0,
        commentsCount: Number(v.comment_count) || 0,
        shares: Number(v.share_count) || 0,
        views: Number(v.view_count) || 0,
        createdAtSec: Number(v.create_time) || Math.floor(Date.now() / 1000),
      }));
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/community/posts', (_req: Request, res: Response) => {
    res.json({ posts: readCommunityPosts() });
  });

  app.post('/api/community/posts', (req: Request, res: Response) => {
    const b = req.body as Record<string, unknown>;
    const id = typeof b?.id === 'string' ? b.id.slice(0, 64) : `c-${Date.now()}`;
    const authorUsername =
      typeof b?.authorUsername === 'string'
        ? b.authorUsername.replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 32)
        : '';
    const authorName =
      typeof b?.authorName === 'string' ? b.authorName.trim().slice(0, 60) : authorUsername;
    const caption = typeof b?.caption === 'string' ? b.caption.trim().slice(0, 300) : '';
    if (!authorUsername || !caption) {
      res.status(400).json({ error: 'authorUsername and caption are required.' });
      return;
    }

    const tiktokVideoId =
      typeof b?.tiktokVideoId === 'string' && /^\d{8,25}$/.test(b.tiktokVideoId)
        ? b.tiktokVideoId
        : undefined;
    const tiktokShareUrl = sanitizeHttpsUrl(b?.tiktokShareUrl);
    const imageUrl = sanitizeHttpsUrl(b?.imageUrl);
    const hashtags = Array.isArray(b?.hashtags)
      ? b.hashtags
          .filter((h): h is string => typeof h === 'string')
          .map((h) => h.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 30))
          .filter(Boolean)
          .slice(0, 8)
      : ['fyp'];

    const record: CommunityPostRecord = {
      id,
      authorId:
        typeof b?.authorId === 'string' ? b.authorId.slice(0, 64) : `u-${authorUsername}`,
      authorUsername,
      authorName: authorName || authorUsername,
      authorAvatarBg:
        typeof b?.authorAvatarBg === 'string'
          ? b.authorAvatarBg.slice(0, 80)
          : 'from-[#FE2C55] to-indigo-700',
      authorInitials:
        typeof b?.authorInitials === 'string'
          ? b.authorInitials.slice(0, 4)
          : authorUsername.slice(0, 2).toUpperCase(),
      authorVerified: Boolean(b?.authorVerified),
      caption,
      hashtags,
      musicTitle:
        typeof b?.musicTitle === 'string'
          ? b.musicTitle.trim().slice(0, 80)
          : `Original Sound - ${authorName || authorUsername}`,
      category:
        typeof b?.category === 'string' ? b.category.trim().slice(0, 40) : 'Daily Life',
      durationSec: Math.max(5, Math.min(300, Number(b?.durationSec) || 15)),
      sceneTheme:
        typeof b?.sceneTheme === 'string' ? b.sceneTheme.slice(0, 32) : 'neon_city',
      imageUrl,
      tiktokVideoId,
      tiktokShareUrl,
      createdAt:
        typeof b?.createdAt === 'string' ? b.createdAt.slice(0, 40) : 'Just now',
      createdTimestamp: Number(b?.createdTimestamp) || Date.now(),
    };

    const existing = readCommunityPosts().filter((p) => p.id !== record.id);
    const updated = [record, ...existing].slice(0, 120);
    writeCommunityPosts(updated);
    res.json({ post: record });
  });

  app.get('/api/auth/tiktok/config', (_req: Request, res: Response) => {
    const creds = getTikTokCredentials();
    res.json({
      configured: Boolean(creds),
      callbackUrl: getRedirectUri(),
      appBaseUrl: getAppBaseUrl(),
    });
  });

  app.get('/api/auth/tiktok/url', (_req: Request, res: Response) => {
    pruneExpired();
    const creds = getTikTokCredentials();
    const redirectUri = getRedirectUri();
    if (!creds) {
      res.status(503).json({
        error: 'TIKTOK_OAUTH_NOT_CONFIGURED',
        callbackUrl: redirectUri,
      });
      return;
    }

    const state = crypto.randomBytes(16).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

    pendingStates.set(state, {
      codeVerifier,
      redirectUri,
      createdAt: Date.now(),
    });

    const params = new URLSearchParams({
      client_key: creds.clientKey,
      scope: 'user.info.basic,user.info.profile,user.info.stats,video.list',
      response_type: 'code',
      redirect_uri: redirectUri,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    res.json({
      url: `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`,
      callbackUrl: redirectUri,
    });
  });

  const handleTikTokCallback = async (req: Request, res: Response) => {
    pruneExpired();
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const errorParam = typeof req.query.error === 'string' ? req.query.error : '';
    const errorDesc =
      typeof req.query.error_description === 'string' ? req.query.error_description : '';

    const sendPopupResult = (payload: Record<string, unknown>, heading: string, detail: string) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Asad TikTok — TikTok Link</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #09090b; color: #fff; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
      .card { max-width: 380px; background: #18181b; border: 1px solid #27272a; border-radius: 16px; padding: 24px; }
      h1 { font-size: 18px; margin: 0 0 8px; }
      p { font-size: 13px; color: #a1a1aa; margin: 0; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${escapeHtml(heading)}</h1>
      <p>${escapeHtml(detail)}</p>
    </div>
    <script>
      (function () {
        var payload = ${safeJsonForHtml(payload)};
        if (window.opener) {
          window.opener.postMessage(payload, '*');
          setTimeout(function () { window.close(); }, 350);
        } else {
          window.location.href = '/';
        }
      })();
    </script>
  </body>
</html>`);
    };

    if (errorParam) {
      sendPopupResult(
        {
          type: 'TIKTOK_OAUTH_ERROR',
          error: errorDesc || errorParam,
        },
        'TikTok authorization cancelled',
        errorDesc || errorParam
      );
      return;
    }

    const savedState = state ? pendingStates.get(state) : undefined;
    if (state) pendingStates.delete(state);

    if (!code || !savedState) {
      sendPopupResult(
        {
          type: 'TIKTOK_OAUTH_ERROR',
          error: 'Invalid or expired TikTok authorization state.',
        },
        'Authorization expired',
        'Please close this window and try connecting TikTok again.'
      );
      return;
    }

    const creds = getTikTokCredentials();
    if (!creds) {
      sendPopupResult(
        {
          type: 'TIKTOK_OAUTH_ERROR',
          error: 'TikTok OAuth credentials are not configured on the server.',
        },
        'Server not configured',
        'TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET are required.'
      );
      return;
    }

    try {
      const tokenBody = new URLSearchParams({
        client_key: creds.clientKey,
        client_secret: creds.clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: savedState.redirectUri,
        code_verifier: savedState.codeVerifier,
      });

      const tokenRes = await fetch('https://open.tiktok.com/v2/oauth/token/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cache-Control': 'no-cache',
        },
        body: tokenBody.toString(),
      });

      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        open_id?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      };

      if (!tokenRes.ok || !tokenJson.access_token) {
        sendPopupResult(
          {
            type: 'TIKTOK_OAUTH_ERROR',
            error: tokenJson.error_description || tokenJson.error || 'Failed to exchange TikTok token.',
          },
          'TikTok connection failed',
          tokenJson.error_description || 'Could not complete TikTok sign-in.'
        );
        return;
      }

      const profile = await fetchTikTokUserProfile(tokenJson.access_token);
      if (!profile) {
        sendPopupResult(
          {
            type: 'TIKTOK_OAUTH_ERROR',
            error: 'Could not read TikTok profile info.',
          },
          'Profile unavailable',
          'Could not fetch your TikTok profile details.'
        );
        return;
      }

      const videos = await fetchTikTokUserVideos(tokenJson.access_token);
      const sessionToken = crypto.randomBytes(32).toString('hex');
      const ttlMs = (Number(tokenJson.expires_in) || 86400) * 1000;
      sessions.set(sessionToken, {
        accessToken: tokenJson.access_token,
        openId: profile.openId,
        expiresAt: Date.now() + Math.min(ttlMs, SESSION_TTL_MS),
        profile,
      });

      sendPopupResult(
        {
          type: 'TIKTOK_OAUTH_SUCCESS',
          sessionToken,
          profile,
          videos,
        },
        `Connected @${profile.username}`,
        'Your TikTok ID is linked to Asad TikTok. This window will close automatically.'
      );
    } catch (err) {
      sendPopupResult(
        {
          type: 'TIKTOK_OAUTH_ERROR',
          error: err instanceof Error ? err.message : 'Unexpected TikTok OAuth error.',
        },
        'Connection error',
        'Please try connecting your TikTok account again.'
      );
    }
  };

  app.get(['/auth/tiktok/callback', '/auth/tiktok/callback/'], handleTikTokCallback);

  app.get('/api/tiktok/me', async (req: Request, res: Response) => {
    pruneExpired();
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing bearer token' });
      return;
    }
    const session = sessions.get(token);
    if (!session) {
      res.status(401).json({ error: 'Invalid or expired session' });
      return;
    }
    const freshProfile = await fetchTikTokUserProfile(session.accessToken);
    if (freshProfile) {
      session.profile = freshProfile;
    }
    const videos = await fetchTikTokUserVideos(session.accessToken);
    res.json({ profile: session.profile, videos });
  });

  app.post('/api/tiktok/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      sessions.delete(token);
    }
    res.json({ ok: true });
  });

  const ALLOWED_FEED_REGIONS = new Set(['PK', 'US', 'GB', 'AE', 'IN', 'TR', 'SA', 'CA', 'DE', 'FR']);
  const liveFeedCache = new Map<string, { fetchedAt: number; videos: Record<string, unknown>[] }>();
  const LIVE_FEED_TTL_MS = 90 * 1000;

  const shuffleArray = <T,>(items: T[]): T[] => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const extractTags = (title: string): string[] => {
    const matches = title.match(/#[a-zA-Z0-9_\u0600-\u06FF]+/g) || [];
    const tags = matches.map((m) => m.slice(1)).filter(Boolean).slice(0, 6);
    return tags.length > 0 ? tags : ['tiktok', 'fyp', 'viral'];
  };

  app.get('/api/tiktok/feed', async (req: Request, res: Response) => {
    const rawRegion = String(req.query.region || 'PK').toUpperCase();
    const region = ALLOWED_FEED_REGIONS.has(rawRegion) ? rawRegion : 'PK';
    const forceFresh = String(req.query.fresh || '') === '1';
    const cached = liveFeedCache.get(region);
    if (
      !forceFresh &&
      cached &&
      Date.now() - cached.fetchedAt < LIVE_FEED_TTL_MS &&
      cached.videos.length > 0
    ) {
      res.json({ region, videos: shuffleArray(cached.videos) });
      return;
    }

    try {
      const feedRes = await fetch(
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
      const ct = feedRes.headers.get('content-type') || '';
      if (!feedRes.ok || !ct.includes('application/json')) {
        res.json({ region, videos: cached?.videos || [] });
        return;
      }

      const json = (await feedRes.json()) as {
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
          music_info?: { title?: string };
          author?: { unique_id?: string; nickname?: string; avatar?: string };
        }>;
      };

      const items = Array.isArray(json?.data) ? json.data : [];
      const videos: Record<string, unknown>[] = [];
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
        const musicTitle = item.music_info?.title?.trim() || `Original Sound - ${displayName}`;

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
          hashtags: extractTags(caption),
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

      const shuffled = shuffleArray(videos);
      if (shuffled.length > 0) {
        liveFeedCache.set(region, { fetchedAt: Date.now(), videos: shuffled });
      }
      res.json({ region, videos: shuffled });
    } catch {
      res.json({ region, videos: shuffleArray(cached?.videos || []) });
    }
  });

  app.post('/api/tiktok/resolve', async (req: Request, res: Response) => {
    const rawInput = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    if (!rawInput || rawInput.length > 500) {
      res.status(400).json({ error: 'Enter a valid TikTok @username or TikTok link.' });
      return;
    }

    // Case 1: Full TikTok URL (profile or video)
    if (/^https?:\/\//i.test(rawInput)) {
      let parsed: URL;
      try {
        parsed = new URL(rawInput);
      } catch {
        res.status(400).json({ error: 'Invalid TikTok URL.' });
        return;
      }

      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        res.status(400).json({ error: 'Only HTTP/HTTPS TikTok URLs are supported.' });
        return;
      }

      const host = parsed.hostname.toLowerCase();
      if (!ALLOWED_TIKTOK_HOSTS.has(host)) {
        res.status(400).json({ error: 'URL must be a valid tiktok.com link.' });
        return;
      }

      const canonicalUrl = `https://${host}${parsed.pathname}${parsed.search}`;

      // Check if this is a profile URL like https://www.tiktok.com/@username
      const profileMatch = parsed.pathname.match(/^\/@([a-zA-Z0-9_.]{2,32})\/?$/);
      if (profileMatch && (host === 'www.tiktok.com' || host === 'tiktok.com' || host === 'm.tiktok.com')) {
        const username = profileMatch[1];
        res.json({
          kind: 'profile',
          username,
          displayName: `@${username}`,
          profileUrl: `https://www.tiktok.com/@${username}`,
        });
        return;
      }

      const resolveDirectMedia = async (): Promise<{
        videoUrl?: string;
        audioUrl?: string;
        slideshowImages?: string[];
        coverUrl?: string;
        authorAvatar?: string;
        username?: string;
        displayName?: string;
        caption?: string;
        duration?: number;
      }> => {
        try {
          const mediaRes = await fetch(
            `https://www.tikwm.com/api/?url=${encodeURIComponent(canonicalUrl)}`,
            { method: 'GET', signal: AbortSignal.timeout(3500) }
          );
          const ct = mediaRes.headers.get('content-type') || '';
          if (!mediaRes.ok || !ct.includes('application/json')) return {};
          const j = (await mediaRes.json()) as {
            code?: number;
            data?: {
              title?: string;
              play?: string;
              cover?: string;
              duration?: number;
              images?: string[];
              author?: { unique_id?: string; nickname?: string; avatar?: string };
            };
          };
          if (j?.code !== 0 || !j?.data) return {};
          const rawImages = Array.isArray(j.data.images)
            ? j.data.images
                .map((img) => sanitizeHttpsUrl(img))
                .filter((img): img is string => Boolean(img))
                .slice(0, 20)
            : [];
          const playUrl = sanitizeHttpsUrl(j.data.play);
          const dur = Number(j.data.duration) || 0;
          const isSlideshow = rawImages.length > 0 && dur <= 0;
          return {
            videoUrl: !isSlideshow && dur > 0 ? playUrl : undefined,
            audioUrl: isSlideshow ? playUrl : undefined,
            slideshowImages: isSlideshow ? rawImages : undefined,
            coverUrl: sanitizeHttpsUrl(j.data.cover) || rawImages[0],
            authorAvatar: sanitizeHttpsUrl(j.data.author?.avatar),
            username: j.data.author?.unique_id?.replace(/[^a-zA-Z0-9_.]/g, '') || undefined,
            displayName: j.data.author?.nickname || undefined,
            caption: j.data.title || undefined,
            duration: dur > 0 ? dur : isSlideshow ? Math.max(12, rawImages.length * 3) : undefined,
          };
        } catch {
          return {};
        }
      };

      // Otherwise resolve via TikTok's official public oEmbed endpoint + direct media lookup
      try {
        const [oembedRes, directMedia] = await Promise.all([
          fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(canonicalUrl)}`, {
            method: 'GET',
            signal: AbortSignal.timeout(4500),
          }),
          resolveDirectMedia(),
        ]);
        if (oembedRes.ok || directMedia.videoUrl || directMedia.slideshowImages?.length) {
          const data = oembedRes.ok
            ? ((await oembedRes.json()) as {
                title?: string;
                author_name?: string;
                author_unique_id?: string;
                author_url?: string;
                thumbnail_url?: string;
                embed_product_id?: string;
              })
            : {};
          const videoIdMatch = canonicalUrl.match(/\/video\/(\d{8,25})/);
          const tiktokVideoId =
            (data.embed_product_id && /^\d{8,25}$/.test(data.embed_product_id)
              ? data.embed_product_id
              : videoIdMatch?.[1]) || undefined;
          const cleanHandle = (
            directMedia.username ||
            data.author_unique_id ||
            data.author_url?.match(/@([a-zA-Z0-9_.]+)/)?.[1] ||
            parsed.pathname.match(/\/@([a-zA-Z0-9_.]+)/)?.[1] ||
            'tiktok_creator'
          ).replace(/^@+/, '');

          res.json({
            kind: 'video',
            username: cleanHandle,
            displayName: directMedia.displayName || data.author_name || `@${cleanHandle}`,
            profileUrl: data.author_url || `https://www.tiktok.com/@${cleanHandle}`,
            caption: directMedia.caption || data.title || 'TikTok Video',
            thumbnailUrl: directMedia.coverUrl || data.thumbnail_url || undefined,
            videoUrl: directMedia.videoUrl,
            audioUrl: directMedia.audioUrl,
            slideshowImages: directMedia.slideshowImages,
            authorAvatarImage: directMedia.authorAvatar,
            durationSec: directMedia.duration,
            tiktokVideoId,
            shareUrl: canonicalUrl,
          });
          return;
        }
      } catch {
        // Fallback below if oEmbed fails for short/private URLs
      }

      const fallbackVideoId = parsed.pathname.match(/\/video\/(\d{8,25})/)?.[1];
      const fallbackUser = parsed.pathname.match(/\/@([a-zA-Z0-9_.]+)/)?.[1];
      if (fallbackUser) {
        res.json({
          kind: fallbackVideoId ? 'video' : 'profile',
          username: fallbackUser,
          displayName: `@${fallbackUser}`,
          profileUrl: `https://www.tiktok.com/@${fallbackUser}`,
          caption: fallbackVideoId ? 'Shared TikTok video' : undefined,
          tiktokVideoId: fallbackVideoId,
          shareUrl: canonicalUrl,
        });
        return;
      }

      res.status(404).json({ error: 'Could not read that TikTok link. Try a public @username or video link.' });
      return;
    }

    // Case 2: @username or username
    const cleanedHandle = rawInput.replace(/^@+/, '').replace(/\s+/g, '');
    if (!/^[a-zA-Z0-9_.]{2,32}$/.test(cleanedHandle)) {
      res.status(400).json({ error: 'Enter a valid TikTok username (letters, numbers, . or _).' });
      return;
    }

    res.json({
      kind: 'profile',
      username: cleanedHandle,
      displayName: `@${cleanedHandle}`,
      profileUrl: `https://www.tiktok.com/@${cleanedHandle}`,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/(?:api|auth)\/).*/, (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Asad TikTok server running on port ${PORT}`);
  });
}

void startServer();
