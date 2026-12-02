import React, { useState } from 'react';
import { ArrowLeft, Play, Share2, Check, UserPlus, Link2, Video as VideoIcon, X } from 'lucide-react';
import { CreatorProfile, VideoPost } from '../types/app';
import { UserAvatar, VerifiedBadge, formatCompactNumber } from './CommonUI';
import { SceneThumbnail } from './VideoScenePlayer';
import { ForYouFeed } from './ForYouFeed';

interface CreatorProfileViewProps {
  creator: CreatorProfile;
  videos: VideoPost[];
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleFollow: (authorId: string) => void;
  onToggleLike: (videoId: string) => void;
  onToggleBookmark: (videoId: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onShareVideo: (videoId: string) => void;
  onSwitchToCreator: (creator: CreatorProfile) => void;
  onQuickImportVideo: (input: string) => Promise<void>;
  onBack: () => void;
}

export function CreatorProfileView({
  creator,
  videos,
  isMuted,
  onToggleMute,
  onToggleFollow,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onShareVideo,
  onSwitchToCreator,
  onQuickImportVideo,
  onBack,
}: CreatorProfileViewProps) {
  const [playerStartIndex, setPlayerStartIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [videoLinkInput, setVideoLinkInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const creatorVideos = videos.filter(
    (v) =>
      !v.isDraft &&
      (v.authorId === creator.id ||
        v.authorUsername.toLowerCase() === creator.username.toLowerCase())
  );

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white pt-14 pb-20 md:pt-8 md:pb-12 px-4 md:px-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {/* Creator Identity Header */}
        <div className="flex flex-col md:flex-row md:items-start gap-6 pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <UserAvatar
            initials={creator.avatarInitials}
            gradient={creator.avatarBg}
            imageUrl={creator.avatarImage}
            size="xl"
          />

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-extrabold text-2xl tracking-tight">
                {creator.displayName}
              </h1>
              {creator.verified && <VerifiedBadge />}
              <span className="text-base text-zinc-500 font-medium">@{creator.username}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#25F4EE]/15 text-[#25F4EE] text-[11px] font-bold">
                TikTok ID
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onToggleFollow(creator.id)}
                className={`h-9 px-5 rounded-lg text-sm font-semibold transition-colors ${
                  creator.isFollowing
                    ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white hover:bg-zinc-300 dark:hover:bg-zinc-700'
                    : 'bg-[#FE2C55] hover:bg-[#e8254b] text-white'
                }`}
              >
                {creator.isFollowing ? 'Following' : 'Follow'}
              </button>

              <button
                type="button"
                onClick={() => onSwitchToCreator(creator)}
                className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Use / Switch ID</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`https://www.tiktok.com/@${creator.username}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Share ID'}</span>
              </button>
            </div>

            <div className="flex items-center gap-5 text-sm">
              <span>
                <strong className="font-bold tabular-nums">
                  {formatCompactNumber(creator.following)}
                </strong>{' '}
                <span className="text-zinc-500">Following</span>
              </span>
              <span>
                <strong className="font-bold tabular-nums">
                  {formatCompactNumber(creator.followers)}
                </strong>{' '}
                <span className="text-zinc-500">Followers</span>
              </span>
              <span>
                <strong className="font-bold tabular-nums">
                  {formatCompactNumber(creator.likes)}
                </strong>{' '}
                <span className="text-zinc-500">Likes</span>
              </span>
            </div>

            <p className="text-sm text-zinc-700 dark:text-zinc-300 max-w-xl leading-relaxed">
              {creator.bio || `TikTok creator @${creator.username}`}
            </p>
          </div>
        </div>

        {/* Paste video link from this TikTok ID */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!videoLinkInput.trim()) return;
            setImporting(true);
            setImportError(null);
            try {
              await onQuickImportVideo(videoLinkInput.trim());
              setVideoLinkInput('');
            } catch (err) {
              setImportError(err instanceof Error ? err.message : 'Enter a valid TikTok video link.');
            } finally {
              setImporting(false);
            }
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 shrink-0">
            <Link2 className="w-4 h-4 text-[#FE2C55]" />
            <span>Play video from @{creator.username}:</span>
          </div>
          <input
            type="text"
            value={videoLinkInput}
            onChange={(e) => setVideoLinkInput(e.target.value)}
            placeholder={`https://www.tiktok.com/@${creator.username}/video/...`}
            className="flex-1 h-9 px-3 rounded-lg bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none focus:border-[#FE2C55]"
          />
          <button
            type="submit"
            disabled={importing || !videoLinkInput.trim()}
            className="h-9 px-4 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold disabled:opacity-40 shrink-0"
          >
            {importing ? 'Loading...' : 'Play Video'}
          </button>
        </form>
        {importError && <p className="text-xs text-rose-500">{importError}</p>}

        {/* Creator Videos Grid */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-bold">
            <VideoIcon className="w-4 h-4" />
            <span>Videos ({creatorVideos.length})</span>
          </div>

          {creatorVideos.length === 0 ? (
            <div className="py-14 text-center rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 space-y-2">
              <p className="text-sm font-semibold">@{creator.username} ki ID open ho gayi hai</p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Agar is ID ki koi video abhi feed mein nahi aayi, to upar unki kisi video ka TikTok link paste kar ke yahan seedha play kar sakte hain.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {creatorVideos.map((vid, idx) => (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => setPlayerStartIndex(idx)}
                  className="text-left group rounded-xl overflow-hidden bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                >
                  <div className="relative aspect-[3/4]">
                    <SceneThumbnail
                      theme={vid.sceneTheme}
                      imageUrl={vid.imageUrl}
                      videoUrl={vid.videoUrl}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 to-transparent text-white text-xs flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Play className="w-3 h-3 fill-white" />
                        {formatCompactNumber(vid.views)}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {playerStartIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
          <button
            type="button"
            onClick={() => setPlayerStartIndex(null)}
            className="fixed top-4 left-4 z-[60] w-10 h-10 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center border border-white/15 backdrop-blur-md"
            aria-label="Close player"
          >
            <X className="w-5 h-5" />
          </button>
          <ForYouFeed
            videos={creatorVideos}
            initialIndex={playerStartIndex}
            isMuted={isMuted}
            onToggleMute={onToggleMute}
            onToggleLike={onToggleLike}
            onToggleBookmark={onToggleBookmark}
            onToggleFollow={onToggleFollow}
            onAddComment={onAddComment}
            onShareVideo={onShareVideo}
          />
        </div>
      )}
    </div>
  );
}
