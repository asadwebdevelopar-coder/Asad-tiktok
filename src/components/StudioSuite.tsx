import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Film,
  BarChart3,
  MessageSquare,
  Lightbulb,
  GraduationCap,
  CircleDollarSign,
  Music,
  Scissors,
  MessageSquarePlus,
  Plus,
  Upload as UploadIcon,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Heart,
  Trash2,
  Bookmark,
  Play,
  Pause,
  ArrowLeft,
  Check,
  X,
  Calendar,
  Sparkles,
  FileText,
  ExternalLink,
} from 'lucide-react';
import {
  SUGGESTED_LOCATIONS,
  ACADEMY_ARTICLES,
  ACADEMY_COURSES,
  ANALYTICS_SERIES,
  INSPIRATION_POSTS,
  INITIAL_SOUNDS,
  SOUND_PLAYLISTS,
  STUDIO_INSPIRATION_CATEGORIES,
} from '../data/mockData';
import {
  CommentItem,
  CreatorProfile,
  SoundTrack,
  StudioSection,
  VideoPost,
} from '../types/app';
import { TikTokLogo, UserAvatar, formatCompactNumber } from './CommonUI';
import { SceneThumbnail } from './VideoScenePlayer';
import { InteractiveMetricChart } from './StudioCharts';
import {
  awaitPendingMediaWrites,
  requestDurableStorage,
  saveMediaBlob,
} from '../utils/storage';

interface QueuedMediaItem {
  id: string;
  fileUrl: string | null;
  blobRef?: string;
  fileType: 'video' | 'image';
  fileName: string;
  sizeMb: number;
  durationSec: number;
  sceneTheme: VideoPost['sceneTheme'];
  caption: string;
}

interface StudioSuiteProps {
  activeSection: StudioSection;
  initialUploadTab?: 'videos' | 'photos';
  onSelectSection: (s: StudioSection) => void;
  onBackToApp: () => void;
  currentUser: CreatorProfile;
  posts: VideoPost[];
  comments: CommentItem[];
  onPublishPost: (post: Omit<VideoPost, 'id' | 'createdTimestamp' | 'comments'>) => void;
  onPublishBatchPosts?: (posts: Omit<VideoPost, 'id' | 'createdTimestamp' | 'comments'>[]) => void;
  onDeletePost: (postId: string) => void;
  onTogglePinPost: (postId: string) => void;
  onChangePrivacy: (postId: string, privacy: 'Everyone' | 'Friends' | 'Only me') => void;
  onToggleCommentLike: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  onReplyComment: (commentId: string, text: string) => void;
}

export function StudioSuite({
  activeSection,
  initialUploadTab,
  onSelectSection,
  onBackToApp,
  currentUser,
  posts,
  comments,
  onPublishPost,
  onPublishBatchPosts,
  onDeletePost,
  onTogglePinPost,
  onChangePrivacy,
  onToggleCommentLike,
  onDeleteComment,
  onReplyComment,
}: StudioSuiteProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Home & Analytics state
  const [dateRange, setDateRange] = useState<'7d' | '28d' | '60d'>('7d');
  const [activeMetric, setActiveMetric] = useState<'views' | 'profile' | 'likes'>('views');

  // Upload state (supports 1 or many queued videos/photos at once)
  const [uploadTab, setUploadTab] = useState<'videos' | 'photos'>(initialUploadTab || 'videos');
  const [showUnsavedBanner, setShowUnsavedBanner] = useState(true);
  const [isComposingPost, setIsComposingPost] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(100);
  const [queuedMedia, setQueuedMedia] = useState<QueuedMediaItem[]>([]);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [uploadLocation, setUploadLocation] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Technology');
  const [uploadPrivacy, setUploadPrivacy] = useState<'Everyone' | 'Friends' | 'Only me'>('Everyone');
  const [whenToPost, setWhenToPost] = useState<'now' | 'schedule'>('now');
  const [scheduledDate, setScheduledDate] = useState('2026-12-02T18:00');
  const [highQualityUpload, setHighQualityUpload] = useState(true);
  const [showMoreSettings, setShowMoreSettings] = useState(false);
  const [allowComment, setAllowComment] = useState(true);
  const [allowDuet, setAllowDuet] = useState(true);
  const [allowStitch, setAllowStitch] = useState(true);
  const [aiContentLabel, setAiContentLabel] = useState(false);
  const [copyrightCheckOn, setCopyrightCheckOn] = useState(true);
  const [contentCheckOn, setContentCheckOn] = useState(true);
  const [checkStillRunning, setCheckStillRunning] = useState(false);
  const [continuePostModalOpen, setContinuePostModalOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<'feed' | 'profile' | 'web'>('feed');
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [coverTimestamp, setCoverTimestamp] = useState('00:01');
  const [overlayText, setOverlayText] = useState('');
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [toastBanner, setToastBanner] = useState<{ msg: string; showFeedLink?: boolean } | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTimerRef = useRef<number | null>(null);

  const activeMedia = queuedMedia[activeMediaIndex] || queuedMedia[0] || null;
  const uploadCaption = activeMedia?.caption || '';
  const selectedFileUrl = activeMedia?.fileUrl || null;
  const selectedFileType = activeMedia?.fileType || null;
  const selectedFileName = activeMedia?.fileName || '';
  const selectedSceneTheme = activeMedia?.sceneTheme || 'coding_setup';
  const totalQueueSizeMb = Number(
    queuedMedia.reduce((acc, item) => acc + item.sizeMb, 0).toFixed(1)
  );

  const setUploadCaption = (updater: string | ((prev: string) => string)) => {
    setQueuedMedia((prev) => {
      if (prev.length === 0) return prev;
      const targetIdx = Math.min(activeMediaIndex, prev.length - 1);
      return prev.map((item, i) => {
        if (i !== targetIdx) return item;
        const nextCap = typeof updater === 'function' ? updater(item.caption) : updater;
        return { ...item, caption: nextCap };
      });
    });
  };

  useEffect(() => {
    if (initialUploadTab) setUploadTab(initialUploadTab);
  }, [initialUploadTab]);

  // Posts manager state
  const [postsSearch, setPostsSearch] = useState('');
  const [postsTab, setPostsTab] = useState<'posts' | 'drafts'>('posts');
  const [postsFilter, setPostsFilter] = useState<'all' | 'views' | 'likes' | 'comments'>('all');
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  const [deleteConfirmPostId, setDeleteConfirmPostId] = useState<string | null>(null);

  // Comments inbox state
  const [commentPostedBy, setCommentPostedBy] = useState<'all' | 'followers' | 'non-followers'>('all');
  const [postedByOpen, setPostedByOpen] = useState(false);
  const [followerPopOpen, setFollowerPopOpen] = useState(false);
  const [followerBuckets, setFollowerBuckets] = useState<string[]>([]);
  const [datePopOpen, setDatePopOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(31);
  const [commentSearch, setCommentSearch] = useState('');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  // Inspiration state
  const [inspoTab, setInspoTab] = useState<'Trending' | 'Recommended' | 'My inspiration'>('Trending');
  const [inspoMode, setInspoMode] = useState<'Posts' | 'Creators'>('Posts');
  const [inspoCat, setInspoCat] = useState('All');

  // Academy state
  const [academySearch, setAcademySearch] = useState('');
  const [academyArticleCat, setAcademyArticleCat] = useState('Recommended');
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);

  // Sounds state
  const [sounds, setSounds] = useState<SoundTrack[]>(INITIAL_SOUNDS);
  const [soundWelcomeOpen, setSoundWelcomeOpen] = useState(false);
  const [soundTypeTab, setSoundTypeTab] = useState<'song' | 'sfx'>('song');
  const [soundSearch, setSoundSearch] = useState('');
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<number | null>(null);

  // Feedback state
  const [fbSummary, setFbSummary] = useState('');
  const [fbEmail, setFbEmail] = useState('');
  const [fbDetails, setFbDetails] = useState('');
  const [fbScreenshots, setFbScreenshots] = useState<string[]>([]);
  const [fbSubmitted, setFbSubmitted] = useState(false);

  // Smart split state
  const [smartSplitFile, setSmartSplitFile] = useState<string | null>(null);

  const isOwnPost = (p: VideoPost) =>
    p.authorId === currentUser.id ||
    (currentUser.id === 'me' && p.authorId === 'me') ||
    p.authorUsername.toLowerCase() === currentUser.username.toLowerCase();
  const myPosts = posts.filter((p) => isOwnPost(p) && !p.isDraft);
  const myDrafts = posts.filter((p) => isOwnPost(p) && p.isDraft);

  const showToast = (msg: string, showFeedLink = false) => {
    setToastBanner({ msg, showFeedLink });
    setTimeout(() => setToastBanner(null), 4000);
  };

  // Play synthesized Web Audio preview for Royalty-Free Sounds
  const togglePlaySound = (track: SoundTrack) => {
    if (audioTimerRef.current) {
      window.clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (playingSoundId === track.id) {
      setPlayingSoundId(null);
      return;
    }
    setPlayingSoundId(track.id);
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      const notes = track.type === 'sfx' ? [523.25, 659.25] : [261.63, 329.63, 392.0, 523.25];
      let step = 0;
      const playNote = () => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.style.includes('Electronic') ? 'sawtooth' : 'triangle';
        osc.frequency.value = notes[step % notes.length];
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.26);
        step++;
      };
      playNote();
      audioTimerRef.current = window.setInterval(playNote, Math.round(60000 / track.tempo));
    } catch {
      // Ignore audio context block if not permitted
    }
  };

  const startProgressAndChecks = () => {
    if (uploadTimerRef.current) window.clearInterval(uploadTimerRef.current);
    setUploadProgress(20);
    setCheckStillRunning(true);

    let prog = 20;
    uploadTimerRef.current = window.setInterval(() => {
      prog = Math.min(100, prog + 20);
      setUploadProgress(prog);
      if (prog >= 100 && uploadTimerRef.current) {
        window.clearInterval(uploadTimerRef.current);
        uploadTimerRef.current = null;
      }
    }, 110);

    setTimeout(() => {
      setCheckStillRunning(false);
    }, 2200);
  };

  const appendFilesToQueue = (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const newItems: QueuedMediaItem[] = files.map((file, idx) => {
      const url = URL.createObjectURL(file);
      const mb = Math.max(1.2, Number((file.size / (1024 * 1024)).toFixed(1)));
      const isImage =
        file.type.startsWith('image/') ||
        /\.(png|jpe?g|gif|webp|avif|bmp|heic)$/i.test(file.name);
      const itemId = `qm-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;

      if (!isImage) {
        const probe = document.createElement('video');
        probe.preload = 'metadata';
        probe.src = url;
        probe.onloadedmetadata = () => {
          if (Number.isFinite(probe.duration) && probe.duration > 0) {
            const dur = Math.round(probe.duration);
            setQueuedMedia((prev) =>
              prev.map((m) => (m.id === itemId ? { ...m, durationSec: dur } : m))
            );
          }
        };
      }

      void saveMediaBlob(itemId, file, url);

      return {
        id: itemId,
        fileUrl: url,
        blobRef: itemId,
        fileType: isImage ? 'image' : 'video',
        fileName: file.name,
        sizeMb: mb,
        durationSec: isImage ? 12 : 15,
        sceneTheme: 'coding_setup',
        caption: file.name.replace(/\.[^.]+$/, ''),
      };
    });

    setQueuedMedia((prev) => {
      const next = [...prev, ...newItems];
      setActiveMediaIndex(prev.length);
      return next;
    });
    setIsComposingPost(true);
    setShowUnsavedBanner(false);
    startProgressAndChecks();
  };

  const handleUseSampleMedia = (
    samples: { title: string; theme: VideoPost['sceneTheme']; category: string }[]
  ) => {
    const newItems: QueuedMediaItem[] = samples.map((s, idx) => ({
      id: `qm-sample-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      fileUrl: null,
      fileType: uploadTab === 'photos' ? 'image' : 'video',
      fileName: `${s.title.toLowerCase().replace(/\s+/g, '_')}.mp4`,
      sizeMb: 14.8,
      durationSec: 15,
      sceneTheme: s.theme,
      caption: `${s.title} #fyp #trending`,
    }));

    if (samples[0]) setUploadCategory(samples[0].category);
    setQueuedMedia((prev) => {
      const next = [...prev, ...newItems];
      setActiveMediaIndex(prev.length);
      return next;
    });
    setIsComposingPost(true);
    setShowUnsavedBanner(false);
    startProgressAndChecks();
  };

  const removeQueuedItem = (id: string) => {
    setQueuedMedia((prev) => {
      const next = prev.filter((m) => m.id !== id);
      if (next.length === 0) {
        setIsComposingPost(false);
        setActiveMediaIndex(0);
      } else {
        setActiveMediaIndex((idx) => Math.min(idx, next.length - 1));
      }
      return next;
    });
  };

  const handleFileUploadSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      appendFilesToQueue(e.target.files);
    }
    e.target.value = '';
  };

  const resetComposer = () => {
    setUploadLocation('');
    setOverlayText('');
    setQueuedMedia([]);
    setActiveMediaIndex(0);
    setIsComposingPost(false);
    setContinuePostModalOpen(false);
  };

  const commitPost = async (asDraft = false) => {
    const itemsToPublish: QueuedMediaItem[] =
      queuedMedia.length > 0
        ? queuedMedia
        : [
            {
              id: 'fallback',
              fileUrl: null,
              fileType: 'video',
              fileName: 'untitled.mp4',
              sizeMb: 12.4,
              durationSec: 15,
              sceneTheme: 'coding_setup',
              caption: 'Untitled post',
            },
          ];

    await awaitPendingMediaWrites(itemsToPublish.map((i) => i.blobRef));
    void requestDurableStorage();

    const builtPosts: Omit<VideoPost, 'id' | 'createdTimestamp' | 'comments'>[] =
      itemsToPublish.map((item) => {
        const rawCaption =
          item.caption.trim() || item.fileName.replace(/\.[^.]+$/, '') || 'Untitled post';
        const extractedTags = Array.from(rawCaption.matchAll(/#([a-zA-Z0-9_]+)/g)).map(
          (m) => m[1]
        );
        const cleanCaption = rawCaption.replace(/#[a-zA-Z0-9_]+/g, '').trim() || rawCaption;

        return {
          authorId: currentUser.id || 'me',
          authorUsername: currentUser.username,
          authorName: currentUser.displayName,
          authorAvatarBg: currentUser.avatarBg,
          authorInitials: currentUser.avatarInitials,
          authorVerified: currentUser.verified,
          caption: cleanCaption,
          hashtags:
            extractedTags.length > 0
              ? extractedTags
              : ['fyp', 'viral', uploadCategory.toLowerCase().replace(/\s+/g, '')],
          musicTitle: `Original Sound - ${currentUser.displayName}`,
          category: uploadCategory,
          durationSec: item.durationSec || 15,
          sceneTheme: item.sceneTheme,
          videoUrl: item.fileType === 'video' && item.fileUrl ? item.fileUrl : undefined,
          imageUrl: item.fileType === 'image' && item.fileUrl ? item.fileUrl : undefined,
          blobRef: item.blobRef,
          mediaKind: item.fileType,
          views: asDraft ? 0 : 1,
          likes: 0,
          commentsCount: 0,
          bookmarks: 0,
          shares: 0,
          isLiked: false,
          isBookmarked: false,
          isFollowingAuthor: false,
          privacy: uploadPrivacy,
          aiLabel: aiContentLabel,
          location: uploadLocation || undefined,
          underReview: !asDraft,
          allowComment,
          allowDuet,
          allowStitch,
          isDraft: asDraft,
          scheduledAt: whenToPost === 'schedule' ? scheduledDate : undefined,
          createdAt: asDraft ? 'Draft saved' : 'Just now',
        };
      });

    if (onPublishBatchPosts) {
      onPublishBatchPosts(builtPosts);
    } else {
      builtPosts.forEach((p) => onPublishPost(p));
    }

    const count = builtPosts.length;
    resetComposer();
    if (asDraft) {
      showToast(count > 1 ? `${count} drafts saved` : 'Draft saved');
      setPostsTab('drafts');
    } else {
      showToast(count > 1 ? `${count} videos published` : 'Video published', true);
      setPostsTab('posts');
    }
    onSelectSection('posts');
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadProgress < 100) return;
    if (queuedMedia.length <= 1 && (copyrightCheckOn || contentCheckOn) && checkStillRunning) {
      setContinuePostModalOpen(true);
      return;
    }
    commitPost(false);
  };

  const exportAnalyticsCsv = () => {
    const rows = [
      ['Date', 'Video Views', 'Profile Views', 'Likes'],
      ...ANALYTICS_SERIES[dateRange].map((d) => [d.date, d.views, d.profile, d.likes]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tiktok-studio-analytics-${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sidebarItems: { id: StudioSection; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-[18px] h-[18px]" /> },
    { id: 'posts', label: 'Posts', icon: <Film className="w-[18px] h-[18px]" /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
    { id: 'comments', label: 'Comments', icon: <MessageSquare className="w-[18px] h-[18px]" /> },
    { id: 'inspiration', label: 'Inspiration', icon: <Lightbulb className="w-[18px] h-[18px]" /> },
    { id: 'academy', label: 'Creator Academy', icon: <GraduationCap className="w-[18px] h-[18px]" /> },
    { id: 'monetization', label: 'Monetization', icon: <CircleDollarSign className="w-[18px] h-[18px]" /> },
    { id: 'sounds', label: 'Royalty-free sounds', icon: <Music className="w-[18px] h-[18px]" /> },
    { id: 'smartsplit', label: 'Smart Split', icon: <Scissors className="w-[18px] h-[18px]" /> },
    { id: 'feedback', label: 'Feedback', icon: <MessageSquarePlus className="w-[18px] h-[18px]" /> },
  ];

  const filteredComments = comments.filter((c) => {
    if (commentPostedBy === 'followers' && !c.isFollower) return false;
    if (commentPostedBy === 'non-followers' && c.isFollower) return false;
    if (followerBuckets.length > 0) {
      const matchBucket = followerBuckets.some((b) => {
        if (b === '<5K') return c.followerCount < 5000;
        if (b === '5K-10K') return c.followerCount >= 5000 && c.followerCount <= 10000;
        if (b === '10K-100K') return c.followerCount > 10000 && c.followerCount <= 100000;
        if (b === '>100K') return c.followerCount > 100000;
        return true;
      });
      if (!matchBucket) return false;
    }
    if (commentSearch.trim()) {
      const q = commentSearch.toLowerCase();
      if (!c.text.toLowerCase().includes(q) && !c.username.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const filteredPosts = myPosts
    .filter((p) => {
      if (postsSearch.trim()) {
        return p.caption.toLowerCase().includes(postsSearch.toLowerCase());
      }
      return true;
    })
    .sort((a, b) => {
      if (postsFilter === 'views') return b.views - a.views;
      if (postsFilter === 'likes') return b.likes - a.likes;
      if (postsFilter === 'comments') return b.commentsCount - a.commentsCount;
      return b.createdTimestamp - a.createdTimestamp;
    });

  return (
    <div className="min-h-screen w-full bg-[#F8F8F9] dark:bg-[#0D0D10] text-zinc-900 dark:text-white flex flex-col">
      {/* Studio Top Bar */}
      <header className="h-14 px-4 md:px-6 bg-white dark:bg-[#141418] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Asad TikTok</span>
          </button>
          <TikTokLogo size={24} wordmarkText="Asad TikTok Studio" />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectSection('upload')}
            className="h-9 px-3.5 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Upload</span>
          </button>
          <UserAvatar
            initials={currentUser.avatarInitials}
            gradient={currentUser.avatarBg}
            imageUrl={currentUser.avatarImage}
            size="sm"
          />
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Studio Left Rail (Desktop) + Horizontal Nav (Mobile) */}
        <aside
          className={`bg-white dark:bg-[#141418] border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 shrink-0 ${
            sidebarCollapsed ? 'md:w-16' : 'md:w-56'
          } transition-all duration-200`}
        >
          <div className="p-2 md:p-3 flex md:flex-col gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onSelectSection('upload')}
              className={`hidden md:flex items-center justify-center gap-2 h-10 rounded-lg font-semibold text-sm mb-2 transition-colors ${
                activeSection === 'upload'
                  ? 'bg-[#FE2C55] text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              <Plus className="w-4 h-4" />
              {!sidebarCollapsed && <span>Upload</span>}
            </button>

            {sidebarItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  if (item.id === 'sounds') setSoundWelcomeOpen(true);
                }}
                title={item.label}
                className={`flex items-center gap-3 px-3 h-10 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  activeSection === item.id
                    ? 'bg-rose-500/10 text-[#FE2C55] font-semibold'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5'
                }`}
              >
                {item.icon}
                {!sidebarCollapsed && <span>{item.label}</span>}
              </button>
            ))}
          </div>

          <div className="hidden md:flex p-3 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 text-zinc-500"
              aria-label="Toggle studio sidebar"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* Studio Main Viewport */}
        <main className="flex-1 p-4 md:p-7 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* 1. UPLOAD VIEW */}
            {activeSection === 'upload' && (
              <div className="space-y-4">
                <div className="flex items-center gap-6 border-b border-zinc-200 dark:border-zinc-800">
                  {(['videos', 'photos'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setUploadTab(t)}
                      className={`pb-3 text-sm font-bold capitalize border-b-2 transition-colors ${
                        uploadTab === t
                          ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                          : 'border-transparent text-zinc-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {showUnsavedBanner && !isComposingPost && (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 text-sm">
                    <span>A video you were editing wasn&apos;t saved. Continue editing?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowUnsavedBanner(false)}
                        className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
                      >
                        Discard
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQueuedMedia([
                            {
                              id: `qm-draft-${Date.now()}`,
                              fileUrl: null,
                              fileType: 'video',
                              fileName: 'draft_video_1130.mp4',
                              sizeMb: 18.4,
                              durationSec: 15,
                              sceneTheme: 'coding_setup',
                              caption: 'New coding showcase #webdev #fyp',
                            },
                          ]);
                          setActiveMediaIndex(0);
                          setIsComposingPost(true);
                          setShowUnsavedBanner(false);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black text-xs font-semibold"
                      >
                        Continue
                      </button>
                    </div>
                  </div>
                )}

                <input
                  id="studio-media-file-input"
                  ref={uploadInputRef}
                  type="file"
                  multiple
                  accept={uploadTab === 'videos' ? 'video/*,.mp4,.mov,.webm' : 'image/*'}
                  onChange={handleFileUploadSelect}
                  className="sr-only"
                />

                {!isComposingPost ? (
                  <div className="space-y-4">
                    {/* Top Smart Split Promo Banner */}
                    <div className="rounded-xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-display font-bold text-sm">1 long video, multiple viral clips</p>
                        <p className="text-xs text-zinc-500">
                          Be as productive as a professional team with Smart Split to turn your long videos into shareable clips.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectSection('smartsplit')}
                        className="px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold"
                      >
                        Try now →
                      </button>
                    </div>

                    {/* Dropzone Card */}
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (e.dataTransfer.files?.length) {
                          appendFilesToQueue(e.dataTransfer.files);
                        }
                      }}
                      className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-6 space-y-6"
                    >
                      <label
                        htmlFor="studio-media-file-input"
                        className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl py-14 px-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-[#FE2C55] transition-colors bg-zinc-50 dark:bg-zinc-900/40"
                      >
                        <UploadIcon className="w-10 h-10 text-zinc-400 mb-3" />
                        <p className="font-display font-bold text-lg">
                          Select {uploadTab === 'videos' ? 'one or multiple videos' : 'one or multiple photos'} to upload
                        </p>
                        <p className="text-xs text-zinc-500 mt-1 mb-5">
                          Drag and drop multiple files here or select as many as you want
                        </p>
                        <span className="px-8 py-2.5 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold transition-colors">
                          Select {uploadTab === 'videos' ? 'videos' : 'photos'}
                        </span>
                      </label>

                      {/* Quick Sample Clips for instant single or batch posting */}
                      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                        <span className="text-zinc-500">Or create from sample clips:</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleUseSampleMedia([
                              { title: 'Dev Setup Showcase', theme: 'coding_setup', category: 'Technology' },
                            ])
                          }
                          className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-semibold"
                        >
                          Dev Setup Clip
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUseSampleMedia([
                              { title: 'Sunset Drift Edit', theme: 'sunset_drift', category: 'Daily Life' },
                            ])
                          }
                          className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-semibold"
                        >
                          Sunset Drift Clip
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUseSampleMedia([
                              { title: '3D Character Animation', theme: 'cartoon', category: 'Comedy' },
                            ])
                          }
                          className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-semibold"
                        >
                          Animation Clip
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUseSampleMedia([
                              { title: 'Dev Setup Showcase', theme: 'coding_setup', category: 'Technology' },
                              { title: 'Sunset Drift Edit', theme: 'sunset_drift', category: 'Daily Life' },
                              { title: '3D Character Animation', theme: 'cartoon', category: 'Comedy' },
                            ])
                          }
                          className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-[#FE2C55] hover:bg-rose-500/20 font-semibold"
                        >
                          + Add all 3 clips
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500">
                        <div>
                          <p className="font-semibold text-zinc-800 dark:text-zinc-200">Size and duration</p>
                          <p className="mt-0.5">Maximum size: 30 GB, video duration: 60 minutes.</p>
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-800 dark:text-zinc-200">File formats</p>
                          <p className="mt-0.5">Recommended: “.mp4”. Other major formats are supported.</p>
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-800 dark:text-zinc-200">Video resolutions</p>
                          <p className="mt-0.5">High resolution recommended: 1080p, 1440p, 4K.</p>
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-800 dark:text-zinc-200">Aspect ratios</p>
                          <p className="mt-0.5">Recommended: 16:9 for landscape, 9:16 for vertical.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Stage 2: Exact TikTok Studio Upload & Multi-Post Composer */
                  <form
                    onSubmit={handlePublish}
                    className="space-y-4"
                  >
                    {/* Top File Status, Batch Queue Strip & Progress Card */}
                    <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-4 md:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <p className="text-base font-display font-bold truncate">
                            {queuedMedia.length > 1
                              ? `${queuedMedia.length} ${uploadTab} ready to post`
                              : selectedFileName || '1128.mp4'}
                          </p>
                          <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold text-zinc-500">
                            1080P
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="studio-media-file-input"
                            className="px-3.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add more</span>
                          </label>
                          {uploadProgress < 100 ? (
                            <button
                              type="button"
                              onClick={resetComposer}
                              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={resetComposer}
                              className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-700"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        {uploadProgress < 100 ? (
                          <span className="text-zinc-500 tabular-nums">
                            {((totalQueueSizeMb * uploadProgress) / 100).toFixed(2)}MB/{totalQueueSizeMb}MB · {Math.max(1, Math.ceil((100 - uploadProgress) / 18))} seconds left
                          </span>
                        ) : (
                          <span className="text-emerald-500 font-semibold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Uploaded {queuedMedia.length > 1 ? `${queuedMedia.length} files ` : ''}({totalQueueSizeMb}MB)
                          </span>
                        )}
                        <span className="font-bold tabular-nums">{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-1 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${
                            uploadProgress < 100 ? 'bg-blue-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>

                      {/* Multi-Video Queue Thumbnail Strip */}
                      {queuedMedia.length > 1 && (
                        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
                          {queuedMedia.map((item, idx) => (
                            <div
                              key={item.id}
                              className={`relative shrink-0 w-20 rounded-xl overflow-hidden border-2 transition-colors ${
                                idx === activeMediaIndex
                                  ? 'border-[#FE2C55]'
                                  : 'border-zinc-200 dark:border-zinc-700'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setActiveMediaIndex(idx)}
                                className="w-full aspect-[3/4] block bg-zinc-900 relative"
                              >
                                <SceneThumbnail
                                  theme={item.sceneTheme}
                                  imageUrl={item.fileType === 'image' ? item.fileUrl || undefined : undefined}
                                  videoUrl={item.fileType === 'video' ? item.fileUrl || undefined : undefined}
                                  className="w-full h-full"
                                />
                                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold">
                                  #{idx + 1}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => removeQueuedItem(item.id)}
                                aria-label="Remove video"
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-[#FE2C55]"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <label
                            htmlFor="studio-media-file-input"
                            className="shrink-0 w-20 aspect-[3/4] rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-zinc-500 hover:border-[#FE2C55] hover:text-[#FE2C55] cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* 2-Column Details + Phone Preview */}
                    <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 md:p-6">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                        {/* Left Column: Details, Cover, Location, Settings, Checks */}
                        <div className="lg:col-span-8 space-y-6">
                          <div className="space-y-4">
                            <h3 className="font-display font-bold text-base">Details</h3>

                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">Description</label>
                                <span className="text-xs text-zinc-400 tabular-nums">{uploadCaption.length}/4000</span>
                              </div>
                              <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                                <textarea
                                  rows={3}
                                  maxLength={4000}
                                  value={uploadCaption}
                                  onChange={(e) => setUploadCaption(e.target.value)}
                                  placeholder="Share more about your video here..."
                                  className="w-full p-3 bg-transparent text-sm focus:outline-none resize-none"
                                />
                                <div className="px-3 pb-2.5 flex items-center gap-3 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                                  <button
                                    type="button"
                                    onClick={() => setUploadCaption((c) => `${c} #fyp`.trim())}
                                    className="hover:text-zinc-900 dark:hover:text-white"
                                  >
                                    # Hashtags
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setUploadCaption((c) => `${c} @${currentUser.username}`.trim())}
                                    className="hover:text-zinc-900 dark:hover:text-white"
                                  >
                                    @ Mention
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Cover Thumbnail Picker */}
                            <div>
                              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-2">Cover</p>
                              <div className="relative w-24 h-32 rounded-xl overflow-hidden bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                                {uploadProgress < 100 ? (
                                  <div className="w-full h-full flex items-center justify-center text-[11px] text-white/75">
                                    Uploading...
                                  </div>
                                ) : selectedFileType === 'image' && selectedFileUrl ? (
                                  <img src={selectedFileUrl} alt="Cover" className="w-full h-full object-cover" />
                                ) : selectedFileType === 'video' && selectedFileUrl ? (
                                  <video src={selectedFileUrl} className="w-full h-full object-cover" muted />
                                ) : (
                                  <SceneThumbnail theme={selectedSceneTheme} className="w-full h-full" />
                                )}
                                <button
                                  type="button"
                                  onClick={() => setCoverModalOpen(true)}
                                  className="absolute inset-x-0 bottom-0 py-1.5 bg-black/65 text-white text-[11px] font-semibold hover:bg-black/80"
                                >
                                  Edit cover
                                </button>
                              </div>
                            </div>

                            {/* Location Search & Quick Chips */}
                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">Location</p>
                              <div className="relative">
                                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-3" />
                                <input
                                  type="text"
                                  value={uploadLocation || locationSearch}
                                  onChange={(e) => {
                                    setUploadLocation(e.target.value);
                                    setLocationSearch(e.target.value);
                                  }}
                                  placeholder="Search locations"
                                  className="w-full h-9 pl-9 pr-8 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none"
                                />
                                {uploadLocation && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setUploadLocation('');
                                      setLocationSearch('');
                                    }}
                                    className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-700"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {SUGGESTED_LOCATIONS.map((loc) => (
                                  <button
                                    key={loc}
                                    type="button"
                                    onClick={() => setUploadLocation(loc === uploadLocation ? '' : loc)}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                                      uploadLocation === loc
                                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                                    }`}
                                  >
                                    {loc}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Settings Block */}
                          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
                            <h3 className="font-display font-bold text-base">Settings</h3>

                            <div className="space-y-1.5">
                              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">When to post</p>
                              <div className="flex flex-wrap items-center gap-5 text-sm">
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="radio"
                                    name="whenToPost"
                                    checked={whenToPost === 'now'}
                                    onChange={() => setWhenToPost('now')}
                                    className="accent-[#FE2C55]"
                                  />
                                  <span>Now</span>
                                </label>
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="radio"
                                    name="whenToPost"
                                    checked={whenToPost === 'schedule'}
                                    onChange={() => setWhenToPost('schedule')}
                                    className="accent-[#FE2C55]"
                                  />
                                  <span>Schedule</span>
                                </label>
                                {whenToPost === 'schedule' && (
                                  <input
                                    type="datetime-local"
                                    value={scheduledDate}
                                    onChange={(e) => setScheduledDate(e.target.value)}
                                    className="h-8 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
                                  />
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1.5">
                                  Who can see this post
                                </label>
                                <select
                                  value={uploadPrivacy}
                                  onChange={(e) =>
                                    setUploadPrivacy(e.target.value as 'Everyone' | 'Friends' | 'Only me')
                                  }
                                  className="w-full h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
                                >
                                  <option value="Everyone">Everyone</option>
                                  <option value="Friends">Friends</option>
                                  <option value="Only me">Only me</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1.5">
                                  Category
                                </label>
                                <select
                                  value={uploadCategory}
                                  onChange={(e) => setUploadCategory(e.target.value)}
                                  className="w-full h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
                                >
                                  <option>Technology</option>
                                  <option>Comedy</option>
                                  <option>Education</option>
                                  <option>Daily Life</option>
                                  <option>Games</option>
                                  <option>Outfit</option>
                                </select>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-4">
                              <div>
                                <p className="text-xs font-semibold">High-quality uploads</p>
                                <p className="text-[11px] text-zinc-500">HD by default when you post from Web Studio</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setHighQualityUpload((v) => !v)}
                                className={`w-10 h-5 rounded-full relative transition-colors ${
                                  highQualityUpload ? 'bg-teal-500' : 'bg-zinc-300 dark:bg-zinc-700'
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                                    highQualityUpload ? 'left-5.5' : 'left-0.5'
                                  }`}
                                />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setShowMoreSettings((s) => !s)}
                              className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1"
                            >
                              <span>Show {showMoreSettings ? 'less' : 'more'}</span>
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMoreSettings ? 'rotate-180' : ''}`} />
                            </button>

                            {showMoreSettings && (
                              <div className="space-y-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                                <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
                                  <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={allowComment}
                                      onChange={(e) => setAllowComment(e.target.checked)}
                                      className="accent-[#FE2C55]"
                                    />
                                    <span>Allow Comment</span>
                                  </label>
                                  <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={allowDuet}
                                      onChange={(e) => setAllowDuet(e.target.checked)}
                                      className="accent-[#FE2C55]"
                                    />
                                    <span>Allow Duet</span>
                                  </label>
                                  <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={allowStitch}
                                      onChange={(e) => setAllowStitch(e.target.checked)}
                                      className="accent-[#FE2C55]"
                                    />
                                    <span>Allow Stitch</span>
                                  </label>
                                </div>
                                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={aiContentLabel}
                                    onChange={(e) => setAiContentLabel(e.target.checked)}
                                    className="accent-[#FE2C55]"
                                  />
                                  <span>AI-generated content</span>
                                </label>
                              </div>
                            )}
                          </div>

                          {/* Checks Block */}
                          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                            <h3 className="font-display font-bold text-base">Checks</h3>

                            <div className="flex items-center justify-between gap-4">
                              <div>
                                <p className="text-xs font-semibold">Music copyright check</p>
                                <p className="text-[11px] text-zinc-500">
                                  {copyrightCheckOn
                                    ? checkStillRunning
                                      ? 'Checking in progress. This will take about 30 seconds.'
                                      : 'No issues found. Your video can be posted.'
                                    : 'Turned off'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setCopyrightCheckOn((v) => !v)}
                                className={`w-10 h-5 rounded-full relative transition-colors ${
                                  copyrightCheckOn ? 'bg-teal-500' : 'bg-zinc-300 dark:bg-zinc-700'
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                                    copyrightCheckOn ? 'left-5.5' : 'left-0.5'
                                  }`}
                                />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-4">
                              <div>
                                <p className="text-xs font-semibold">Content check lite</p>
                                <p className="text-[11px] text-zinc-500">
                                  {contentCheckOn
                                    ? checkStillRunning
                                      ? 'Checking in progress. This will take about 10 minutes.'
                                      : 'No issues found.'
                                    : 'Turned off'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setContentCheckOn((v) => !v)}
                                className={`w-10 h-5 rounded-full relative transition-colors ${
                                  contentCheckOn ? 'bg-teal-500' : 'bg-zinc-300 dark:bg-zinc-700'
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                                    contentCheckOn ? 'left-5.5' : 'left-0.5'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* Action Buttons: Post / Post all | Save draft | Discard */}
                          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                            <button
                              type="submit"
                              disabled={uploadProgress < 100}
                              className="h-10 px-9 rounded-lg bg-[#FE2C55] text-white text-sm font-semibold disabled:opacity-40 hover:bg-[#e8254b]"
                            >
                              {queuedMedia.length > 1
                                ? whenToPost === 'schedule'
                                  ? `Schedule all (${queuedMedia.length})`
                                  : `Post all (${queuedMedia.length})`
                                : whenToPost === 'schedule'
                                ? 'Schedule'
                                : 'Post'}
                            </button>
                            <button
                              type="button"
                              onClick={() => commitPost(true)}
                              className="h-10 px-6 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-700"
                            >
                              {queuedMedia.length > 1 ? `Save all drafts (${queuedMedia.length})` : 'Save draft'}
                            </button>
                            <button
                              type="button"
                              onClick={resetComposer}
                              className="h-10 px-6 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-700"
                            >
                              Discard
                            </button>
                          </div>
                        </div>

                        {/* Right Column: Feed | Profile | Web Phone Preview */}
                        <div className="lg:col-span-4 flex flex-col items-center">
                          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 mb-3 text-xs font-semibold">
                            {(['feed', 'profile', 'web'] as const).map((pt) => (
                              <button
                                key={pt}
                                type="button"
                                onClick={() => setPreviewTab(pt)}
                                className={`px-3 py-1 rounded-md capitalize transition-colors ${
                                  previewTab === pt
                                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                                    : 'text-zinc-500'
                                }`}
                              >
                                {pt}
                              </button>
                            ))}
                          </div>

                          <div
                            className={`rounded-[28px] border-4 border-zinc-800 bg-black overflow-hidden relative shadow-xl ${
                              previewTab === 'web' ? 'w-full aspect-video rounded-xl' : 'w-60 aspect-[9/16]'
                            }`}
                          >
                            {uploadProgress < 100 ? (
                              <div className="w-full h-full flex flex-col items-center justify-center text-white/75 text-xs gap-2">
                                <span className="w-6 h-6 border-2 border-white/25 border-t-[#FE2C55] rounded-full animate-spin" />
                                <span>Uploading...</span>
                              </div>
                            ) : previewTab === 'profile' ? (
                              <div className="w-full h-full bg-white text-zinc-900 p-3 flex flex-col">
                                <div className="flex flex-col items-center pt-4 pb-3 border-b border-zinc-100">
                                  <UserAvatar
                                    initials={currentUser.avatarInitials}
                                    gradient={currentUser.avatarBg}
                                    imageUrl={currentUser.avatarImage}
                                    size="md"
                                  />
                                  <p className="text-xs font-bold mt-1.5">{currentUser.displayName}</p>
                                  <p className="text-[10px] text-zinc-400">@{currentUser.username}</p>
                                </div>
                                <div className="grid grid-cols-3 gap-1 pt-2">
                                  <div className="aspect-[3/4] rounded overflow-hidden bg-zinc-900">
                                    {selectedFileType === 'video' && selectedFileUrl ? (
                                      <video src={selectedFileUrl} muted className="w-full h-full object-cover" />
                                    ) : selectedFileType === 'image' && selectedFileUrl ? (
                                      <img src={selectedFileUrl} alt="Preview" className="w-full h-full object-cover" />
                                    ) : (
                                      <SceneThumbnail theme={selectedSceneTheme} className="w-full h-full" />
                                    )}
                                  </div>
                                  <div className="aspect-[3/4] rounded bg-zinc-100" />
                                  <div className="aspect-[3/4] rounded bg-zinc-100" />
                                </div>
                              </div>
                            ) : (
                              <>
                                {selectedFileType === 'video' && selectedFileUrl ? (
                                  <video
                                    src={selectedFileUrl}
                                    autoPlay
                                    loop
                                    muted
                                    playsInline
                                    className="w-full h-full object-cover"
                                  />
                                ) : selectedFileType === 'image' && selectedFileUrl ? (
                                  <img
                                    src={selectedFileUrl}
                                    alt="Upload preview"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <SceneThumbnail theme={selectedSceneTheme} className="w-full h-full" />
                                )}

                                {previewTab === 'feed' && (
                                  <div className="absolute top-3 inset-x-0 flex items-center justify-center gap-3 text-[11px] font-bold text-white/85 drop-shadow">
                                    <span>Following</span>
                                    <span className="text-white underline underline-offset-4">For You</span>
                                  </div>
                                )}

                                {overlayText && (
                                  <div className="absolute inset-x-4 top-1/3 text-center">
                                    <span className="px-2.5 py-1 rounded bg-white text-black text-xs font-bold shadow">
                                      {overlayText}
                                    </span>
                                  </div>
                                )}

                                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/40 to-transparent text-white space-y-1">
                                  <p className="text-xs font-bold">{currentUser.displayName}</p>
                                  <p className="text-[11px] line-clamp-2 text-white/90">
                                    {uploadCaption || 'Your caption preview...'}
                                  </p>
                                  {uploadLocation && (
                                    <p className="text-[10px] text-white/75">📍 {uploadLocation}</p>
                                  )}
                                  <p className="text-[10px] text-white/70">♪ Original Sound - {currentUser.displayName}</p>
                                </div>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-3 mt-3">
                            <button
                              type="button"
                              onClick={() => setCoverModalOpen(true)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-[11px] font-semibold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectSection('sounds')}
                              className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-[11px] font-semibold"
                            >
                              Sounds
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowTextEditor((t) => !t)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-[11px] font-semibold"
                            >
                              Text
                            </button>
                          </div>

                          {showTextEditor && (
                            <input
                              type="text"
                              value={overlayText}
                              onChange={(e) => setOverlayText(e.target.value)}
                              placeholder="Add text sticker..."
                              className="mt-2 w-60 h-8 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* 2. HOME OVERVIEW */}
            {activeSection === 'home' && (
              <div className="space-y-6">
                {/* Profile Strip */}
                <div className="flex items-center gap-4">
                  <UserAvatar
                    initials={currentUser.avatarInitials}
                    gradient={currentUser.avatarBg}
                    imageUrl={currentUser.avatarImage}
                    size="lg"
                  />
                  <div>
                    <p className="font-display font-bold text-base">{currentUser.username}</p>
                    <p className="text-xs text-zinc-500 truncate max-w-md">{currentUser.bio}</p>
                    <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                      Likes {currentUser.likes} · Followers {currentUser.followers} · Following{' '}
                      {currentUser.following}
                    </p>
                  </div>
                </div>

                {/* Key Metrics Card */}
                <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base">Key metrics</h2>
                    <select
                      value={dateRange}
                      onChange={(e) => setDateRange(e.target.value as '7d' | '28d' | '60d')}
                      className="h-8 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-semibold border border-zinc-200 dark:border-zinc-700"
                    >
                      <option value="7d">Last 7 days</option>
                      <option value="28d">Last 28 days</option>
                      <option value="60d">Last 60 days</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      { id: 'views' as const, label: 'Video views', val: '2K', delta: '+271 (15.5%)', pos: true },
                      { id: 'profile' as const, label: 'Profile views', val: '29', delta: '-5 (-14.7%)', pos: false },
                      { id: 'likes' as const, label: 'Likes', val: '132', delta: '0 (0.0%)', pos: true },
                      { id: 'views' as const, label: 'Comments', val: String(comments.length), delta: '+2 (18.2%)', pos: true },
                      { id: 'likes' as const, label: 'Shares', val: '14', delta: '+4 (12.0%)', pos: true },
                      { id: 'profile' as const, label: 'Est. rewards', val: '$0.00', delta: '0 (0.0%)', pos: true },
                    ].map((kpi, idx) => (
                      <button
                        key={kpi.label}
                        type="button"
                        onClick={() => setActiveMetric(kpi.id)}
                        className={`p-3 rounded-xl text-left border transition-colors ${
                          idx === 0 && activeMetric === 'views'
                            ? 'border-blue-500 bg-blue-500/5'
                            : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <p className="text-xs text-zinc-500">{kpi.label}</p>
                        <p className="font-display font-bold text-xl mt-1 tabular-nums">{kpi.val}</p>
                        <p className={`text-[11px] font-mono mt-0.5 ${kpi.pos ? 'text-blue-500' : 'text-zinc-400'}`}>
                          {kpi.delta}
                        </p>
                      </button>
                    ))}
                  </div>

                  <InteractiveMetricChart data={ANALYTICS_SERIES[dateRange]} metricKey={activeMetric} />
                </div>

                {/* Recent Posts + Knowledge For You */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-display font-bold text-sm">Recent posts</h3>
                        <button
                          type="button"
                          onClick={() => onSelectSection('posts')}
                          className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                        >
                          View all →
                        </button>
                      </div>
                      <div className="space-y-3">
                        {myPosts.slice(0, 3).map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-zinc-100 dark:border-zinc-800"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-14 rounded-lg overflow-hidden shrink-0">
                                <SceneThumbnail theme={p.sceneTheme} imageUrl={p.imageUrl} videoUrl={p.videoUrl} className="w-full h-full" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold truncate">{p.caption}</p>
                                <p className="text-xs text-zinc-500">{p.createdAt}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-zinc-500 shrink-0">
                              <span>{p.views} views</span>
                              <span>{p.likes} likes</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-display font-bold text-sm">Latest comments</h3>
                        <button
                          type="button"
                          onClick={() => onSelectSection('comments')}
                          className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                        >
                          Manage →
                        </button>
                      </div>
                      <div className="space-y-3">
                        {comments.slice(0, 2).map((c) => (
                          <div key={c.id} className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <UserAvatar initials={c.avatarInitials} gradient={c.avatarBg} size="sm" />
                              <div className="min-w-0">
                                <p className="text-xs text-zinc-500">
                                  <strong className="text-zinc-900 dark:text-white">{c.username}</strong> · {c.timeAgo}
                                </p>
                                <p className="text-sm truncate">{c.text}</p>
                              </div>
                            </div>
                            <div className="w-10 h-12 rounded-md overflow-hidden shrink-0">
                              <SceneThumbnail theme={c.postScene} className="w-full h-full" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                    <h3 className="font-display font-bold text-sm">Knowledge for you</h3>
                    {ACADEMY_ARTICLES.map((art) => (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => {
                          setOpenArticleId(art.id);
                          onSelectSection('academy');
                        }}
                        className="w-full flex items-start justify-between gap-3 p-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-white/5 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold line-clamp-2">{art.title}</p>
                          <p className="text-[11px] text-zinc-500 line-clamp-2 mt-0.5">{art.summary}</p>
                        </div>
                        <FileText className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. POSTS MANAGER */}
            {activeSection === 'posts' && (
              <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-6">
                    <button
                      type="button"
                      onClick={() => setPostsTab('posts')}
                      className={`text-sm font-bold ${postsTab === 'posts' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500'}`}
                    >
                      Posts {myPosts.length}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPostsTab('drafts')}
                      className={`text-sm font-bold ${postsTab === 'drafts' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500'}`}
                    >
                      Drafts {myDrafts.length}
                    </button>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={postsSearch}
                      onChange={(e) => setPostsSearch(e.target.value)}
                      placeholder="Search for post description"
                      className="w-full h-9 pl-9 pr-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {(['all', 'views', 'likes', 'comments'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setPostsFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                        postsFilter === f
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {f === 'all' ? 'All posts' : `Sort by ${f}`}
                    </button>
                  ))}
                </div>

                {postsTab === 'drafts' ? (
                  myDrafts.length === 0 ? (
                    <div className="py-16 text-center text-sm text-zinc-500">
                      No saved drafts. Click Upload to create a post.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {myDrafts.map((d) => (
                        <div key={d.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-14 rounded-md overflow-hidden shrink-0">
                              <SceneThumbnail theme={d.sceneTheme} imageUrl={d.imageUrl} videoUrl={d.videoUrl} className="w-full h-full" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{d.caption}</p>
                              <p className="text-xs text-zinc-500">{d.privacy} · {d.createdAt}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setUploadPrivacy(d.privacy);
                                setQueuedMedia([
                                  {
                                    id: `qm-resume-${Date.now()}`,
                                    fileUrl: d.videoUrl || d.imageUrl || null,
                                    fileType: d.imageUrl && !d.videoUrl ? 'image' : 'video',
                                    fileName: `${d.caption.slice(0, 24) || 'draft'}.mp4`,
                                    sizeMb: 14.5,
                                    durationSec: d.durationSec || 15,
                                    sceneTheme: d.sceneTheme,
                                    caption: d.caption,
                                  },
                                ]);
                                setActiveMediaIndex(0);
                                setIsComposingPost(true);
                                onDeletePost(d.id);
                                onSelectSection('upload');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold"
                            >
                              Continue
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmPostId(d.id)}
                              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-zinc-500 hover:text-[#FE2C55]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500">
                          <th className="py-3 font-medium">Posts (Created on)</th>
                          <th className="py-3 font-medium">Privacy</th>
                          <th className="py-3 font-medium text-right">Views</th>
                          <th className="py-3 font-medium text-right">Likes</th>
                          <th className="py-3 font-medium text-right">Comments</th>
                          <th className="py-3 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                        {filteredPosts.map((p) => (
                          <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-3">
                                <div className="w-11 h-14 rounded-md overflow-hidden shrink-0">
                                  <SceneThumbnail theme={p.sceneTheme} imageUrl={p.imageUrl} videoUrl={p.videoUrl} className="w-full h-full" />
                                </div>
                                <div className="min-w-0 max-w-[260px]">
                                  <p className="font-semibold text-sm truncate">{p.caption}</p>
                                  <p className="text-xs text-zinc-500">{p.createdAt}</p>
                                  {p.underReview && (
                                    <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-amber-500">
                                      Content under review ›
                                    </span>
                                  )}
                                  {p.isPinned && (
                                    <span className="ml-2 inline-flex items-center text-[11px] font-semibold text-[#FE2C55]">
                                      Pinned
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <select
                                value={p.privacy}
                                onChange={(e) =>
                                  onChangePrivacy(
                                    p.id,
                                    e.target.value as 'Everyone' | 'Friends' | 'Only me'
                                  )
                                }
                                className="h-8 px-2 rounded-md bg-zinc-100 dark:bg-zinc-900 text-xs font-medium"
                              >
                                <option value="Everyone">Everyone</option>
                                <option value="Friends">Friends</option>
                                <option value="Only me">Only me</option>
                              </select>
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums">{p.views}</td>
                            <td className="py-3 text-right font-mono tabular-nums">{p.likes}</td>
                            <td className="py-3 text-right font-mono tabular-nums">{p.commentsCount}</td>
                            <td className="py-3 text-right relative">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onSelectSection('analytics')}
                                  className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                  title="Analytics"
                                >
                                  <BarChart3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSelectSection('comments')}
                                  className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                  title="Comments"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRowMenuId(rowMenuId === p.id ? null : p.id)}
                                  className="px-2 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold"
                                  title="More actions"
                                >
                                  ···
                                </button>
                              </div>

                              {rowMenuId === p.id && (
                                <div className="absolute right-0 top-12 w-36 rounded-xl bg-white dark:bg-[#222228] border border-zinc-200 dark:border-zinc-700 shadow-xl p-1.5 z-30 text-left">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onTogglePinPost(p.id);
                                      setRowMenuId(null);
                                      showToast(p.isPinned ? 'Unpinned' : 'Pinned to top');
                                    }}
                                    className="w-full px-3 py-2 rounded-lg text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
                                  >
                                    {p.isPinned ? 'Unpin' : 'Pin to top'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRowMenuId(null);
                                      showToast('Download started');
                                    }}
                                    className="w-full px-3 py-2 rounded-lg text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10"
                                  >
                                    Download
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRowMenuId(null);
                                      setDeleteConfirmPostId(p.id);
                                    }}
                                    className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-[#FE2C55] hover:bg-rose-500/10"
                                  >
                                    Delete
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 4. ANALYTICS */}
            {activeSection === 'analytics' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-5 border-b border-zinc-200 dark:border-zinc-800">
                    {['Overview', 'Content', 'Viewers', 'Followers'].map((tab, i) => (
                      <span
                        key={tab}
                        className={`pb-2 text-sm font-bold ${
                          i === 0
                            ? 'border-b-2 border-zinc-900 dark:border-white'
                            : 'text-zinc-500'
                        }`}
                      >
                        {tab}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={dateRange}
                      onChange={(e) => setDateRange(e.target.value as '7d' | '28d' | '60d')}
                      className="h-9 px-3 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
                    >
                      <option value="7d">Last 7 days</option>
                      <option value="28d">Last 28 days</option>
                      <option value="60d">Last 60 days</option>
                    </select>
                    <button
                      type="button"
                      onClick={exportAnalyticsCsv}
                      className="h-9 px-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download data
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5">
                  <InteractiveMetricChart data={ANALYTICS_SERIES[dateRange]} metricKey={activeMetric} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                    <h3 className="font-display font-bold text-sm">Traffic source</h3>
                    {[
                      { label: 'For You', pct: 90.4 },
                      { label: 'Personal profile', pct: 8.9 },
                      { label: 'Following', pct: 0.5 },
                      { label: 'Search', pct: 0.2 },
                      { label: 'Sound', pct: 0 },
                    ].map((src) => (
                      <div key={src.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>{src.label}</span>
                          <span className="font-mono tabular-nums font-semibold">{src.pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{ width: `${src.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                    <h3 className="font-display font-bold text-sm">Search queries</h3>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>{currentUser.username}</span>
                        <span className="font-mono tabular-nums font-semibold">100%</span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full w-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5. COMMENTS MANAGER */}
            {activeSection === 'comments' && (
              <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 relative">
                    {/* Posted by dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setPostedByOpen((o) => !o);
                          setFollowerPopOpen(false);
                          setDatePopOpen(false);
                        }}
                        className="h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <span>
                          {commentPostedBy === 'all'
                            ? 'Posted by all'
                            : commentPostedBy === 'followers'
                            ? 'Posted by followers'
                            : 'Posted by non-followers'}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      {postedByOpen && (
                        <div className="absolute left-0 top-10 w-52 rounded-xl bg-white dark:bg-[#222228] border border-zinc-200 dark:border-zinc-700 shadow-xl p-1.5 z-20">
                          {(
                            [
                              { id: 'all', label: 'Posted by all' },
                              { id: 'followers', label: 'Posted by followers' },
                              { id: 'non-followers', label: 'Posted by non-followers' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setCommentPostedBy(opt.id);
                                setPostedByOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-zinc-100 dark:hover:bg-white/10"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Follower count popover */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setFollowerPopOpen((o) => !o);
                          setPostedByOpen(false);
                          setDatePopOpen(false);
                        }}
                        className="h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <span>Follower count</span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      {followerPopOpen && (
                        <div className="absolute left-0 top-10 w-52 rounded-xl bg-white dark:bg-[#222228] border border-zinc-200 dark:border-zinc-700 shadow-xl p-3 z-20 space-y-2">
                          {['<5K', '5K-10K', '10K-100K', '>100K'].map((bucket) => (
                            <label key={bucket} className="flex items-center gap-2 text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={followerBuckets.includes(bucket)}
                                onChange={(e) =>
                                  setFollowerBuckets((prev) =>
                                    e.target.checked
                                      ? [...prev, bucket]
                                      : prev.filter((b) => b !== bucket)
                                  )
                                }
                                className="accent-[#FE2C55]"
                              />
                              <span>{bucket}</span>
                            </label>
                          ))}
                          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-700">
                            <button
                              type="button"
                              onClick={() => setFollowerBuckets([])}
                              className="px-2.5 py-1 text-xs rounded border border-zinc-300 dark:border-zinc-600"
                            >
                              Clear
                            </button>
                            <button
                              type="button"
                              onClick={() => setFollowerPopOpen(false)}
                              className="px-3 py-1 text-xs rounded bg-[#FE2C55] text-white font-semibold"
                            >
                              Apply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Comment date calendar popover */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setDatePopOpen((o) => !o);
                          setPostedByOpen(false);
                          setFollowerPopOpen(false);
                        }}
                        className="h-9 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Comment date</span>
                      </button>
                      {datePopOpen && (
                        <div className="absolute left-0 top-10 w-64 rounded-xl bg-white dark:bg-[#222228] border border-zinc-200 dark:border-zinc-700 shadow-xl p-3 z-20 space-y-3">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span>October 2026</span>
                          </div>
                          <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                              <span key={d} className="text-zinc-400 py-1">{d}</span>
                            ))}
                            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                              <button
                                key={day}
                                type="button"
                                onClick={() => setSelectedDay(day)}
                                className={`w-7 h-7 rounded-full text-xs ${
                                  selectedDay === day
                                    ? 'bg-[#FE2C55] text-white font-bold'
                                    : 'hover:bg-zinc-100 dark:hover:bg-white/10'
                                }`}
                              >
                                {day}
                              </button>
                            ))}
                          </div>
                          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-700">
                            <button
                              type="button"
                              onClick={() => setSelectedDay(null)}
                              className="px-2.5 py-1 text-xs rounded border border-zinc-300 dark:border-zinc-600"
                            >
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => setDatePopOpen(false)}
                              className="px-3 py-1 text-xs rounded bg-[#FE2C55] text-white font-semibold"
                            >
                              Apply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={commentSearch}
                      onChange={(e) => setCommentSearch(e.target.value)}
                      placeholder="Search for comment or username"
                      className="w-full h-9 pl-9 pr-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredComments.map((c) => (
                    <div key={c.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <UserAvatar initials={c.avatarInitials} gradient={c.avatarBg} size="sm" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs text-zinc-500">
                            <strong className="text-zinc-900 dark:text-white">{c.username}</strong> · {c.timeAgo}
                          </p>
                          <p className="text-sm">{c.text}</p>
                          <div className="flex items-center gap-4 text-xs text-zinc-500 pt-1">
                            <button
                              type="button"
                              onClick={() => onToggleCommentLike(c.id)}
                              className={`inline-flex items-center gap-1 ${c.liked ? 'text-[#FE2C55]' : ''}`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${c.liked ? 'fill-[#FE2C55]' : ''}`} />
                              <span className="tabular-nums">{c.likes}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReplyTargetId(replyTargetId === c.id ? null : c.id)}
                              className="hover:text-zinc-900 dark:hover:text-white font-medium"
                            >
                              Reply
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteComment(c.id)}
                              className="hover:text-[#FE2C55] font-medium"
                            >
                              Delete
                            </button>
                          </div>

                          {c.replies?.map((r) => (
                            <div
                              key={r.id}
                              className="mt-2 pl-3 border-l-2 border-zinc-200 dark:border-zinc-700 text-xs"
                            >
                              <span className="font-semibold">{r.username}: </span>
                              <span>{r.text}</span>
                            </div>
                          ))}

                          {replyTargetId === c.id && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (!replyDraft.trim()) return;
                                onReplyComment(c.id, replyDraft.trim());
                                setReplyDraft('');
                                setReplyTargetId(null);
                              }}
                              className="mt-2 flex items-center gap-2 max-w-md"
                            >
                              <input
                                type="text"
                                value={replyDraft}
                                onChange={(e) => setReplyDraft(e.target.value)}
                                placeholder="Write a reply..."
                                className="flex-1 h-8 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="h-8 px-3 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold"
                              >
                                Send
                              </button>
                            </form>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="w-10 h-12 rounded-md overflow-hidden">
                          <SceneThumbnail theme={c.postScene} className="w-full h-full" />
                        </div>
                        <span className="hidden sm:inline text-xs text-zinc-500 max-w-[110px] truncate">
                          {c.postTitle}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. INSPIRATION */}
            {activeSection === 'inspiration' && (
              <div className="space-y-5">
                <div className="flex items-center gap-6 border-b border-zinc-200 dark:border-zinc-800">
                  {(['Trending', 'Recommended', 'My inspiration'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setInspoTab(t)}
                      className={`pb-3 text-sm font-bold border-b-2 transition-colors ${
                        inspoTab === t
                          ? 'border-zinc-900 dark:border-white'
                          : 'border-transparent text-zinc-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800">
                    {(['Posts', 'Creators'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setInspoMode(m)}
                        className={`px-3.5 py-1 rounded-md text-xs font-semibold ${
                          inspoMode === m ? 'bg-white dark:bg-zinc-900 shadow-xs' : 'text-zinc-500'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-zinc-500">All regions</span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {STUDIO_INSPIRATION_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setInspoCat(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        inspoCat === cat
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                          : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {INSPIRATION_POSTS.filter(
                    (item) =>
                      inspoCat === 'All' ||
                      inspoCat === 'All categories' ||
                      item.category === inspoCat
                  ).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
                    >
                      <div className="relative aspect-[3/4]">
                        <SceneThumbnail theme={item.sceneTheme} className="w-full h-full" />
                        <span className="absolute top-2.5 left-2.5 w-6 h-6 rounded-md bg-black/75 text-white text-xs font-bold flex items-center justify-center">
                          {item.rank}
                        </span>
                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 to-transparent text-white text-xs font-mono flex items-center justify-between">
                          <span>{item.views} views</span>
                          <span>{item.likes} likes</span>
                        </div>
                      </div>
                      <div className="p-3">
                        <p className="text-xs font-semibold line-clamp-2">{item.title}</p>
                        <p className="text-[11px] text-zinc-500 mt-1">@{item.author}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. CREATOR ACADEMY */}
            {activeSection === 'academy' && (
              <div className="space-y-8">
                <div className="text-center max-w-2xl mx-auto py-4 space-y-4">
                  <h1 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight text-balance">
                    A platform empowering creators to start and grow on TikTok.
                  </h1>
                  <div className="relative max-w-md mx-auto">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-3" />
                    <input
                      type="text"
                      value={academySearch}
                      onChange={(e) => setAcademySearch(e.target.value)}
                      placeholder="Search courses and articles"
                      className="w-full h-10 pl-10 pr-4 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <h2 className="font-display font-bold text-lg mb-4">Video Courses</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {ACADEMY_COURSES.map((course) => (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => setOpenCourseId(course.id)}
                        className="text-left rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 overflow-hidden hover:shadow-lg transition-shadow"
                      >
                        <div className={`h-36 bg-gradient-to-br ${course.gradient} p-4 flex flex-col justify-between text-white`}>
                          <span className="self-start px-2 py-0.5 rounded bg-black/40 text-[11px] font-semibold">
                            {course.videosCount} videos
                          </span>
                          <p className="font-display font-bold text-base leading-tight">{course.title}</p>
                        </div>
                        <div className="p-3.5">
                          <p className="text-xs text-zinc-500 line-clamp-2">{course.desc}</p>
                          <p className="text-[11px] font-mono text-zinc-400 mt-2">{course.views}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    {['Recommended', 'Getting started', 'Follow Community Guidelines', 'How to Use Our Tools'].map(
                      (tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setAcademyArticleCat(tab)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                            academyArticleCat === tab
                              ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                              : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800'
                          }`}
                        >
                          {tab}
                        </button>
                      )
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {ACADEMY_ARTICLES.filter(
                      (a) =>
                        !academySearch.trim() ||
                        a.title.toLowerCase().includes(academySearch.toLowerCase())
                    ).map((art) => (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => setOpenArticleId(art.id)}
                        className="text-left rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
                      >
                        <p className="text-[11px] text-zinc-500">{art.category} · {art.readTime}</p>
                        <p className="font-display font-bold text-sm">{art.title}</p>
                        <p className="text-xs text-zinc-500 line-clamp-3">{art.summary}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 8. MONETIZATION */}
            {activeSection === 'monetization' && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base">Rewards analytics</h2>
                    <span className="text-xs font-semibold text-zinc-500">USD · Last 7 days</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500">Total</p>
                      <p className="font-display font-bold text-2xl tabular-nums mt-1">$0.00</p>
                    </div>
                    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500">TikTok Shop for Seller</p>
                      <p className="font-display font-bold text-2xl tabular-nums mt-1">$0.00</p>
                    </div>
                  </div>
                  <InteractiveMetricChart data={ANALYTICS_SERIES['7d']} metricKey="likes" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                    <h3 className="font-display font-bold text-sm">Programs for you</h3>
                    <p className="text-xs text-zinc-500">
                      Creator Rewards Program — Unlock rewards for high-quality original videos longer than 1 minute.
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectSection('sounds')}
                      className="px-4 py-2 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold"
                    >
                      Explore Royalty-free sounds
                    </button>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                    <h3 className="font-display font-bold text-sm">Sources of rewards</h3>
                    <p className="text-xs text-zinc-500">Post videos regularly to start getting rewarded.</p>
                  </div>
                </div>
              </div>
            )}

            {/* 9. ROYALTY-FREE SOUNDS */}
            {activeSection === 'sounds' && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h1 className="font-display font-extrabold text-2xl md:text-3xl">
                    Royalty-free sounds
                  </h1>
                  <p className="text-xs text-zinc-500">
                    Use these sounds in your posts with no usage restrictions and no risk of being muted.{' '}
                    <button
                      type="button"
                      onClick={() => setSoundWelcomeOpen(true)}
                      className="font-semibold underline text-zinc-800 dark:text-zinc-200"
                    >
                      How to use?
                    </button>
                  </p>
                  <div className="max-w-lg mx-auto pt-2 relative">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-5" />
                    <input
                      type="text"
                      value={soundSearch}
                      onChange={(e) => setSoundSearch(e.target.value)}
                      placeholder='Try "chill music for a vlog"'
                      className="w-full h-10 pl-10 pr-4 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                {/* Playlists */}
                <div>
                  <h2 className="font-display font-bold text-sm mb-3">Playlists</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {SOUND_PLAYLISTS.map((pl) => (
                      <div
                        key={pl.id}
                        className={`h-24 rounded-xl bg-gradient-to-br ${pl.gradient} p-3 flex flex-col justify-end text-white cursor-pointer hover:scale-[1.02] transition-transform`}
                      >
                        <p className="font-display font-bold text-sm">{pl.title}</p>
                        <p className="text-[11px] text-white/80">{pl.tracks}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sounds Table */}
                <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900">
                      {(['song', 'sfx'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSoundTypeTab(t)}
                          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold ${
                            soundTypeTab === t
                              ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                              : 'text-zinc-500'
                          }`}
                        >
                          {t === 'song' ? 'Songs' : 'Sound effects'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500">
                          <th className="py-2.5 font-medium">Song</th>
                          <th className="py-2.5 font-medium">Duration</th>
                          <th className="py-2.5 font-medium">Style</th>
                          <th className="py-2.5 font-medium">Theme</th>
                          <th className="py-2.5 font-medium">Language</th>
                          <th className="py-2.5 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                        {sounds
                          .filter(
                            (s) =>
                              s.type === soundTypeTab &&
                              (!soundSearch.trim() ||
                                s.title.toLowerCase().includes(soundSearch.toLowerCase()))
                          )
                          .map((track) => {
                            const isPlaying = playingSoundId === track.id;
                            return (
                              <tr key={track.id} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                                <td className="py-3 pr-4">
                                  <div className="flex items-center gap-3">
                                    <button
                                      type="button"
                                      onClick={() => togglePlaySound(track)}
                                      className={`w-11 h-11 rounded-lg bg-gradient-to-br ${track.coverBg} text-white flex items-center justify-center shrink-0 shadow`}
                                    >
                                      {isPlaying ? (
                                        <Pause className="w-4 h-4 fill-white" />
                                      ) : (
                                        <Play className="w-4 h-4 fill-white ml-0.5" />
                                      )}
                                    </button>
                                    <div>
                                      <p className="font-semibold text-sm">{track.title}</p>
                                      <p className="text-xs text-zinc-500">
                                        {track.artist} · {track.postsCount}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 pr-4 font-mono tabular-nums text-xs">
                                  {track.duration}
                                </td>
                                <td className="py-3 pr-4 text-xs">{track.style}</td>
                                <td className="py-3 pr-4 text-xs">{track.theme}</td>
                                <td className="py-3 pr-4 text-xs text-zinc-500">{track.language}</td>
                                <td className="py-3 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSounds((prev) =>
                                          prev.map((x) =>
                                            x.id === track.id ? { ...x, saved: !x.saved } : x
                                          )
                                        )
                                      }
                                      className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                    >
                                      <Bookmark
                                        className={`w-4 h-4 ${
                                          track.saved ? 'text-[#FE2C55] fill-[#FE2C55]' : ''
                                        }`}
                                      />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => togglePlaySound(track)}
                                      className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                      title="Preview & Download"
                                    >
                                      <Download className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 10. SMART SPLIT */}
            {activeSection === 'smartsplit' && (
              <div className="max-w-3xl mx-auto space-y-6 py-4">
                <div className="text-center space-y-2">
                  <h1 className="font-display font-extrabold text-2xl md:text-3xl text-balance">
                    Convert a long video into shorter videos for TikTok viewers
                  </h1>
                  <p className="text-xs text-zinc-500">
                    Video should be a maximum of 30GB and between 1 to 60 minutes in length.
                  </p>
                </div>

                <label className="block rounded-2xl bg-white dark:bg-[#18181D] border-2 border-dashed border-zinc-300 dark:border-zinc-700 p-10 text-center cursor-pointer hover:border-[#FE2C55] transition-colors">
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => setSmartSplitFile(e.target.files?.[0]?.name || 'podcast_full_ep.mp4')}
                    className="hidden"
                  />
                  <UploadIcon className="w-9 h-9 text-zinc-400 mx-auto mb-3" />
                  <p className="font-semibold text-sm">
                    {smartSplitFile ? `Analyzing "${smartSplitFile}" — 4 viral hooks ready!` : 'Select or drag a file'}
                  </p>
                  <span className="inline-block mt-4 px-5 py-2 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black text-xs font-semibold">
                    Upload
                  </span>
                </label>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      title: 'One-click viral clips',
                      desc: 'Convert long podcasts or tutorials into engaging short clips.',
                    },
                    {
                      title: 'Compelling hooks',
                      desc: 'Smart identify the highest-retention moments automatically.',
                    },
                    {
                      title: 'Auto adjust to vertical',
                      desc: 'Reframe 16:9 widescreen into crisp 9:16 vertical format.',
                    },
                  ].map((card) => (
                    <div
                      key={card.title}
                      className="rounded-xl bg-zinc-900 text-white p-5 space-y-2 border border-zinc-800"
                    >
                      <Sparkles className="w-5 h-5 text-[#25F4EE]" />
                      <h3 className="font-display font-bold text-sm">{card.title}</h3>
                      <p className="text-xs text-zinc-400">{card.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 11. FEEDBACK */}
            {activeSection === 'feedback' && (
              <div className="max-w-2xl mx-auto rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-6 space-y-5">
                <h1 className="font-display font-bold text-xl">Share your feedback</h1>
                {fbSubmitted ? (
                  <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm space-y-2">
                    <p className="font-bold text-emerald-600 dark:text-emerald-400">
                      Thank you! Your feedback has been submitted.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFbSubmitted(false);
                        setFbSummary('');
                        setFbDetails('');
                        setFbScreenshots([]);
                      }}
                      className="text-xs font-semibold underline"
                    >
                      Submit another report
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!fbSummary.trim()) return;
                      setFbSubmitted(true);
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Feedback summary *</label>
                      <input
                        type="text"
                        maxLength={100}
                        required
                        value={fbSummary}
                        onChange={(e) => setFbSummary(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
                      />
                      <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">{fbSummary.length}/100</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Your email</label>
                      <p className="text-[11px] text-zinc-500 mb-1.5">
                        Please leave your email in case we need to respond.
                      </p>
                      <input
                        type="email"
                        value={fbEmail}
                        onChange={(e) => setFbEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Tell us more</label>
                      <textarea
                        rows={4}
                        maxLength={1000}
                        value={fbDetails}
                        onChange={(e) => setFbDetails(e.target.value)}
                        placeholder="Please provide as many details as possible"
                        className="w-full p-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
                      />
                      <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">{fbDetails.length}/1000</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Attach a screenshot</label>
                      <div className="flex items-center gap-3 flex-wrap">
                        {fbScreenshots.map((src, i) => (
                          <img
                            key={i}
                            src={src}
                            alt="Screenshot"
                            className="w-16 h-16 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700"
                          />
                        ))}
                        {fbScreenshots.length < 4 && (
                          <label className="w-16 h-16 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center cursor-pointer hover:border-[#FE2C55]">
                            <Plus className="w-5 h-5 text-zinc-400" />
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) setFbScreenshots((prev) => [...prev, URL.createObjectURL(f)]);
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={!fbSummary.trim()}
                      className="h-10 px-6 rounded-lg bg-[#FE2C55] text-white text-sm font-semibold disabled:opacity-40"
                    >
                      Submit
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Sound Welcome Modal */}
      {soundWelcomeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B1B1E] p-6 text-center space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#FE2C55]/10 text-[#FE2C55] flex items-center justify-center mx-auto">
              <Music className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg">How to use unlimited sounds</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Browse curated playlists, preview royalty-free songs or sound effects, and save tracks to use in your posts without copyright muting.
            </p>
            <button
              type="button"
              onClick={() => setSoundWelcomeOpen(false)}
              className="w-full h-10 rounded-lg bg-[#FE2C55] text-white text-sm font-semibold"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Course / Article Reader Modal */}
      {(openCourseId || openArticleId) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1B1B1E] p-6 space-y-4 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">
                {openCourseId
                  ? ACADEMY_COURSES.find((c) => c.id === openCourseId)?.title
                  : ACADEMY_ARTICLES.find((a) => a.id === openArticleId)?.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setOpenCourseId(null);
                  setOpenArticleId(null);
                }}
                className="p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {openCourseId ? (
              <div className="space-y-2">
                {ACADEMY_COURSES.find((c) => c.id === openCourseId)?.lessons.map((lesson, i) => (
                  <div
                    key={lesson}
                    className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-between text-sm"
                  >
                    <span>
                      0{i + 1}. {lesson}
                    </span>
                    <ExternalLink className="w-4 h-4 text-zinc-400" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {ACADEMY_ARTICLES.find((a) => a.id === openArticleId)?.body}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Continue to Post? Modal (matches 01:30 & 02:05 in video) */}
      {continuePostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1B1E] p-6 space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <h3 className="font-display font-bold text-lg text-center">Continue to post?</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              The copyright check is incomplete. Posting your video now will stop the check.
            </p>
            <p className="text-xs text-zinc-500 leading-relaxed">
              We&apos;re still checking your video for potential issues. Do you want to continue posting before the check is complete?
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setContinuePostModalOpen(false)}
                className="h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => commitPost(false)}
                className="h-10 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold"
              >
                Post now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Post Confirmation Modal (matches 01:41 & 02:59 in video) */}
      {deleteConfirmPostId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1B1E] p-6 text-center space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <h3 className="font-display font-bold text-lg">Delete post?</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              You can restore your post within 30 days via Activity center &gt; Recently deleted. After that, it will be permanently deleted.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDeletePost(deleteConfirmPostId);
                  setDeleteConfirmPostId(null);
                  showToast('Post deleted');
                }}
                className="w-full h-10 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmPostId(null)}
                className="w-full h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Cover Modal */}
      {coverModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1B1E] p-5 space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Select cover frame</h3>
              <button type="button" onClick={() => setCoverModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {['00:01', '00:03', '00:05', '00:08'].map((ts) => (
                <button
                  key={ts}
                  type="button"
                  onClick={() => setCoverTimestamp(ts)}
                  className={`aspect-[3/4] rounded-lg overflow-hidden relative border-2 ${
                    coverTimestamp === ts ? 'border-[#FE2C55]' : 'border-transparent'
                  }`}
                >
                  <SceneThumbnail theme={selectedSceneTheme} imageUrl={selectedFileType === 'image' ? selectedFileUrl || undefined : undefined} videoUrl={selectedFileType === 'video' ? selectedFileUrl || undefined : undefined} className="w-full h-full" />
                  <span className="absolute bottom-1 inset-x-1 text-[10px] font-mono bg-black/70 text-white rounded text-center">
                    {ts}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCoverModalOpen(false)}
              className="w-full h-9 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold"
            >
              Confirm cover
            </button>
          </div>
        </div>
      )}

      {/* Top Toast Banner (Video published / Post deleted) */}
      {toastBanner && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black text-xs font-semibold shadow-xl flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-500" />
            <span>{toastBanner.msg}</span>
          </span>
          {toastBanner.showFeedLink && (
            <button
              type="button"
              onClick={() => {
                setToastBanner(null);
                onBackToApp();
              }}
              className="px-2.5 py-1 rounded bg-[#FE2C55] text-white text-[11px] font-bold hover:bg-[#e8254b]"
            >
              Watch in Feed →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
