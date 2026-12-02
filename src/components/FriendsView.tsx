import React from 'react';
import { CreatorProfile, SceneTheme } from '../types/app';
import { UserAvatar, VerifiedBadge } from './CommonUI';
import { SceneThumbnail } from './VideoScenePlayer';

interface FriendsViewProps {
  creators: CreatorProfile[];
  onToggleFollow: (authorId: string) => void;
}

const CARD_THEMES: SceneTheme[] = [
  'coding_setup',
  'comedy_stage',
  'streetwear_suit',
  'neon_city',
  'mentalist_noir',
  'laptop_hacks',
  'sunset_drift',
  'gaming_arena',
  'food_sizzle',
];

export function FriendsView({ creators, onToggleFollow }: FriendsViewProps) {
  return (
    <div className="flex-1 min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white pt-16 pb-20 md:py-8 px-4 md:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="font-display font-bold text-xl">Suggested Creators & Friends</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Follow accounts to see their latest posts in your Following and Friends feeds.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {creators.map((creator, idx) => (
            <div
              key={creator.id}
              className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 group"
            >
              <SceneThumbnail
                theme={CARD_THEMES[idx % CARD_THEMES.length]}
                className="w-full h-full group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

              <div className="absolute inset-x-0 bottom-0 p-5 flex flex-col items-center text-center">
                <UserAvatar
                  initials={creator.avatarInitials}
                  gradient={creator.avatarBg}
                  size="lg"
                  verified={creator.verified}
                  className="mb-3 shadow-xl"
                />
                <div className="flex items-center gap-1.5 max-w-full">
                  <p className="font-display font-bold text-base text-white truncate">
                    {creator.displayName}
                  </p>
                  {creator.verified && <VerifiedBadge />}
                </div>
                <p className="text-xs text-white/75 mb-3 truncate max-w-full">
                  @{creator.username}
                </p>
                <button
                  type="button"
                  onClick={() => onToggleFollow(creator.id)}
                  className={`w-40 h-9 rounded-lg font-semibold text-sm transition-colors ${
                    creator.isFollowing
                      ? 'bg-white/20 text-white hover:bg-white/30'
                      : 'bg-[#FE2C55] text-white hover:bg-[#e8254b]'
                  }`}
                >
                  {creator.isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
