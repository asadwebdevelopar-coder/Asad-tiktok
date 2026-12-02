import React, { useState, useEffect } from 'react';
import { X, Send, Check, MessageSquare, ChevronRight, ChevronLeft, Bell, Tag, ShieldAlert } from 'lucide-react';
import { ChatConversation, NotificationItem } from '../types/app';
import { UserAvatar } from './CommonUI';
import { SceneThumbnail } from './VideoScenePlayer';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  unreadMessages?: number;
  onOpenMessages?: () => void;
  onClose: () => void;
  onToggleFollowBack: (id: string) => void;
  onSelectPost?: (postId: string) => void;
}

export function NotificationsDrawer({
  open,
  notifications,
  unreadMessages = 0,
  onOpenMessages,
  onClose,
  onToggleFollowBack,
  onSelectPost,
}: NotificationsDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'like' | 'comment' | 'mention' | 'follower'>('all');
  const [showSystemNotifs, setShowSystemNotifs] = useState(false);

  if (!open) return null;

  const filtered = notifications.filter((n) => (filter === 'all' ? true : n.type === filter));
  const yesterday = filtered.filter((n) => n.group === 'Yesterday');
  const thisWeek = filtered.filter((n) => n.group === 'This week');

  const tabs: { id: typeof filter; label: string }[] = [
    { id: 'all', label: 'All activity' },
    { id: 'like', label: 'Likes' },
    { id: 'comment', label: 'Comments' },
    { id: 'mention', label: 'Mentions and tags' },
    { id: 'follower', label: 'Followers' },
  ];

  return (
    <div className="fixed inset-0 md:inset-y-0 md:left-[76px] md:right-auto z-40 flex">
      <div
        className="md:hidden fixed inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="relative z-10 w-full md:w-[360px] h-full bg-white dark:bg-[#121215] text-zinc-900 dark:text-white border-r border-zinc-200 dark:border-zinc-800 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-4 pt-5 pb-3">
          {showSystemNotifs ? (
            <button
              type="button"
              onClick={() => setShowSystemNotifs(false)}
              className="inline-flex items-center gap-2 font-display font-bold text-lg"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>System Notifications</span>
            </button>
          ) : (
            <h2 className="font-display font-bold text-xl">Notifications</h2>
          )}
          <div className="flex items-center gap-1.5">
            {onOpenMessages && (
              <button
                type="button"
                onClick={onOpenMessages}
                className="relative px-2.5 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Messages</span>
                {unreadMessages > 0 && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#FE2C55] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadMessages}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
              aria-label="Close notifications"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showSystemNotifs ? (
          <div className="flex-1 overflow-y-auto sleek-scroll p-4 space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-zinc-500">Promotions</p>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <span className="w-9 h-9 rounded-full bg-rose-500/15 text-[#FE2C55] flex items-center justify-center shrink-0">
                  <Tag className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Claim your 10 SGD coupon now</p>
                  <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                    Give your video the traffic it deserves! Claim your Promote coupon to reach more viewers.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-zinc-500">Account Updates</p>
              {['12:30 PM', '11:13 AM', 'Yesterday'].map((t, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-4 h-4 text-zinc-500" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Account Updates</p>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Your account logged in from a new device on {t}. If this wasn&apos;t you, secure your account immediately.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Filter Chips */}
            <div className="px-4 pb-3 flex items-center gap-1.5 flex-wrap border-b border-zinc-200 dark:border-zinc-800/80">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    filter === t.id
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Grouped List */}
            <div className="flex-1 overflow-y-auto sleek-scroll p-4 space-y-5">
              {filter === 'all' && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">New</p>
                  <button
                    type="button"
                    onClick={() => setShowSystemNotifs(true)}
                    className="w-full flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-white/5 text-left transition-colors"
                  >
                    <span className="w-10 h-10 rounded-full bg-zinc-900 dark:bg-zinc-800 text-white flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">System Notifications</p>
                      <p className="text-xs text-zinc-500 truncate">Promotions · Account Updates</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
                  </button>
                </div>
              )}

              {[
                { title: 'Yesterday', items: yesterday },
                { title: 'This week', items: thisWeek },
              ].map(
                (group) =>
                  group.items.length > 0 && (
                    <div key={group.title} className="space-y-3">
                      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        {group.title}
                      </p>
                      <div className="space-y-3">
                        {group.items.map((n) => (
                          <div key={n.id} className="flex items-center gap-3">
                            <UserAvatar
                              initials={n.avatarInitials}
                              gradient={n.avatarBg}
                              size="md"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate">{n.displayName}</p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                {n.message} · {n.timeAgo}
                              </p>
                            </div>

                            {n.type === 'follower' ? (
                              <button
                                type="button"
                                onClick={() => onToggleFollowBack(n.id)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                                  n.isFollowingBack
                                    ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                                    : 'bg-[#FE2C55] text-white hover:bg-[#e8254b]'
                                }`}
                              >
                                {n.isFollowingBack ? 'Friends' : 'Follow back'}
                              </button>
                            ) : n.postScene ? (
                              <button
                                type="button"
                                onClick={() => n.postId && onSelectPost?.(n.postId)}
                                className="w-11 h-14 rounded-md overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-800"
                              >
                                <SceneThumbnail theme={n.postScene} className="w-full h-full" />
                              </button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  )
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface MessagesDrawerProps {
  open: boolean;
  conversations: ChatConversation[];
  onClose: () => void;
  onSendMessage: (conversationId: string, text: string) => void;
  onMarkAsRead: (conversationId: string) => void;
}

export function MessagesDrawer({
  open,
  conversations,
  onClose,
  onSendMessage,
  onMarkAsRead,
}: MessagesDrawerProps) {
  const [selectedId, setSelectedId] = useState<string>(conversations[0]?.id || '');
  const [draft, setDraft] = useState('');

  // When Messages opens, jump to the first unread conversation if any and mark it read
  useEffect(() => {
    if (!open || conversations.length === 0) return;
    const firstUnread = conversations.find((c) => c.unread > 0);
    if (firstUnread) {
      setSelectedId(firstUnread.id);
      onMarkAsRead(firstUnread.id);
    } else if (!conversations.some((c) => c.id === selectedId)) {
      setSelectedId(conversations[0].id);
    }
  }, [open, conversations, selectedId, onMarkAsRead]);

  if (!open) return null;

  const activeConv = conversations.find((c) => c.id === selectedId) || conversations[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeConv) return;
    onSendMessage(activeConv.id, draft.trim());
    setDraft('');
  };

  return (
    <div className="fixed inset-0 md:inset-y-0 md:left-[76px] md:right-auto z-40 flex">
      <div className="md:hidden fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full md:w-[640px] max-w-full h-full bg-white dark:bg-[#121215] text-zinc-900 dark:text-white border-r border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row shadow-2xl">
        {/* Conversation List */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 flex flex-col max-h-[38vh] md:max-h-full">
          <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display font-bold text-lg">Messages</h2>
            <button
              type="button"
              onClick={onClose}
              className="md:hidden w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto sleek-scroll p-2 space-y-1">
            {conversations.length === 0 ? (
              <p className="py-8 px-3 text-center text-xs text-zinc-500">No messages yet</p>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(conv.id);
                    if (conv.unread > 0) onMarkAsRead(conv.id);
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors ${
                    activeConv?.id === conv.id
                      ? 'bg-zinc-100 dark:bg-white/10'
                      : 'hover:bg-zinc-50 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <UserAvatar
                    initials={conv.avatarInitials}
                    gradient={conv.avatarBg}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-sm font-semibold truncate">{conv.displayName}</p>
                      {conv.unread > 0 && (
                        <span className="w-2 h-2 rounded-full bg-[#FE2C55] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 truncate">
                      {conv.messages[conv.messages.length - 1]?.text}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Active Chat Thread */}
        {activeConv ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <UserAvatar
                  initials={activeConv.avatarInitials}
                  gradient={activeConv.avatarBg}
                  size="sm"
                />
                <div>
                  <p className="text-sm font-bold">{activeConv.displayName}</p>
                  <p className="text-[11px] text-zinc-500">
                    @{activeConv.username} · {activeConv.lastActive}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="hidden md:flex w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 items-center justify-center"
                aria-label="Close messages"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto sleek-scroll p-4 space-y-3">
              {activeConv.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm ${
                      m.sender === 'me'
                        ? 'bg-[#FE2C55] text-white rounded-br-sm'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] text-zinc-400 mt-1 px-1 flex items-center gap-1">
                    {m.time}
                    {m.sender === 'me' && <Check className="w-3 h-3" />}
                  </span>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Send a message..."
                className="flex-1 h-10 px-4 rounded-full bg-zinc-100 dark:bg-zinc-800 text-sm focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="w-10 h-10 rounded-full bg-[#FE2C55] text-white flex items-center justify-center disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-zinc-500">
            <MessageSquare className="w-10 h-10 mb-2 opacity-40" />
            <p className="text-sm">Select a conversation</p>
          </div>
        )}
      </div>
    </div>
  );
}
