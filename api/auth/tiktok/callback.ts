import crypto from 'node:crypto';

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

function htmlPopupResponse(payload: Record<string, unknown>, heading: string, detail: string) {
  return new Response(
    `<!DOCTYPE html>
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
</html>`,
    {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }
  );
}

function verifyStatelessState(
  state: string,
  secret: string
): { cv: string; ru: string; exp: number } | null {
  const parts = state.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      cv?: string;
      ru?: string;
      exp?: number;
    };
    if (!parsed.cv || !parsed.ru || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return { cv: parsed.cv, ru: parsed.ru, exp: parsed.exp };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code') || '';
  const state = url.searchParams.get('state') || '';
  const errorParam = url.searchParams.get('error') || '';
  const errorDesc = url.searchParams.get('error_description') || '';

  if (errorParam) {
    return htmlPopupResponse(
      { type: 'TIKTOK_OAUTH_ERROR', error: errorDesc || errorParam },
      'TikTok authorization cancelled',
      errorDesc || errorParam
    );
  }

  const clientKey = (process.env.TIKTOK_CLIENT_KEY || '').trim();
  const clientSecret = (process.env.TIKTOK_CLIENT_SECRET || '').trim();
  if (!clientKey || !clientSecret) {
    return htmlPopupResponse(
      { type: 'TIKTOK_OAUTH_ERROR', error: 'TikTok OAuth credentials are not configured.' },
      'Server not configured',
      'TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET are required.'
    );
  }

  const verifiedState = state ? verifyStatelessState(state, clientSecret) : null;
  if (!code || !verifiedState) {
    return htmlPopupResponse(
      { type: 'TIKTOK_OAUTH_ERROR', error: 'Invalid or expired TikTok authorization state.' },
      'Authorization expired',
      'Please close this window and try connecting TikTok again.'
    );
  }

  try {
    const tokenBody = new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: verifiedState.ru,
      code_verifier: verifiedState.cv,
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
      error?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenJson.access_token) {
      return htmlPopupResponse(
        {
          type: 'TIKTOK_OAUTH_ERROR',
          error: tokenJson.error_description || tokenJson.error || 'Failed to exchange TikTok token.',
        },
        'TikTok connection failed',
        tokenJson.error_description || 'Could not complete TikTok sign-in.'
      );
    }

    const userFields =
      'open_id,union_id,avatar_url,avatar_large_url,display_name,bio_description,profile_deep_link,is_verified,username,follower_count,following_count,likes_count,video_count';
    const userRes = await fetch(
      `https://open.tiktok.com/v2/user/info/?fields=${encodeURIComponent(userFields)}`,
      { headers: { Authorization: `Bearer ${tokenJson.access_token}` } }
    );
    const userJson = (await userRes.json()) as {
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
          profile_deep_link?: string;
        };
      };
    };

    const u = userJson?.data?.user;
    if (!userRes.ok || !u?.open_id) {
      return htmlPopupResponse(
        { type: 'TIKTOK_OAUTH_ERROR', error: 'Could not read TikTok profile info.' },
        'Profile unavailable',
        'Could not fetch your TikTok profile details.'
      );
    }

    const cleanUsername = (
      u.username ||
      (u.display_name || `tiktok_${u.open_id.slice(0, 6)}`)
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '')
        .slice(0, 24)
    ).replace(/^@+/, '');

    const profile = {
      openId: u.open_id,
      username: cleanUsername,
      displayName: u.display_name || cleanUsername,
      bio: u.bio_description || 'Connected via TikTok',
      avatarImage: u.avatar_large_url || u.avatar_url || undefined,
      verified: Boolean(u.is_verified),
      followers: Number(u.follower_count) || 0,
      following: Number(u.following_count) || 0,
      likes: Number(u.likes_count) || 0,
      profileUrl: u.profile_deep_link || `https://www.tiktok.com/@${cleanUsername}`,
    };

    let videos: Array<Record<string, unknown>> = [];
    try {
      const videoFields =
        'id,title,video_description,duration,cover_image_url,share_url,embed_link,create_time,like_count,comment_count,share_count,view_count';
      const vRes = await fetch(
        `https://open.tiktok.com/v2/video/list/?fields=${encodeURIComponent(videoFields)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokenJson.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ max_count: 20 }),
        }
      );
      if (vRes.ok) {
        const vJson = (await vRes.json()) as {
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
        videos = (vJson?.data?.videos || [])
          .filter((v) => v?.id)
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
      }
    } catch {
      videos = [];
    }

    const sessionToken = crypto.randomBytes(24).toString('hex');
    return htmlPopupResponse(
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
    return htmlPopupResponse(
      {
        type: 'TIKTOK_OAUTH_ERROR',
        error: err instanceof Error ? err.message : 'Unexpected TikTok OAuth error.',
      },
      'Connection error',
      'Please try connecting your TikTok account again.'
    );
  }
}
