const ALLOWED_TIKTOK_HOSTS = new Set([
  'www.tiktok.com',
  'tiktok.com',
  'm.tiktok.com',
  'vt.tiktok.com',
  'vm.tiktok.com',
]);

export async function POST(request: Request) {
  let body: { input?: unknown } = {};
  try {
    body = (await request.json()) as { input?: unknown };
  } catch {
    return Response.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const rawInput = typeof body.input === 'string' ? body.input.trim() : '';
  if (!rawInput || rawInput.length > 500) {
    return Response.json(
      { error: 'Enter a valid TikTok @username or TikTok link.' },
      { status: 400 }
    );
  }

  if (/^https?:\/\//i.test(rawInput)) {
    let parsed: URL;
    try {
      parsed = new URL(rawInput);
    } catch {
      return Response.json({ error: 'Invalid TikTok URL.' }, { status: 400 });
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return Response.json(
        { error: 'Only HTTP/HTTPS TikTok URLs are supported.' },
        { status: 400 }
      );
    }

    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_TIKTOK_HOSTS.has(host)) {
      return Response.json(
        { error: 'URL must be a valid tiktok.com link.' },
        { status: 400 }
      );
    }

    const canonicalUrl = `https://${host}${parsed.pathname}${parsed.search}`;
    const profileMatch = parsed.pathname.match(/^\/@([a-zA-Z0-9_.]{2,32})\/?$/);
    if (
      profileMatch &&
      (host === 'www.tiktok.com' || host === 'tiktok.com' || host === 'm.tiktok.com')
    ) {
      const username = profileMatch[1];
      return Response.json({
        kind: 'profile',
        username,
        displayName: `@${username}`,
        profileUrl: `https://www.tiktok.com/@${username}`,
      });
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
        const res = await fetch(
          `https://www.tikwm.com/api/?url=${encodeURIComponent(canonicalUrl)}`,
          { method: 'GET', signal: AbortSignal.timeout(3500) }
        );
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return {};
        const j = (await res.json()) as {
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
              .filter((img): img is string => typeof img === 'string' && img.startsWith('https://'))
              .slice(0, 20)
          : [];
        const rawPlay =
          j.data.play && j.data.play.startsWith('https://') ? j.data.play : undefined;
        const dur = Number(j.data.duration) || 0;
        const isSlideshow = rawImages.length > 0 && dur <= 0;

        return {
          videoUrl: !isSlideshow && dur > 0 ? rawPlay : undefined,
          audioUrl: isSlideshow ? rawPlay : undefined,
          slideshowImages: isSlideshow ? rawImages : undefined,
          coverUrl: j.data.cover && j.data.cover.startsWith('https://') ? j.data.cover : rawImages[0],
          authorAvatar:
            j.data.author?.avatar && j.data.author.avatar.startsWith('https://')
              ? j.data.author.avatar
              : undefined,
          username: j.data.author?.unique_id?.replace(/[^a-zA-Z0-9_.]/g, '') || undefined,
          displayName: j.data.author?.nickname || undefined,
          caption: j.data.title || undefined,
          duration: dur > 0 ? dur : isSlideshow ? Math.max(12, rawImages.length * 3) : undefined,
        };
      } catch {
        return {};
      }
    };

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

        return Response.json({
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
      }
    } catch {
      // Fallback below
    }

    const fallbackVideoId = parsed.pathname.match(/\/video\/(\d{8,25})/)?.[1];
    const fallbackUser = parsed.pathname.match(/\/@([a-zA-Z0-9_.]+)/)?.[1];
    if (fallbackUser) {
      return Response.json({
        kind: fallbackVideoId ? 'video' : 'profile',
        username: fallbackUser,
        displayName: `@${fallbackUser}`,
        profileUrl: `https://www.tiktok.com/@${fallbackUser}`,
        caption: fallbackVideoId ? 'Shared TikTok video' : undefined,
        tiktokVideoId: fallbackVideoId,
        shareUrl: canonicalUrl,
      });
    }

    return Response.json(
      { error: 'Could not read that TikTok link. Try a public @username or video link.' },
      { status: 404 }
    );
  }

  const cleanedHandle = rawInput.replace(/^@+/, '').replace(/\s+/g, '');
  if (!/^[a-zA-Z0-9_.]{2,32}$/.test(cleanedHandle)) {
    return Response.json(
      { error: 'Enter a valid TikTok username (letters, numbers, . or _).' },
      { status: 400 }
    );
  }

  return Response.json({
    kind: 'profile',
    username: cleanedHandle,
    displayName: `@${cleanedHandle}`,
    profileUrl: `https://www.tiktok.com/@${cleanedHandle}`,
  });
}
