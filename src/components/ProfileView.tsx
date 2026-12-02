import React, { useState, useRef } from 'react';
import {
  Play,
  Share2,
  Bookmark,
  Heart,
  Video as VideoIcon,
  Pencil,
  X,
  Plus,
  Check,
  AlertCircle,
  Settings,
  BarChart3,
  Flame,
  Copy,
  Send,
  UserPlus,
  Link2,
} from 'lucide-react';
import { CreatorProfile, VideoPost } from '../types/app';
import { UserAvatar, VerifiedBadge, formatCompactNumber } from './CommonUI';
import { SceneThumbnail, VideoScenePlayer } from './VideoScenePlayer';
import { saveMediaBlob } from '../utils/storage';

const COLLECTIONS_KEY = 'tiktok_profile_collections_v1';

interface ProfileViewProps {
  isLoggedIn: boolean;
  onOpenAuthModal: () => void;
  currentUser: CreatorProfile;
  creators: CreatorProfile[];
  followersList: CreatorProfile[];
  onToggleFollow: (id: string) => void;
  onUpdateProfile: (updates: Partial<CreatorProfile>) => void;
  allVideos: VideoPost[];
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleLike: (id: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onOpenPromote: () => void;
  onOpenSettings: () => void;
  onOpenAnalytics: () => void;
  onOpenLinkModal: () => void;
}

export function ProfileView({
  isLoggedIn,
  onOpenAuthModal,
  currentUser,
  creators,
  followersList,
  onToggleFollow,
  onUpdateProfile,
  allVideos,
  isMuted,
  onToggleMute,
  onToggleLike,
  onAddComment,
  onOpenPromote,
  onOpenSettings,
  onOpenAnalytics,
  onOpenLinkModal,
}: ProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'videos' | 'favorites' | 'liked'>('videos');
  const [sortBy, setSortBy] = useState<'Latest' | 'Popular' | 'Oldest'>('Latest');
  const [favSubTab, setFavSubTab] = useState<'posts' | 'collections'>('posts');
  const [collections, setCollections] = useState<{ id: string; name: string; count: number }[]>(() => {
    try {
      const raw = localStorage.getItem(COLLECTIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [newCollectionModal, setNewCollectionModal] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [modalVideoId, setModalVideoId] = useState<string | null>(null);
  const [justWatchedId, setJustWatchedId] = useState<string | null>(null);
  const [modalRightTab, setModalRightTab] = useState<'comments' | 'videos'>('comments');
  const [commentDraft, setCommentDraft] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [confirmRenameOpen, setConfirmRenameOpen] = useState(false);
  const [profileToast, setProfileToast] = useState<string | null>(null);

  // Connections modal (Following | Followers | Friends | Suggested)
  const [connectionsOpen, setConnectionsOpen] = useState(false);
  const [connectionsTab, setConnectionsTab] = useState<'following' | 'followers' | 'friends' | 'suggested'>('following');

  // Edit profile form state
  const [draftUsername, setDraftUsername] = useState(currentUser.username);
  const [draftName, setDraftName] = useState(currentUser.displayName);
  const [draftBio, setDraftBio] = useState(currentUser.bio);
  const [draftAvatar, setDraftAvatar] = useState(currentUser.avatarImage);
  const [draftAvatarBlobRef, setDraftAvatarBlobRef] = useState(currentUser.avatarBlobRef);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isLoggedIn) {
    return (
      <div className="flex-1 min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white flex items-center justify-center p-6 pt-20 pb-24">
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-zinc-100 dark:bg-zinc-900 mx-auto flex items-center justify-center">
            <UserPlus className="w-9 h-9 text-zinc-400" />
          </div>
          <h1 className="font-display font-bold text-2xl">Log in or create a new account</h1>
          <p className="text-sm text-zinc-500">
            Your previous account was signed out and removed. Create a new TikTok ID to upload videos, edit your profile, and follow creators.
          </p>
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="w-full h-11 rounded-xl bg-[#FE2C55] hover:bg-[#e8254b] text-white font-semibold text-sm transition-colors"
          >
            Link TikTok / Create ID
          </button>
        </div>
      </div>
    );
  }

  const openEditModal = () => {
    setDraftUsername(currentUser.username);
    setDraftName(currentUser.displayName);
    setDraftBio(currentUser.bio);
    setDraftAvatar(currentUser.avatarImage);
    setDraftAvatarBlobRef(currentUser.avatarBlobRef);
    setEditModalOpen(true);
  };

  const takenUsernames = ['grand', 'grandla', 'tiktok', 'admin'];
  const cleanUser = draftUsername.trim().toLowerCase();
  const usernameValidFormat = /^[a-z0-9_.]{2,24}$/.test(cleanUser);
  const usernameTaken =
    cleanUser !== currentUser.username.toLowerCase() && takenUsernames.includes(cleanUser);
  const isUsernameAvailable = usernameValidFormat && !usernameTaken;

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const blobId = `avatar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    void saveMediaBlob(blobId, file, url);
    setDraftAvatar(url);
    setDraftAvatarBlobRef(blobId);
  };

  const commitProfileUpdate = () => {
    onUpdateProfile({
      username: cleanUser,
      displayName: draftName.trim(),
      bio: draftBio.slice(0, 80),
      avatarImage: draftAvatar,
      avatarBlobRef: draftAvatarBlobRef,
    });
    setConfirmRenameOpen(false);
    setEditModalOpen(false);
    setProfileToast('Profile has been updated!');
    setTimeout(() => setProfileToast(null), 2600);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUsernameAvailable || !draftName.trim()) return;
    const identityChanged =
      cleanUser !== currentUser.username.toLowerCase() ||
      draftName.trim() !== currentUser.displayName;
    if (identityChanged) {
      setConfirmRenameOpen(true);
      return;
    }
    commitProfileUpdate();
  };

  // Connections lists
  const followingAccounts = [...creators, ...followersList].filter(
    (c, idx, arr) => c.isFollowing && arr.findIndex((x) => x.username === c.username) === idx
  );
  const friendsAccounts = followersList.filter((f) => f.isFollowing);
  const suggestedAccounts = creators.filter((c) => !c.isFollowing);

  // Filter & sort posts for current tab
  const myVideos = allVideos.filter(
    (v) =>
      !v.isDraft &&
      (v.authorId === currentUser.id ||
        v.authorUsername.toLowerCase() === currentUser.username.toLowerCase())
  );
  const favoriteVideos = allVideos.filter((v) => v.isBookmarked && !v.isDraft);
  const likedVideos = allVideos.filter((v) => v.isLiked && !v.isDraft);

  const rawList =
    activeTab === 'videos' ? myVideos : activeTab === 'favorites' ? favoriteVideos : likedVideos;

  const sortedList = [...rawList].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    if (sortBy === 'Popular') return b.views - a.views;
    if (sortBy === 'Oldest') return a.createdTimestamp - b.createdTimestamp;
    return b.createdTimestamp - a.createdTimestamp;
  });

  const modalVideo = modalVideoId ? allVideos.find((v) => v.id === modalVideoId) || null : null;

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalVideo || !commentDraft.trim()) return;
    onAddComment(modalVideo.id, commentDraft.trim());
    setCommentDraft('');
  };

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white pt-16 pb-20 md:py-8 px-4 md:px-10">
      <div className="max-w-6xl mx-auto">
        {/* Profile Header */}
        <div className="flex flex-col sm:flex-row items-start gap-5 sm:gap-7 pb-6">
          <UserAvatar
            initials={currentUser.avatarInitials}
            gradient={currentUser.avatarBg}
            imageUrl={currentUser.avatarImage}
            size="xl"
            verified={currentUser.verified}
          />

          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-extrabold text-2xl tracking-tight">
                {currentUser.displayName}
              </h1>
              {currentUser.verified && <VerifiedBadge />}
              <span className="text-base text-zinc-500 dark:text-zinc-400 font-medium">
                @{currentUser.username}
              </span>
              {currentUser.tiktokLinked && (
                <span className="px-2 py-0.5 rounded-full bg-[#25F4EE]/15 text-[#25F4EE] text-[11px] font-bold">
                  TikTok Linked
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={openEditModal}
                className="h-9 px-4 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold transition-colors"
              >
                Edit profile
              </button>
              <button
                type="button"
                onClick={onOpenLinkModal}
                className="h-9 px-3.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black hover:opacity-90 text-sm font-semibold inline-flex items-center gap-1.5 transition-opacity"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Switch / Link TikTok ID</span>
              </button>
              <button
                type="button"
                onClick={onOpenPromote}
                className="h-9 px-4 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-sm font-semibold transition-colors"
              >
                Promote post
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Settings"
                className="h-9 w-9 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
              {currentUser.tiktokProfileUrl && (
                <button
                  type="button"
                  onClick={onOpenLinkModal}
                  className="h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center gap-1.5 text-xs font-semibold transition-colors"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#25F4EE]" />
                  <span>TikTok Linked</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}/@${currentUser.username}`);
                  setCopiedShare(true);
                  setTimeout(() => setCopiedShare(false), 1800);
                }}
                aria-label="Share profile"
                className="h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center gap-1.5 text-xs font-semibold transition-colors"
              >
                <Share2 className="w-4 h-4" />
                {copiedShare && <span>Copied</span>}
              </button>
            </div>

            {/* Interactive Following / Followers / Likes counts */}
            <div className="flex items-center gap-5 text-sm pt-1">
              <button
                type="button"
                onClick={() => {
                  setConnectionsTab('following');
                  setConnectionsOpen(true);
                }}
                className="hover:underline text-left"
              >
                <strong className="font-bold tabular-nums">{followingAccounts.length}</strong>{' '}
                <span className="text-zinc-500 dark:text-zinc-400">Following</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConnectionsTab('followers');
                  setConnectionsOpen(true);
                }}
                className="hover:underline text-left"
              >
                <strong className="font-bold tabular-nums">
                  {currentUser.followers > 0 ? followersList.length : 0}
                </strong>{' '}
                <span className="text-zinc-500 dark:text-zinc-400">Followers</span>
              </button>
              <span>
                <strong className="font-bold tabular-nums">{currentUser.likes}</strong>{' '}
                <span className="text-zinc-500 dark:text-zinc-400">Likes</span>
              </span>
            </div>

            <p className="text-sm text-zinc-700 dark:text-zinc-300 max-w-xl leading-relaxed">
              {currentUser.bio || 'No bio yet.'}
            </p>
          </div>
        </div>

        {/* Tabs & Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('videos')}
              className={`pb-3 text-sm font-display font-bold inline-flex items-center gap-1.5 border-b-2 transition-colors ${
                activeTab === 'videos'
                  ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
              }`}
            >
              <VideoIcon className="w-4 h-4" />
              <span>Videos</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              className={`pb-3 text-sm font-display font-bold inline-flex items-center gap-1.5 border-b-2 transition-colors ${
                activeTab === 'favorites'
                  ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Favorites</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('liked')}
              className={`pb-3 text-sm font-display font-bold inline-flex items-center gap-1.5 border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>Liked</span>
            </button>
          </div>

          <div className="flex items-center gap-1 pb-2 sm:pb-3">
            {activeTab === 'favorites' && (
              <button
                type="button"
                onClick={() => setNewCollectionModal(true)}
                className="mr-2 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Create new collection
              </button>
            )}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900">
              {(['Latest', 'Popular', 'Oldest'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSortBy(s)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                    sortBy === s
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Favorites Sub-bar */}
        {activeTab === 'favorites' && (
          <div className="flex items-center gap-4 pt-3 pb-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFavSubTab('posts')}
              className={favSubTab === 'posts' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500'}
            >
              Posts {favoriteVideos.length}
            </button>
            <button
              type="button"
              onClick={() => setFavSubTab('collections')}
              className={
                favSubTab === 'collections' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500'
              }
            >
              Collections {collections.length}
            </button>
          </div>
        )}

        {/* Video Grid or Collections */}
        {activeTab === 'favorites' && favSubTab === 'collections' ? (
          <div className="py-8">
            {collections.length === 0 ? (
              <div className="py-16 text-center text-zinc-500">
                <p className="font-semibold text-sm">No collections yet</p>
                <p className="text-xs mt-1">Organize your favorite videos into custom collections.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {collections.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950"
                  >
                    <p className="font-display font-bold text-sm">{c.name}</p>
                    <p className="text-xs text-zinc-500 mt-1">{c.count} videos</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : sortedList.length === 0 ? (
          <div className="py-20 text-center space-y-2 text-zinc-500">
            <p className="font-display font-bold text-base text-zinc-800 dark:text-zinc-200">
              {activeTab === 'videos' ? 'Upload your first video' : 'No videos here yet'}
            </p>
            <p className="text-xs">
              {activeTab === 'videos'
                ? 'Your published videos will appear on your profile.'
                : 'Videos you bookmark or like will show up in this tab.'}
            </p>
          </div>
        ) : (
          <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {sortedList.map((vid) => (
              <button
                key={vid.id}
                type="button"
                onClick={() => {
                  setModalVideoId(vid.id);
                  setJustWatchedId(vid.id);
                  setModalRightTab('comments');
                }}
                className="relative aspect-[3/4] rounded-lg overflow-hidden bg-zinc-900 group text-left border border-zinc-200/50 dark:border-zinc-800/60"
              >
                <SceneThumbnail
                  theme={vid.sceneTheme}
                  imageUrl={vid.imageUrl}
                  videoUrl={vid.videoUrl}
                  className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                />
                {vid.isPinned && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#FE2C55] text-white text-[10px] font-bold">
                    Pinned
                  </span>
                )}
                {justWatchedId === vid.id && (
                  <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-black/65 text-white text-[11px] font-semibold">
                      <Play className="w-3 h-3 fill-white" />
                      Just watched
                    </span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent flex items-center gap-1 text-white text-xs font-semibold tabular-nums">
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>{formatCompactNumber(vid.views)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Following / Followers / Friends / Suggested Modal */}
      {connectionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B1B1E] text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="w-8" />
              <h2 className="font-display font-bold text-base">{currentUser.username}</h2>
              <button
                type="button"
                onClick={() => setConnectionsOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold">
              {[
                { id: 'following' as const, label: `Following ${followingAccounts.length}` },
                { id: 'followers' as const, label: `Followers ${currentUser.followers > 0 ? followersList.length : 0}` },
                { id: 'friends' as const, label: `Friends ${friendsAccounts.length}` },
                { id: 'suggested' as const, label: 'Suggested' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setConnectionsTab(t.id)}
                  className={`py-3 border-b-2 transition-colors ${
                    connectionsTab === t.id
                      ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                      : 'border-transparent text-zinc-500'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto sleek-scroll p-4 space-y-3">
              {connectionsTab === 'following' && (
                followingAccounts.length === 0 ? (
                  <p className="py-12 text-center text-xs text-zinc-500">Not following any accounts yet.</p>
                ) : (
                  followingAccounts.map((acc) => (
                    <div key={acc.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar initials={acc.avatarInitials} gradient={acc.avatarBg} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{acc.displayName}</p>
                          <p className="text-xs text-zinc-500 truncate">{acc.username}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFollow(acc.username)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                          acc.isFollowing
                            ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                            : 'bg-[#FE2C55] text-white'
                        }`}
                      >
                        {acc.isFollowing ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  ))
                )
              )}

              {connectionsTab === 'followers' && (
                (currentUser.followers === 0 ? [] : followersList).length === 0 ? (
                  <p className="py-12 text-center text-xs text-zinc-500">No followers yet.</p>
                ) : (
                  followersList.map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar initials={f.avatarInitials} gradient={f.avatarBg} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{f.displayName}</p>
                          <p className="text-xs text-zinc-500 truncate">{f.username}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFollow(f.username)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                          f.isFollowing
                            ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                            : 'bg-[#FE2C55] hover:bg-[#e8254b] text-white'
                        }`}
                      >
                        {f.isFollowing ? 'Friends' : 'Follow back'}
                      </button>
                    </div>
                  ))
                )
              )}

              {connectionsTab === 'friends' && (
                friendsAccounts.length === 0 ? (
                  <div className="py-14 text-center text-xs text-zinc-500">
                    When you have followers that you follow back, you&apos;ll see them here
                  </div>
                ) : (
                  friendsAccounts.map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar initials={f.avatarInitials} gradient={f.avatarBg} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{f.displayName}</p>
                          <p className="text-xs text-zinc-500 truncate">{f.username}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFollow(f.username)}
                        className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                      >
                        Friends
                      </button>
                    </div>
                  ))
                )
              )}

              {connectionsTab === 'suggested' && (
                suggestedAccounts.map((acc) => (
                  <div key={acc.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar initials={acc.avatarInitials} gradient={acc.avatarBg} size="md" verified={acc.verified} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{acc.displayName}</p>
                        <p className="text-xs text-zinc-500 truncate">{acc.username}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(acc.username)}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#FE2C55] hover:bg-[#e8254b] text-white"
                    >
                      Follow
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1B1B1E] text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="font-display font-bold text-xl">Edit profile</h2>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto sleek-scroll">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <span className="w-28 text-sm font-semibold shrink-0">Profile photo</span>
                <div className="relative mx-auto sm:mx-0">
                  <UserAvatar
                    initials={currentUser.avatarInitials}
                    gradient={currentUser.avatarBg}
                    imageUrl={draftAvatar}
                    size="xl"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Change profile photo"
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center shadow"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <label className="w-28 text-sm font-semibold pt-2 shrink-0">Username</label>
                <div className="flex-1 space-y-1.5">
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={draftUsername}
                      onChange={(e) => setDraftUsername(e.target.value)}
                      className={`w-full h-10 px-3 pr-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm focus:outline-none border ${
                        isUsernameAvailable
                          ? 'border-transparent focus:border-zinc-500'
                          : 'border-[#FE2C55]'
                      }`}
                    />
                    <span className="absolute right-3">
                      {isUsernameAvailable ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-[#FE2C55]" />
                      )}
                    </span>
                  </div>
                  {!isUsernameAvailable && (
                    <p className="text-xs text-[#FE2C55]">
                      {usernameTaken
                        ? "This username isn't available. Please enter a new one."
                        : 'Include at least 2 characters (letters, numbers, underscores, periods).'}
                    </p>
                  )}
                  <p className="text-xs text-zinc-500">www.tiktok.com/@{cleanUser || 'username'}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <label className="w-28 text-sm font-semibold pt-2 shrink-0">Name</label>
                <div className="flex-1 space-y-1">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                <label className="w-28 text-sm font-semibold pt-2 shrink-0">Bio</label>
                <div className="flex-1 space-y-1">
                  <textarea
                    rows={3}
                    maxLength={80}
                    value={draftBio}
                    onChange={(e) => setDraftBio(e.target.value)}
                    className="w-full p-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm resize-none focus:outline-none"
                  />
                  <p className="text-xs text-zinc-400 tabular-nums">{draftBio.length}/80</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="h-9 px-5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isUsernameAvailable || !draftName.trim()}
                className="h-9 px-6 rounded-lg bg-[#FE2C55] text-white text-sm font-semibold disabled:opacity-40 hover:bg-[#e8254b]"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Set Username and Nickname Modal */}
      {confirmRenameOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1B1E] text-zinc-900 dark:text-white p-6 text-center space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <h3 className="font-display font-bold text-lg">Set username and nickname?</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Your profile will update to @{cleanUser} ({draftName.trim()}).
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmRenameOpen(false)}
                className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitProfileUpdate}
                className="h-10 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Updated Toast */}
      {profileToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black text-xs font-semibold shadow-xl flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-500" />
          <span>{profileToast}</span>
        </div>
      )}

      {/* Create Collection Modal */}
      {newCollectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1B1E] p-5 border border-zinc-200 dark:border-zinc-800 space-y-4">
            <h3 className="font-display font-bold text-base">Create new collection</h3>
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="Collection name (e.g. Coding Inspo)"
              className="w-full h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewCollectionModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newCollectionName.trim()) return;
                  setCollections((prev) => {
                    const next = [
                      ...prev,
                      { id: String(Date.now()), name: newCollectionName.trim(), count: 0 },
                    ];
                    try {
                      localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(next));
                    } catch {
                      // ignore
                    }
                    return next;
                  });
                  setNewCollectionName('');
                  setNewCollectionModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Column Split Video Player Modal (matches 02:28 - 02:39) */}
      {modalVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 md:p-6">
          <div className="w-full h-full md:h-[90vh] md:max-w-5xl md:rounded-2xl overflow-hidden bg-white dark:bg-[#121215] text-zinc-900 dark:text-white grid grid-cols-1 md:grid-cols-12 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            {/* Left Video Stage */}
            <div className="md:col-span-7 relative bg-black flex items-center justify-center min-h-[340px]">
              <button
                type="button"
                onClick={() => setModalVideoId(null)}
                className="absolute top-4 left-4 z-30 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-full h-full max-w-[400px] mx-auto relative">
                <VideoScenePlayer
                  sceneTheme={modalVideo.sceneTheme}
                  videoUrl={modalVideo.videoUrl}
                  imageUrl={modalVideo.imageUrl}
                  audioUrl={modalVideo.audioUrl}
                  slideshowImages={modalVideo.slideshowImages}
                  durationSec={modalVideo.durationSec}
                  isActive={true}
                  isMuted={isMuted}
                  onToggleMute={onToggleMute}
                  tiktokVideoId={modalVideo.tiktokVideoId}
                  tiktokShareUrl={modalVideo.tiktokShareUrl}
                  onDoubleTapLike={() => onToggleLike(modalVideo.id)}
                />
              </div>

              {/* View Analytics & Promote Video Overlay Pills */}
              <div className="absolute bottom-14 left-4 right-4 z-30 flex items-center justify-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => {
                    setModalVideoId(null);
                    onOpenAnalytics();
                  }}
                  className="px-3.5 py-2 rounded-full bg-black/75 hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 border border-white/15"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  View Analytics
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalVideoId(null);
                    onOpenPromote();
                  }}
                  className="px-3.5 py-2 rounded-full bg-black/75 hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 border border-white/15"
                >
                  <Flame className="w-3.5 h-3.5 text-[#FE2C55]" />
                  Promote video
                </button>
              </div>
              <div className="absolute bottom-4 left-4 right-4 z-30 flex items-center justify-between text-[11px] font-bold text-white/80 pointer-events-none">
                <span>4K 60FPS</span>
                <span>HD</span>
              </div>
            </div>

            {/* Right Info + Comments Panel */}
            <div className="md:col-span-5 flex flex-col h-full border-t md:border-t-0 md:border-l border-zinc-200 dark:border-zinc-800">
              <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    initials={modalVideo.authorInitials}
                    gradient={modalVideo.authorAvatarBg}
                    imageUrl={
                      modalVideo.authorId === currentUser.id ||
                      modalVideo.authorUsername.toLowerCase() === currentUser.username.toLowerCase()
                        ? currentUser.avatarImage
                        : undefined
                    }
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{modalVideo.authorName}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {modalVideo.authorUsername} · {modalVideo.createdAt}
                    </p>
                  </div>
                </div>

                <p className="text-sm">{modalVideo.caption}</p>
                {modalVideo.location && (
                  <p className="text-xs text-zinc-500">📍 {modalVideo.location}</p>
                )}
                <p className="text-xs text-zinc-500">♪ {modalVideo.musicTitle}</p>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onToggleLike(modalVideo.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 ${
                      modalVideo.isLiked ? 'text-[#FE2C55]' : ''
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${modalVideo.isLiked ? 'fill-[#FE2C55]' : ''}`} />
                    {modalVideo.likes}
                  </button>
                  <div className="flex-1 flex items-center justify-between px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs text-zinc-500 min-w-0">
                    <span className="truncate">
                      https://www.tiktok.com/@{modalVideo.authorUsername}/video/{modalVideo.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `https://www.tiktok.com/@${modalVideo.authorUsername}/video/${modalVideo.id}`
                        );
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 1600);
                      }}
                      className="ml-2 font-semibold text-zinc-900 dark:text-white shrink-0 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedLink ? 'Copied' : 'Copy link'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 border-b border-zinc-200 dark:border-zinc-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setModalRightTab('comments')}
                  className={`py-3 border-b-2 ${
                    modalRightTab === 'comments'
                      ? 'border-zinc-900 dark:border-white'
                      : 'border-transparent text-zinc-500'
                  }`}
                >
                  Comments ({modalVideo.comments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalRightTab('videos')}
                  className={`py-3 border-b-2 ${
                    modalRightTab === 'videos'
                      ? 'border-zinc-900 dark:border-white'
                      : 'border-transparent text-zinc-500'
                  }`}
                >
                  Creator videos
                </button>
              </div>

              {modalRightTab === 'comments' ? (
                <>
                  <div className="flex-1 overflow-y-auto sleek-scroll p-4 space-y-3">
                    {modalVideo.comments.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center py-12 text-zinc-500 text-xs">
                        Start the conversation
                      </div>
                    ) : (
                      modalVideo.comments.map((cm) => (
                        <div key={cm.id} className="flex items-start gap-2.5">
                          <UserAvatar initials={cm.avatarInitials} gradient={cm.avatarBg} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold">{cm.displayName}</p>
                            <p className="text-sm mt-0.5">{cm.text}</p>
                            <p className="text-[11px] text-zinc-400 mt-0.5">{cm.timeAgo}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSubmitComment} className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
                    <input
                      type="text"
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      placeholder="Add comment..."
                      className="flex-1 h-9 px-3.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!commentDraft.trim()}
                      className="px-3.5 h-9 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Post
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 overflow-y-auto sleek-scroll p-3 grid grid-cols-3 gap-2 content-start">
                  {myVideos.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setModalVideoId(v.id);
                        setJustWatchedId(v.id);
                      }}
                      className="aspect-[3/4] rounded-lg overflow-hidden relative bg-zinc-900"
                    >
                      <SceneThumbnail theme={v.sceneTheme} imageUrl={v.imageUrl} videoUrl={v.videoUrl} className="w-full h-full" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
