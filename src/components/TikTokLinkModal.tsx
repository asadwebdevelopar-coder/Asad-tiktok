import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload as UploadIcon,
  Check,
  AlertCircle,
  Link2,
  Copy,
  UserPlus,
  Users,
  Trash2,
  Loader2,
  Play,
} from 'lucide-react';
import { CreatorProfile, VideoPost } from '../types/app';
import { TikTokLogo, UserAvatar } from './CommonUI';
import { saveMediaBlob } from '../utils/storage';

export interface ResolvedTikTokResult {
  kind: 'profile' | 'video';
  username: string;
  displayName: string;
  profileUrl: string;
  caption?: string;
  thumbnailUrl?: string;
  tiktokVideoId?: string;
  shareUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
  slideshowImages?: string[];
  authorAvatarImage?: string;
  durationSec?: number;
}

interface TikTokLinkModalProps {
  open: boolean;
  initialTab?: 'connect' | 'lookup' | 'create';
  isLoggedIn: boolean;
  currentUser: CreatorProfile;
  linkedAccounts: CreatorProfile[];
  onClose: () => void;
  onSwitchAccount: (account: CreatorProfile) => void;
  onRemoveLinkedAccount: (accountKey: string) => void;
  onCreateLocalAccount: (account: CreatorProfile) => void;
  onOpenResolvedProfile: (resolved: ResolvedTikTokResult) => void;
  onImportResolvedVideo: (resolved: ResolvedTikTokResult) => void;
  onTikTokOAuthSuccess: (payload: {
    sessionToken: string;
    profile: CreatorProfile;
    videos: VideoPost[];
  }) => void;
}

export function TikTokLinkModal({
  open,
  initialTab = 'connect',
  isLoggedIn,
  currentUser,
  linkedAccounts,
  onClose,
  onSwitchAccount,
  onRemoveLinkedAccount,
  onCreateLocalAccount,
  onOpenResolvedProfile,
  onImportResolvedVideo,
  onTikTokOAuthSuccess,
}: TikTokLinkModalProps) {
  const [tab, setTab] = useState<'connect' | 'lookup' | 'create'>(initialTab);
  const [oauthConfigured, setOauthConfigured] = useState<boolean | null>(null);
  const [callbackUrl, setCallbackUrl] = useState<string>('');
  const [showSetupBox, setShowSetupBox] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [copiedCallback, setCopiedCallback] = useState(false);

  // Lookup @username or TikTok URL state
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [resolvedItem, setResolvedItem] = useState<ResolvedTikTokResult | null>(null);

  // Create local ID form state
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newAvatarUrl, setNewAvatarUrl] = useState<string | undefined>(undefined);
  const [newAvatarBlobRef, setNewAvatarBlobRef] = useState<string | undefined>(undefined);
  const authAvatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setOauthError(null);
    setLookupError(null);
    fetch('/api/auth/tiktok/config')
      .then(async (res) => {
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return null;
        return (await res.json()) as { configured?: boolean; callbackUrl?: string };
      })
      .then((data) => {
        if (data) {
          setOauthConfigured(Boolean(data.configured));
          if (data.callbackUrl) setCallbackUrl(data.callbackUrl);
        } else {
          setOauthConfigured(false);
        }
      })
      .catch(() => {
        setOauthConfigured(false);
      });
  }, [open, initialTab]);

  // Listen for TikTok OAuth popup callback postMessage
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin || '';
      const isTrustedOrigin =
        origin === window.location.origin ||
        origin.endsWith('.run.app') ||
        origin.includes('localhost');
      if (!isTrustedOrigin) return;

      const data = event.data as {
        type?: string;
        error?: string;
        sessionToken?: string;
        profile?: {
          openId: string;
          username: string;
          displayName: string;
          bio: string;
          avatarImage?: string;
          verified: boolean;
          followers: number;
          following: number;
          likes: number;
          profileUrl?: string;
        };
        videos?: Array<{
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
        }>;
      };

      if (data?.type === 'TIKTOK_OAUTH_ERROR') {
        setOauthLoading(false);
        setOauthError(data.error || 'TikTok sign-in was cancelled or failed.');
        return;
      }

      if (data?.type === 'TIKTOK_OAUTH_SUCCESS' && data.profile && data.sessionToken) {
        setOauthLoading(false);
        setOauthError(null);
        const p = data.profile;
        const initials =
          p.displayName
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() || '')
            .join('') || 'TT';

        const profileObj: CreatorProfile = {
          id: `tt-${p.openId}`,
          username: p.username,
          displayName: p.displayName,
          bio: p.bio || 'Connected via TikTok',
          avatarBg: 'from-[#25F4EE] via-zinc-900 to-[#FE2C55]',
          avatarInitials: initials,
          avatarImage: p.avatarImage,
          verified: p.verified,
          followers: p.followers,
          following: p.following,
          likes: p.likes,
          isFollowing: false,
          tiktokOpenId: p.openId,
          tiktokLinked: true,
          tiktokProfileUrl: p.profileUrl,
        };

        const importedVideos: VideoPost[] = (data.videos || []).map((v) => ({
          id: v.id,
          authorId: profileObj.id,
          authorUsername: profileObj.username,
          authorName: profileObj.displayName,
          authorAvatarBg: profileObj.avatarBg,
          authorInitials: profileObj.avatarInitials,
          authorVerified: profileObj.verified,
          caption: v.caption,
          hashtags: ['tiktok'],
          musicTitle: `Original Sound - ${profileObj.displayName}`,
          category: 'Daily Life',
          durationSec: v.durationSec || 15,
          sceneTheme: 'neon_city',
          imageUrl: v.coverImageUrl,
          tiktokVideoId: v.tiktokVideoId,
          tiktokShareUrl: v.shareUrl,
          tiktokEmbedLink: v.embedLink,
          views: v.views,
          likes: v.likes,
          commentsCount: v.commentsCount,
          bookmarks: 0,
          shares: v.shares,
          isLiked: false,
          isBookmarked: false,
          isFollowingAuthor: false,
          privacy: 'Everyone',
          createdAt: new Date(v.createdAtSec * 1000).toLocaleDateString(),
          createdTimestamp: v.createdAtSec * 1000,
          comments: [],
        }));

        onTikTokOAuthSuccess({
          sessionToken: data.sessionToken,
          profile: profileObj,
          videos: importedVideos,
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onTikTokOAuthSuccess]);

  if (!open) return null;

  const handleStartTikTokOAuth = async () => {
    setOauthError(null);
    setOauthLoading(true);
    try {
      const res = await fetch('/api/auth/tiktok/url');
      const data = (await res.json()) as {
        url?: string;
        error?: string;
        callbackUrl?: string;
      };
      if (data.callbackUrl) setCallbackUrl(data.callbackUrl);

      if (!res.ok || !data.url) {
        setOauthLoading(false);
        setOauthConfigured(false);
        setShowSetupBox(true);
        return;
      }

      const authWindow = window.open(data.url, 'tiktok_oauth_popup', 'width=540,height=720');
      if (!authWindow) {
        setOauthLoading(false);
        setOauthError('Popup blocked. Allow popups in your browser to sign in with TikTok.');
      }
    } catch {
      setOauthLoading(false);
      setOauthError('Could not connect to TikTok OAuth service.');
    }
  };

  const resolveTikTokClientFallback = (raw: string): ResolvedTikTokResult | { error: string } => {
    const trimmed = raw.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        const host = parsed.hostname.toLowerCase();
        if (!['www.tiktok.com', 'tiktok.com', 'm.tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com'].includes(host)) {
          return { error: 'URL must be a valid tiktok.com link.' };
        }
        const videoId = parsed.pathname.match(/\/video\/(\d{8,25})/)?.[1];
        const username = parsed.pathname.match(/\/@([a-zA-Z0-9_.]{2,32})/)?.[1] || 'tiktok_creator';
        return {
          kind: videoId ? 'video' : 'profile',
          username,
          displayName: `@${username}`,
          profileUrl: `https://www.tiktok.com/@${username}`,
          caption: videoId ? `TikTok video from @${username}` : undefined,
          tiktokVideoId: videoId,
          shareUrl: `https://${host}${parsed.pathname}${parsed.search}`,
        };
      } catch {
        return { error: 'Invalid TikTok URL.' };
      }
    }
    const cleaned = trimmed.replace(/^@+/, '').replace(/\s+/g, '');
    if (!/^[a-zA-Z0-9_.]{2,32}$/.test(cleaned)) {
      return { error: 'Enter a valid TikTok username (letters, numbers, . or _).' };
    }
    return {
      kind: 'profile',
      username: cleaned,
      displayName: `@${cleaned}`,
      profileUrl: `https://www.tiktok.com/@${cleaned}`,
    };
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    setLookupLoading(true);
    setLookupError(null);
    setResolvedItem(null);
    try {
      const res = await fetch('/api/tiktok/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: lookupInput.trim() }),
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = (await res.json()) as ResolvedTikTokResult & { error?: string };
        if (!res.ok) {
          setLookupError(data.error || 'Could not resolve that TikTok ID or link.');
        } else {
          setResolvedItem(data);
        }
      } else {
        const fallback = resolveTikTokClientFallback(lookupInput);
        if ('error' in fallback) {
          setLookupError(fallback.error);
        } else {
          setResolvedItem(fallback);
        }
      }
    } catch {
      const fallback = resolveTikTokClientFallback(lookupInput);
      if ('error' in fallback) {
        setLookupError(fallback.error);
      } else {
        setResolvedItem(fallback);
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const cleanNewUsername = newUsername.trim().toLowerCase().replace(/[^a-z0-9_.]/g, '');
  const isNewAccountValid = newName.trim().length >= 2 && cleanNewUsername.length >= 2;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isNewAccountValid) return;
    const words = newName.trim().split(/\s+/);
    const initials =
      words
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'TK';

    const freshUser: CreatorProfile = {
      id: `local-${cleanNewUsername}-${Date.now().toString(36)}`,
      username: cleanNewUsername,
      displayName: newName.trim(),
      bio: newBio.trim() || 'Welcome to my Asad TikTok profile!',
      avatarBg: 'from-[#FE2C55] via-rose-600 to-indigo-800',
      avatarInitials: initials,
      avatarImage: newAvatarUrl,
      avatarBlobRef: newAvatarBlobRef,
      verified: false,
      followers: 0,
      following: 0,
      likes: 0,
      isFollowing: false,
      tiktokProfileUrl: `https://www.tiktok.com/@${cleanNewUsername}`,
    };

    onCreateLocalAccount(freshUser);
    setNewName('');
    setNewUsername('');
    setNewContact('');
    setNewBio('');
    setNewAvatarUrl(undefined);
    setNewAvatarBlobRef(undefined);
  };

  const effectiveCallback =
    callbackUrl || `${window.location.origin}/auth/tiktok/callback`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B1B1E] text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <TikTokLogo size={24} />
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('connect')}
            className={`py-3 transition-colors border-b-2 ${
              tab === 'connect'
                ? 'border-[#FE2C55] text-[#FE2C55]'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Link / Switch ID
          </button>
          <button
            type="button"
            onClick={() => setTab('lookup')}
            className={`py-3 transition-colors border-b-2 ${
              tab === 'lookup'
                ? 'border-[#FE2C55] text-[#FE2C55]'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Open @ID / Link
          </button>
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`py-3 transition-colors border-b-2 ${
              tab === 'create'
                ? 'border-[#FE2C55] text-[#FE2C55]'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Create New ID
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto sleek-scroll">
          {tab === 'connect' && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h2 className="font-display font-bold text-lg">
                  Connect or Switch TikTok ID
                </h2>
                <p className="text-xs text-zinc-500">
                  Link your official TikTok account or switch between multiple IDs on Asad TikTok.
                </p>
              </div>

              {/* Official TikTok OAuth Button */}
              <button
                type="button"
                onClick={handleStartTikTokOAuth}
                disabled={oauthLoading}
                className="w-full h-11 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 font-semibold text-sm flex items-center justify-center gap-2.5 transition-opacity shadow-sm"
              >
                {oauthLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span className="w-5 h-5 rounded bg-[#FE2C55] text-white font-bold text-xs flex items-center justify-center">
                    T
                  </span>
                )}
                <span>
                  {oauthLoading ? 'Connecting to TikTok...' : 'Continue with TikTok (Official Login)'}
                </span>
              </button>

              {oauthError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500">
                  {oauthError}
                </div>
              )}

              {/* Setup Info Box when TikTok Developer keys aren't set yet */}
              {(showSetupBox || oauthConfigured === false) && (
                <div className="p-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#FE2C55]" />
                      TikTok Developer Login Setup
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSetupBox((s) => !s)}
                      className="text-[11px] text-zinc-500 hover:underline"
                    >
                      {showSetupBox ? 'Hide' : 'Details'}
                    </button>
                  </div>
                  <p className="text-zinc-500 leading-relaxed">
                    Official TikTok OAuth login requires your own app keys from{' '}
                    <a
                      href="https://developers.tiktok.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#FE2C55] font-semibold hover:underline"
                    >
                      developers.tiktok.com
                    </a>{' '}
                    (Manage Apps → Create App → Login Kit → Client Key &amp; Client Secret). Add{' '}
                    <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px]">
                      TIKTOK_CLIENT_KEY
                    </code>{' '}
                    and{' '}
                    <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px]">
                      TIKTOK_CLIENT_SECRET
                    </code>{' '}
                    in Secrets / Vercel and set this Redirect URI:
                  </p>
                  <div className="flex items-center gap-1.5">
                    <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 font-mono text-[10px] truncate">
                      {effectiveCallback}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(effectiveCallback);
                        setCopiedCallback(true);
                        setTimeout(() => setCopiedCallback(false), 1800);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 font-semibold text-[11px] inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedCallback ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedCallback ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              {/* Saved / Linked IDs List */}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Your Linked &amp; Saved IDs ({linkedAccounts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('lookup')}
                    className="text-xs font-semibold text-[#FE2C55] hover:underline"
                  >
                    + Open @username
                  </button>
                </div>

                {linkedAccounts.length === 0 ? (
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-2">
                    <p className="text-xs text-zinc-500">
                      No IDs linked on this device yet. Open any TikTok @username or create an ID.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTab('lookup')}
                        className="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold"
                      >
                        Open @username
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('create')}
                        className="px-3 py-1.5 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold"
                      >
                        Create ID
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {linkedAccounts.map((acc) => {
                      const isActive =
                        isLoggedIn &&
                        (acc.id === currentUser.id ||
                          acc.username.toLowerCase() === currentUser.username.toLowerCase());
                      return (
                        <div
                          key={acc.id + acc.username}
                          className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-colors ${
                            isActive
                              ? 'border-[#FE2C55]/50 bg-rose-500/5'
                              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <UserAvatar
                              initials={acc.avatarInitials}
                              gradient={acc.avatarBg}
                              imageUrl={acc.avatarImage}
                              size="sm"
                              verified={acc.verified}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-sm font-semibold truncate">{acc.displayName}</p>
                                {acc.tiktokLinked && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#25F4EE]/15 text-[#25F4EE] text-[9px] font-bold">
                                    TikTok
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-500 truncate">@{acc.username}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isActive ? (
                              <span className="px-2.5 py-1 rounded-lg bg-[#FE2C55]/15 text-[#FE2C55] text-xs font-semibold">
                                Active
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSwitchAccount(acc)}
                                className="px-3 py-1.5 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold transition-colors"
                              >
                                Open ID
                              </button>
                            )}
                            {!isActive && (
                              <button
                                type="button"
                                onClick={() => onRemoveLinkedAccount(acc.id)}
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-zinc-200/50 dark:hover:bg-white/10"
                                title="Remove saved ID"
                                aria-label="Remove saved ID"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'lookup' && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h2 className="font-display font-bold text-lg">
                  Open Any TikTok ID or Video Link
                </h2>
                <p className="text-xs text-zinc-500">
                  Enter any TikTok <span className="font-semibold">@username</span> or paste a{' '}
                  <span className="font-semibold">tiktok.com</span> profile or video link to open it here.
                </p>
              </div>

              <form onSubmit={handleResolveSubmit} className="space-y-2.5">
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="@username or https://www.tiktok.com/@user/video/..."
                  className="w-full h-11 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FE2C55]"
                />
                <button
                  type="submit"
                  disabled={lookupLoading || !lookupInput.trim()}
                  className="w-full h-10 rounded-xl bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40 transition-colors"
                >
                  {lookupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                  <span>{lookupLoading ? 'Checking TikTok...' : 'Find & Open TikTok ID'}</span>
                </button>
              </form>

              {lookupError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500">
                  {lookupError}
                </div>
              )}

              {resolvedItem && (
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
                  <div className="flex items-start gap-3">
                    {resolvedItem.thumbnailUrl ? (
                      <img
                        src={resolvedItem.thumbnailUrl}
                        alt={resolvedItem.caption || resolvedItem.username}
                        referrerPolicy="no-referrer"
                        className="w-16 h-20 rounded-lg object-cover shrink-0 bg-zinc-800"
                      />
                    ) : (
                      <UserAvatar
                        initials={resolvedItem.username.slice(0, 2).toUpperCase()}
                        gradient="from-[#25F4EE] via-zinc-900 to-[#FE2C55]"
                        size="md"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-display font-bold text-sm truncate">
                        {resolvedItem.displayName}
                      </p>
                      <p className="text-xs text-zinc-500 truncate">@{resolvedItem.username}</p>
                      {resolvedItem.caption && (
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 line-clamp-2">
                          {resolvedItem.caption}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {resolvedItem.kind === 'video' ? (
                      <button
                        type="button"
                        onClick={() => onImportResolvedVideo(resolvedItem)}
                        className="w-full h-10 rounded-xl bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Open &amp; Play Video in Asad TikTok</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => onOpenResolvedProfile(resolvedItem)}
                      className="w-full h-10 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-black text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Open @{resolvedItem.username} ID on Asad TikTok</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'create' && (
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="text-center space-y-1">
                <h2 className="font-display font-bold text-lg">Create your Asad TikTok ID</h2>
                <p className="text-xs text-zinc-500">
                  Set up a profile to upload videos, follow creators, and manage your Studio.
                </p>
              </div>

              <div className="flex flex-col items-center gap-2">
                <UserAvatar
                  initials={(newName.trim()[0] || 'T').toUpperCase()}
                  gradient="from-[#FE2C55] to-indigo-700"
                  imageUrl={newAvatarUrl}
                  size="lg"
                />
                <input
                  ref={authAvatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const url = URL.createObjectURL(f);
                      const blobId = `avatar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                      void saveMediaBlob(blobId, f, url);
                      setNewAvatarUrl(url);
                      setNewAvatarBlobRef(blobId);
                    }
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => authAvatarInputRef.current?.click()}
                  className="text-xs font-semibold text-[#FE2C55] hover:underline inline-flex items-center gap-1"
                >
                  <UploadIcon className="w-3.5 h-3.5" />
                  Upload profile photo
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Display Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (!newUsername) {
                      setNewUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''));
                    }
                  }}
                  placeholder="e.g. Asad Developer"
                  className="w-full h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FE2C55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Username *</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="e.g. asad_dev99"
                    className="w-full h-10 px-3 pr-9 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FE2C55]"
                  />
                  <span className="absolute right-3">
                    {cleanNewUsername.length >= 2 ? (
                      <Check className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-zinc-400" />
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  tiktok.com/@{cleanNewUsername || 'username'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Phone or Email</label>
                <input
                  type="text"
                  value={newContact}
                  onChange={(e) => setNewContact(e.target.value)}
                  placeholder="Email or +92..."
                  className="w-full h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Bio</label>
                <textarea
                  rows={2}
                  maxLength={80}
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  placeholder="Tell people about yourself..."
                  className="w-full p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm resize-none focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={!isNewAccountValid}
                className="w-full h-11 rounded-xl bg-[#FE2C55] hover:bg-[#e8254b] text-white font-semibold text-sm disabled:opacity-40 transition-colors"
              >
                Create ID &amp; Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
