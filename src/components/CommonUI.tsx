import React from 'react';
import { Check } from 'lucide-react';

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TikTokLogo({
  size = 28,
  showWordmark = true,
  wordmarkText = 'Asad TikTok',
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  wordmarkText?: string;
  className?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2 select-none shrink-0 ${className}`}>
      <img
        src="/asad-logo.png"
        alt="Asad TikTok Logo"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="rounded-lg object-cover shrink-0 shadow-xs"
      />
      {showWordmark && (
        <span className="font-display font-extrabold text-[18px] tracking-tight text-zinc-900 dark:text-white whitespace-nowrap">
          {wordmarkText}
        </span>
      )}
    </div>
  );
}

export function UserAvatar({
  initials,
  gradient,
  imageUrl,
  size = 'md',
  verified = false,
  isLive = false,
  className = '',
}: {
  initials: string;
  gradient: string;
  imageUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  verified?: boolean;
  isLive?: boolean;
  className?: string;
}) {
  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-24 h-24 text-2xl',
  };

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${sizeMap[size]} rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center font-display font-bold text-white overflow-hidden ${
          isLive ? 'ring-2 ring-[#FE2C55] ring-offset-2 ring-offset-black' : 'border border-black/10 dark:border-white/15'
        }`}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={initials}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {verified && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#20D5EC] text-white flex items-center justify-center border-2 border-white dark:border-black"
          title="Verified"
        >
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
      )}
    </div>
  );
}

export function VerifiedBadge() {
  return (
    <span
      className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#20D5EC] text-white shrink-0"
      title="Verified account"
    >
      <Check className="w-2.5 h-2.5 stroke-[3]" />
    </span>
  );
}
