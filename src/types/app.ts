export type MainRoute =
  | 'foryou'
  | 'explore'
  | 'following'
  | 'friends'
  | 'live'
  | 'profile'
  | 'creator'
  | 'studio'
  | 'settings'
  | 'promote'
  | 'effects'
  | 'help'
  | 'coins'
  | 'getapp'
  | 'shop';

export type StudioSection =
  | 'home'
  | 'posts'
  | 'analytics'
  | 'comments'
  | 'inspiration'
  | 'upload'
  | 'academy'
  | 'monetization'
  | 'sounds'
  | 'smartsplit'
  | 'feedback';

export type ThemeMode = 'dark' | 'light' | 'auto';

export type SceneTheme =
  | 'cartoon'
  | 'laptop_hacks'
  | 'mentalist_noir'
  | 'streetwear_suit'
  | 'comedy_stage'
  | 'chain_prank'
  | 'keyboard_shortcut'
  | 'coding_setup'
  | 'neon_city'
  | 'sunset_drift'
  | 'gaming_arena'
  | 'food_sizzle';

export interface CreatorProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatarBg: string;
  avatarInitials: string;
  avatarImage?: string;
  avatarBlobRef?: string;
  verified?: boolean;
  followers: number;
  following: number;
  likes: number;
  isFollowing: boolean;
  isLive?: boolean;
  tiktokOpenId?: string;
  tiktokLinked?: boolean;
  tiktokProfileUrl?: string;
}

export interface CommentItem {
  id: string;
  postId: string;
  postTitle: string;
  postScene: SceneTheme;
  username: string;
  displayName: string;
  avatarBg: string;
  avatarInitials: string;
  text: string;
  timeAgo: string;
  dateISO: string;
  likes: number;
  liked: boolean;
  isFollower: boolean;
  followerCount: number;
  replies?: { id: string; username: string; text: string; timeAgo: string }[];
}

export interface VideoPost {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorAvatarBg: string;
  authorInitials: string;
  authorAvatarImage?: string;
  authorVerified?: boolean;
  caption: string;
  hashtags: string[];
  musicTitle: string;
  category: string;
  durationSec: number;
  sceneTheme: SceneTheme;
  videoUrl?: string;
  imageUrl?: string;
  audioUrl?: string;
  slideshowImages?: string[];
  blobRef?: string;
  mediaKind?: 'video' | 'image';
  tiktokVideoId?: string;
  tiktokShareUrl?: string;
  tiktokEmbedLink?: string;
  views: number;
  likes: number;
  commentsCount: number;
  bookmarks: number;
  shares: number;
  isLiked: boolean;
  isBookmarked: boolean;
  isFollowingAuthor: boolean;
  privacy: 'Everyone' | 'Friends' | 'Only me';
  createdAt: string;
  createdTimestamp: number;
  aiLabel?: boolean;
  location?: string;
  underReview?: boolean;
  isPinned?: boolean;
  allowComment?: boolean;
  allowDuet?: boolean;
  allowStitch?: boolean;
  isDraft?: boolean;
  scheduledAt?: string;
  comments: CommentItem[];
}

export interface NotificationItem {
  id: string;
  type: 'follower' | 'like' | 'comment' | 'mention';
  group: 'Yesterday' | 'This week';
  username: string;
  displayName: string;
  avatarBg: string;
  avatarInitials: string;
  message: string;
  timeAgo: string;
  isFollowingBack?: boolean;
  postScene?: SceneTheme;
  postId?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
}

export interface ChatConversation {
  id: string;
  username: string;
  displayName: string;
  avatarBg: string;
  avatarInitials: string;
  lastActive: string;
  unread: number;
  messages: ChatMessage[];
}

export interface LiveStreamItem {
  id: string;
  hostName: string;
  hostUsername: string;
  title: string;
  category: 'Gaming' | 'Lifestyle' | 'Music' | 'Talk Shows';
  viewers: number;
  sceneTheme: SceneTheme;
  avatarBg: string;
  avatarInitials: string;
  likes: number;
}

export interface SoundTrack {
  id: string;
  title: string;
  artist: string;
  postsCount: string;
  duration: string;
  durationSec: number;
  style: string;
  theme: string;
  language: string;
  type: 'song' | 'sfx';
  coverBg: string;
  saved: boolean;
  tempo: number;
}

export interface InspirationEntry {
  id: string;
  rank: number;
  title: string;
  author: string;
  category: string;
  region: string;
  views: string;
  likes: string;
  followers?: string;
  sceneTheme: SceneTheme;
  avatarBg: string;
}
