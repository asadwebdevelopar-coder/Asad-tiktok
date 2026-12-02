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

const memoryPosts: CommunityPostRecord[] = [];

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

export function GET() {
  return Response.json({ posts: memoryPosts });
}

export async function POST(request: Request) {
  let b: Record<string, unknown> = {};
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const id = typeof b?.id === 'string' ? b.id.slice(0, 64) : `c-${Date.now()}`;
  const authorUsername =
    typeof b?.authorUsername === 'string'
      ? b.authorUsername.replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 32)
      : '';
  const authorName =
    typeof b?.authorName === 'string' ? b.authorName.trim().slice(0, 60) : authorUsername;
  const caption = typeof b?.caption === 'string' ? b.caption.trim().slice(0, 300) : '';
  if (!authorUsername || !caption) {
    return Response.json({ error: 'authorUsername and caption are required.' }, { status: 400 });
  }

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
    hashtags: Array.isArray(b?.hashtags)
      ? b.hashtags
          .filter((h): h is string => typeof h === 'string')
          .map((h) => h.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 30))
          .filter(Boolean)
          .slice(0, 8)
      : ['fyp'],
    musicTitle:
      typeof b?.musicTitle === 'string'
        ? b.musicTitle.trim().slice(0, 80)
        : `Original Sound - ${authorName || authorUsername}`,
    category: typeof b?.category === 'string' ? b.category.trim().slice(0, 40) : 'Daily Life',
    durationSec: Math.max(5, Math.min(300, Number(b?.durationSec) || 15)),
    sceneTheme: typeof b?.sceneTheme === 'string' ? b.sceneTheme.slice(0, 32) : 'neon_city',
    imageUrl: sanitizeHttpsUrl(b?.imageUrl),
    tiktokVideoId:
      typeof b?.tiktokVideoId === 'string' && /^\d{8,25}$/.test(b.tiktokVideoId)
        ? b.tiktokVideoId
        : undefined,
    tiktokShareUrl: sanitizeHttpsUrl(b?.tiktokShareUrl),
    createdAt: typeof b?.createdAt === 'string' ? b.createdAt.slice(0, 40) : 'Just now',
    createdTimestamp: Number(b?.createdTimestamp) || Date.now(),
  };

  const idx = memoryPosts.findIndex((p) => p.id === record.id);
  if (idx >= 0) memoryPosts.splice(idx, 1);
  memoryPosts.unshift(record);
  if (memoryPosts.length > 100) memoryPosts.length = 100;

  return Response.json({ post: record });
}
