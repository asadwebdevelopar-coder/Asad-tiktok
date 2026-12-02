import React, { useState } from 'react';
import {
  ArrowLeft,
  Radio,
  Users,
  Heart,
  Send,
  Gift,
  Video,
  Mic,
  Settings,
  Wrench,
  Play,
} from 'lucide-react';
import { LIVE_STREAMS } from '../data/mockData';
import { CreatorProfile, LiveStreamItem, VideoPost } from '../types/app';
import { UserAvatar, formatCompactNumber } from './CommonUI';
import { VideoScenePlayer, SceneThumbnail } from './VideoScenePlayer';

interface LiveViewProps {
  onBack: () => void;
  onOpenStudio: () => void;
  onOpenExplore: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  creators: CreatorProfile[];
  videos: VideoPost[];
  onToggleFollow: (authorId: string) => void;
}

export function LiveView({
  onBack,
  onOpenStudio,
  onOpenExplore,
  isMuted,
  onToggleMute,
  creators,
  videos,
  onToggleFollow,
}: LiveViewProps) {
  const [liveTab, setLiveTab] = useState<'discover' | 'golive'>('discover');
  const [categoryFilter, setCategoryFilter] = useState<'For You' | 'Following' | 'Explore' | 'Lifestyle'>('For You');
  const [activeStream, setActiveStream] = useState<LiveStreamItem>(LIVE_STREAMS[0]);
  const [chatMessages, setChatMessages] = useState([
    { id: '1', user: 'ali_dev', text: 'Mashallah great stream 🔥' },
    { id: '2', user: 'zainab_09', text: 'Greetings from Lahore!' },
    { id: '3', user: 'hamza.pk', text: 'Sending a rose 🌹' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [likeCount, setLikeCount] = useState(activeStream.likes);
  const [streamTitle, setStreamTitle] = useState('Live Coding & Web Design Q&A');
  const [isStreamingNow, setIsStreamingNow] = useState(false);

  const followedCreatorUsernames = new Set(
    creators.filter((c) => c.isFollowing).map((c) => c.username.toLowerCase())
  );

  const isHostFollowed = (hostUsername: string) =>
    followedCreatorUsernames.has(hostUsername.toLowerCase());

  const getCreatorIdByUsername = (username: string) =>
    creators.find((c) => c.username.toLowerCase() === username.toLowerCase())?.id || username;

  const visibleStreams = LIVE_STREAMS.filter((s) => {
    if (categoryFilter === 'For You' || categoryFilter === 'Explore') return true;
    if (categoryFilter === 'Following') return isHostFollowed(s.hostUsername);
    return s.category === categoryFilter;
  });

  const followedVideos = videos.filter(
    (v) => v.isFollowingAuthor || followedCreatorUsernames.has(v.authorUsername.toLowerCase())
  );

  const sendLiveChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatMessages((prev) => [
      ...prev.slice(-15),
      { id: String(Date.now()), user: 'asadshahnawaz42', text: chatInput.trim() },
    ]);
    setChatInput('');
  };

  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white pt-14 pb-20 md:py-0 flex flex-col md:flex-row">
      {/* LIVE Sub-sidebar */}
      <div className="w-full md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-900 p-3 md:p-4 flex md:flex-col gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-zinc-100 dark:hover:bg-white/10 shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={() => setLiveTab('discover')}
          className={`inline-flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold shrink-0 transition-colors ${
            liveTab === 'discover'
              ? 'text-[#FE2C55] bg-rose-500/10'
              : 'hover:bg-zinc-100 dark:hover:bg-white/10'
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>Discover LIVE</span>
        </button>

        <button
          type="button"
          onClick={() => setLiveTab('golive')}
          className={`inline-flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold shrink-0 transition-colors ${
            liveTab === 'golive'
              ? 'text-[#FE2C55] bg-rose-500/10'
              : 'hover:bg-zinc-100 dark:hover:bg-white/10'
          }`}
        >
          <Video className="w-4 h-4" />
          <span>Go LIVE</span>
        </button>

        <button
          type="button"
          onClick={onOpenStudio}
          className="inline-flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold shrink-0 hover:bg-zinc-100 dark:hover:bg-white/10"
        >
          <Wrench className="w-4 h-4" />
          <span>Creator tools</span>
        </button>
      </div>

      {/* Main LIVE Content */}
      <div className="flex-1 p-4 md:p-6 overflow-y-auto">
        {liveTab === 'discover' ? (
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Category Pills: For You | Following | Explore | Lifestyle */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {(['For You', 'Following', 'Explore', 'Lifestyle'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCategoryFilter(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                    categoryFilter === tab
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                      : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {categoryFilter === 'Following' ? (
              <div className="space-y-6">
                {/* Followed LIVE Streams */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display font-bold text-lg">Following LIVE</h2>
                    <span className="text-xs text-zinc-500">{visibleStreams.length} live now</span>
                  </div>
                  {visibleStreams.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-6 text-center space-y-2">
                      <p className="font-display font-bold text-sm">No followed hosts are LIVE right now</p>
                      <p className="text-xs text-zinc-500">
                        Follow hosts in For You or Explore to watch their LIVE streams here.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {visibleStreams.map((stream) => (
                        <button
                          key={stream.id}
                          type="button"
                          onClick={() => {
                            setActiveStream(stream);
                            setLikeCount(stream.likes);
                            setCategoryFilter('For You');
                          }}
                          className="text-left group"
                        >
                          <div className="relative aspect-video rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                            <SceneThumbnail theme={stream.sceneTheme} className="w-full h-full group-hover:scale-105 transition-transform duration-300" />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#FE2C55] text-white text-[10px] font-bold">
                              LIVE
                            </span>
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono tabular-nums">
                              {formatCompactNumber(stream.viewers)} viewers
                            </span>
                          </div>
                          <div className="pt-2 flex items-start gap-2.5">
                            <UserAvatar initials={stream.avatarInitials} gradient={stream.avatarBg} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold line-clamp-1">{stream.title}</p>
                              <p className="text-xs text-zinc-500">{stream.hostName} · {stream.category}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Followed Accounts' Videos */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display font-bold text-lg">Videos from accounts you follow</h2>
                    <span className="text-xs text-zinc-500">{followedVideos.length} videos</span>
                  </div>
                  {followedVideos.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
                      Follow creators to see their videos appear here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {followedVideos.map((vid) => (
                        <div
                          key={vid.id}
                          className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950"
                        >
                          <div className="relative aspect-[3/4]">
                            <SceneThumbnail
                              theme={vid.sceneTheme}
                              imageUrl={vid.imageUrl}
                              videoUrl={vid.videoUrl}
                              className="w-full h-full"
                            />
                            <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 to-transparent text-white text-xs flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Play className="w-3 h-3 fill-white" />
                                {formatCompactNumber(vid.views)}
                              </span>
                            </div>
                          </div>
                          <div className="p-2.5 space-y-1">
                            <p className="text-xs font-semibold line-clamp-2">{vid.caption}</p>
                            <p className="text-[11px] text-zinc-500 truncate">@{vid.authorUsername}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Featured Active LIVE Stage + Interactive Live Chat */}
                <div className="grid grid-cols-1 lg:grid-cols-3 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-white">
                  <div className="lg:col-span-2 relative aspect-video lg:aspect-auto lg:min-h-[420px]">
                    <VideoScenePlayer
                      sceneTheme={activeStream.sceneTheme}
                      durationSec={30}
                      isActive={true}
                      isMuted={isMuted}
                      onToggleMute={onToggleMute}
                      compact
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-2 z-20">
                      <span className="px-2.5 py-1 rounded bg-[#FE2C55] text-white text-xs font-bold tracking-wide">
                        LIVE
                      </span>
                      <span className="px-2.5 py-1 rounded bg-black/60 backdrop-blur-xs text-xs font-mono tabular-nums inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        {formatCompactNumber(activeStream.viewers)}
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-3 bg-black/55 backdrop-blur-md p-3 rounded-xl">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          initials={activeStream.avatarInitials}
                          gradient={activeStream.avatarBg}
                          size="sm"
                          isLive
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{activeStream.hostName}</p>
                          <p className="text-xs text-white/75 truncate">{activeStream.title}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleFollow(getCreatorIdByUsername(activeStream.hostUsername))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            isHostFollowed(activeStream.hostUsername)
                              ? 'bg-white/20 text-white hover:bg-white/30'
                              : 'bg-white text-black hover:bg-zinc-200'
                          }`}
                        >
                          {isHostFollowed(activeStream.hostUsername) ? 'Following' : 'Follow'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setLikeCount((c) => c + 1)}
                          className="px-3 py-1.5 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Heart className="w-3.5 h-3.5 fill-white" />
                          <span className="tabular-nums">{formatCompactNumber(likeCount)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setChatMessages((prev) => [
                              ...prev.slice(-15),
                              { id: String(Date.now()), user: 'asadshahnawaz42', text: 'Sent a TikTok Universe Gift! 🎁' },
                            ])
                          }
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          Gift
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Live Chat Panel */}
                  <div className="flex flex-col h-72 lg:h-[420px] bg-zinc-900 border-t lg:border-t-0 lg:border-l border-zinc-800">
                    <div className="px-4 py-3 border-b border-zinc-800 font-display font-bold text-sm">
                      LIVE chat
                    </div>
                    <div className="flex-1 overflow-y-auto sleek-scroll p-3 space-y-2.5 text-sm">
                      {chatMessages.map((m) => (
                        <div key={m.id} className="leading-snug">
                          <span className="font-semibold text-[#25F4EE] mr-1.5">@{m.user}:</span>
                          <span className="text-zinc-200">{m.text}</span>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={sendLiveChat} className="p-2.5 border-t border-zinc-800 flex items-center gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Say something nice..."
                        className="flex-1 h-9 px-3 rounded-full bg-zinc-800 text-xs text-white placeholder:text-zinc-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="w-9 h-9 rounded-full bg-[#FE2C55] text-white flex items-center justify-center"
                        aria-label="Send chat"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                </div>

                {/* Stream Grid */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display font-bold text-lg">
                      {categoryFilter === 'Explore' ? 'Explore All Categories & LIVE' : 'Recommended LIVE Streams'}
                    </h2>
                    {categoryFilter === 'Explore' ? (
                      <button
                        type="button"
                        onClick={onOpenExplore}
                        className="text-xs font-semibold text-[#FE2C55] hover:underline"
                      >
                        Open Explore Feed →
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-500">{visibleStreams.length} live now</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {visibleStreams.map((stream) => (
                      <button
                        key={stream.id}
                        type="button"
                        onClick={() => {
                          setActiveStream(stream);
                          setLikeCount(stream.likes);
                        }}
                        className="text-left group"
                      >
                        <div className="relative aspect-video rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                          <SceneThumbnail theme={stream.sceneTheme} className="w-full h-full group-hover:scale-105 transition-transform duration-300" />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#FE2C55] text-white text-[10px] font-bold">
                            LIVE
                          </span>
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono tabular-nums">
                            {formatCompactNumber(stream.viewers)} viewers
                          </span>
                        </div>
                        <div className="pt-2 flex items-start gap-2.5">
                          <UserAvatar
                            initials={stream.avatarInitials}
                            gradient={stream.avatarBg}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold line-clamp-1">{stream.title}</p>
                            <p className="text-xs text-zinc-500">{stream.hostName} · {stream.category}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          /* Go LIVE Creator Setup */
          <div className="max-w-3xl mx-auto py-4 space-y-6">
            <div>
              <h1 className="font-display font-bold text-2xl">Go LIVE Studio</h1>
              <p className="text-sm text-zinc-500 mt-1">
                Configure your broadcast title, camera source, and start streaming to your followers.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-5 space-y-4">
              <div className="aspect-video rounded-xl overflow-hidden relative bg-black">
                <VideoScenePlayer
                  sceneTheme="coding_setup"
                  durationSec={20}
                  isActive={true}
                  isMuted={true}
                  onToggleMute={() => {}}
                  compact
                />
                {isStreamingNow && (
                  <span className="absolute top-3 left-3 px-3 py-1 rounded bg-[#FE2C55] text-white text-xs font-bold">
                    ON AIR · 00:08
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1.5">
                    LIVE Title
                  </label>
                  <input
                    type="text"
                    value={streamTitle}
                    onChange={(e) => setStreamTitle(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-[#FE2C55]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1.5">
                    Category
                  </label>
                  <select className="w-full h-10 px-3 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm">
                    <option>Tech & Coding</option>
                    <option>Explore</option>
                    <option>Talk & Q&A</option>
                    <option>Music</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <Mic className="w-4 h-4 text-emerald-500" />
                  <span>Microphone ready</span>
                  <span>·</span>
                  <Settings className="w-4 h-4" />
                  <span>1080p 60fps</span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsStreamingNow((s) => !s)}
                  className={`px-6 py-2.5 rounded-lg font-semibold text-sm text-white transition-colors ${
                    isStreamingNow ? 'bg-zinc-800 hover:bg-zinc-700' : 'bg-[#FE2C55] hover:bg-[#e8254b]'
                  }`}
                >
                  {isStreamingNow ? 'End LIVE Broadcast' : 'Start Going LIVE'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
