import React, { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Heart,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { SceneTheme } from '../types/app';
import { formatDuration } from './CommonUI';

const SCENE_CONFIG: Record<
  SceneTheme,
  {
    bg1: string;
    bg2: string;
    accent: string;
    label: string;
    subtitle: string;
  }
> = {
  cartoon: {
    bg1: '#232042',
    bg2: '#4B2848',
    accent: '#F59E0B',
    label: 'CLASSIC CHASE',
    subtitle: 'Episode 47 · Hallway Sprint',
  },
  laptop_hacks: {
    bg1: '#0F172A',
    bg2: '#1E293B',
    accent: '#38BDF8',
    label: 'WINDOWS 11 SPEED BOOST',
    subtitle: 'Win + R → temp → clean',
  },
  mentalist_noir: {
    bg1: '#18181B',
    bg2: '#27272A',
    accent: '#EF4444',
    label: 'RED JOHN INVESTIGATION',
    subtitle: 'CBI Archive · Case File',
  },
  streetwear_suit: {
    bg1: '#1F2937',
    bg2: '#09090B',
    accent: '#E5E7EB',
    label: 'CLASSIC TAILORED FIT',
    subtitle: 'Slowmo Editorial Transition',
  },
  comedy_stage: {
    bg1: '#2E1065',
    bg2: '#831843',
    accent: '#F43F5E',
    label: 'MAZAAQ RAAT LIVE',
    subtitle: 'Comedy Stage Highlight',
  },
  chain_prank: {
    bg1: '#1E293B',
    bg2: '#334155',
    accent: '#FACC15',
    label: 'STREET MAGIC',
    subtitle: 'Jacket Swap Illusion',
  },
  keyboard_shortcut: {
    bg1: '#111827',
    bg2: '#1D4ED8',
    accent: '#60A5FA',
    label: 'WIN + ALT + R',
    subtitle: 'Instant Screen Recording',
  },
  coding_setup: {
    bg1: '#090D16',
    bg2: '#1E1B4B',
    accent: '#25F4EE',
    label: 'FULL-STACK STUDIO',
    subtitle: 'React · TypeScript · Tailwind',
  },
  neon_city: {
    bg1: '#0F0720',
    bg2: '#3B0764',
    accent: '#FE2C55',
    label: 'MIDNIGHT CITY',
    subtitle: 'Lofi Night Walk',
  },
  sunset_drift: {
    bg1: '#451A03',
    bg2: '#9A3412',
    accent: '#FBBF24',
    label: 'HIGHWAY SUNSET',
    subtitle: 'Golden Hour Drive',
  },
  gaming_arena: {
    bg1: '#020617',
    bg2: '#312E81',
    accent: '#A855F7',
    label: 'RANKED 1V4 CLUTCH',
    subtitle: '144 FPS Arena Replay',
  },
  food_sizzle: {
    bg1: '#27120B',
    bg2: '#7C2D12',
    accent: '#FB923C',
    label: 'STREET GRILL',
    subtitle: 'Night Market Sizzle',
  },
};

function drawAnimatedScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: SceneTheme,
  t: number
) {
  const cfg = SCENE_CONFIG[theme] || SCENE_CONFIG.coding_setup;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, cfg.bg1);
  grad.addColorStop(1, cfg.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Ambient soft radial glow
  const glowX = w * 0.5 + Math.sin(t * 1.1) * (w * 0.14);
  const glowY = h * 0.42 + Math.cos(t * 0.9) * (h * 0.08);
  const rad = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, w * 0.65);
  rad.addColorStop(0, cfg.accent + '44');
  rad.addColorStop(1, 'transparent');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // Theme-specific bespoke motion art
  if (theme === 'cartoon') {
    // Classic floor & pillars + bouncing character silhouettes
    ctx.fillStyle = '#3B2F4A';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.lineTo(w, h * 0.68);
    ctx.stroke();

    const runnerX = ((t * 110) % (w + 160)) - 80;
    const bounce = Math.abs(Math.sin(t * 7)) * 28;
    // Character 1 (black cat silhouette)
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(runnerX, h * 0.62 - bounce, 34, 24, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(runnerX + 26, h * 0.56 - bounce, 18, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(runnerX + 14, h * 0.52 - bounce);
    ctx.lineTo(runnerX + 22, h * 0.44 - bounce);
    ctx.lineTo(runnerX + 30, h * 0.51 - bounce);
    ctx.fill();
    // Speed lines
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const ly = h * 0.5 + i * 16;
      ctx.beginPath();
      ctx.moveTo(runnerX - 50 - i * 14, ly);
      ctx.lineTo(runnerX - 95 - i * 14, ly);
      ctx.stroke();
    }
  } else if (theme === 'laptop_hacks' || theme === 'keyboard_shortcut' || theme === 'coding_setup') {
    // Crisp laptop / terminal frame with animated typing & keys
    const padX = w * 0.1;
    const boxY = h * 0.24;
    const boxW = w * 0.8;
    const boxH = h * 0.38;
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, boxY, boxW, boxH, 16);
    ctx.fill();
    ctx.stroke();

    // Window dots
    ['#EF4444', '#F59E0B', '#22C55E'].forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(padX + 20 + idx * 16, boxY + 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Animated code / command bars
    const lines = 7;
    for (let i = 0; i < lines; i++) {
      const progress = Math.max(0, Math.min(1, (t * 1.4 - i * 0.25) % 3));
      const barW = (boxW - 48) * (0.35 + ((i * 37) % 55) / 100) * Math.min(1, progress + 0.35);
      ctx.fillStyle = i % 2 === 0 ? cfg.accent + 'CC' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.roundRect(padX + 24, boxY + 46 + i * 24, barW, 10, 5);
      ctx.fill();
    }

    if (theme === 'keyboard_shortcut') {
      // Glowing Win + Alt + R keycaps
      const keys = ['WIN', 'ALT', 'R'];
      keys.forEach((k, idx) => {
        const kx = w * 0.2 + idx * (w * 0.22);
        const ky = h * 0.68;
        const active = Math.floor(t * 2) % 3 === idx;
        ctx.fillStyle = active ? '#2563EB' : '#1F2937';
        ctx.strokeStyle = active ? '#93C5FD' : 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.roundRect(kx, ky, w * 0.17, 46, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(k, kx + w * 0.085, ky + 28);
      });
    }
  } else if (theme === 'comedy_stage') {
    // Neon stage arches + spotlights
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 1 ? '#25F4EE' : '#FE2C55';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, 70 + i * 42 + Math.sin(t * 2 + i) * 5, Math.PI, 0);
      ctx.stroke();
    }
    // Stage couch silhouette
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.roundRect(w * 0.16, h * 0.55, w * 0.68, 70, 18);
    ctx.fill();
  } else if (theme === 'neon_city' || theme === 'sunset_drift' || theme === 'gaming_arena') {
    // Perspective grid + pulsing equalizer / horizon sun
    const horizon = h * 0.54;
    if (theme === 'sunset_drift') {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(w * 0.5, horizon - 20, 62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = cfg.accent + '55';
    ctx.lineWidth = 1.5;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 18, horizon);
      ctx.lineTo(w * 0.5 + i * 85, h);
      ctx.stroke();
    }
    for (let j = 0; j < 7; j++) {
      const offset = ((t * 40 + j * 30) % 210) / 210;
      const y = horizon + offset * offset * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else {
    // Geometric editorial motion rings & film grain bars
    for (let i = 0; i < 5; i++) {
      const r = 45 + i * 32 + Math.sin(t * 1.5 + i) * 10;
      ctx.strokeStyle = `rgba(255,255,255,${0.22 - i * 0.03})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.44, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Audio waveform bars at middle-bottom
  const barCount = 24;
  const startX = w * 0.14;
  const barSpan = (w * 0.72) / barCount;
  for (let i = 0; i < barCount; i++) {
    const bh = 8 + Math.abs(Math.sin(t * 4.5 + i * 0.55)) * 28;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(startX + i * barSpan, h * 0.78 - bh / 2, Math.max(3, barSpan * 0.55), bh, 3);
    ctx.fill();
  }

  // Center kinetic typography badge
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.roundRect(w * 0.12, h * 0.34, w * 0.76, 86, 16);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.label, w * 0.5, h * 0.34 + 38);
  ctx.fillStyle = cfg.accent;
  ctx.font = '500 13px "DM Sans", sans-serif';
  ctx.fillText(cfg.subtitle, w * 0.5, h * 0.34 + 62);
}

export function SceneThumbnail({
  theme,
  imageUrl,
  videoUrl,
  className = '',
  children,
}: {
  theme: SceneTheme;
  imageUrl?: string;
  videoUrl?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const cfg = SCENE_CONFIG[theme] || SCENE_CONFIG.coding_setup;

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        background: `linear-gradient(145deg, ${cfg.bg1}, ${cfg.bg2})`,
      }}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={cfg.label}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : videoUrl ? (
        <video
          src={videoUrl}
          muted
          playsInline
          preload="metadata"
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${cfg.accent}, transparent 70%)`,
            }}
          />
          <div className="relative z-10 px-2.5 py-1.5 rounded-lg bg-black/35 backdrop-blur-xs border border-white/10">
            <p className="text-[11px] font-display font-bold tracking-tight text-white leading-tight">
              {cfg.label}
            </p>
            <p className="text-[9px] text-white/70 mt-0.5 truncate max-w-[140px]">
              {cfg.subtitle}
            </p>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

export function VideoScenePlayer({
  sceneTheme,
  videoUrl,
  imageUrl,
  audioUrl,
  slideshowImages,
  durationSec,
  isActive,
  isMuted,
  onToggleMute,
  autoScroll,
  onToggleAutoScroll,
  onEnded,
  onDoubleTapLike,
  compact = false,
  tiktokVideoId,
  tiktokShareUrl,
}: {
  sceneTheme: SceneTheme;
  videoUrl?: string;
  imageUrl?: string;
  audioUrl?: string;
  slideshowImages?: string[];
  durationSec: number;
  isActive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  autoScroll?: boolean;
  onToggleAutoScroll?: () => void;
  onEnded?: () => void;
  onDoubleTapLike?: () => void;
  compact?: boolean;
  tiktokVideoId?: string;
  tiktokShareUrl?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [realDuration, setRealDuration] = useState<number | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [embedActive, setEmbedActive] = useState(Boolean(isActive && tiktokVideoId));
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [embedTimedOut, setEmbedTimedOut] = useState(false);
  const [embedAttempt, setEmbedAttempt] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [heartBursts, setHeartBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const lastTapRef = useRef<number>(0);

  const validTikTokId =
    tiktokVideoId && /^\d{8,25}$/.test(tiktokVideoId) ? tiktokVideoId : undefined;

  const hasSlideshow = Array.isArray(slideshowImages) && slideshowImages.length > 0;
  const hasValidVideo = !hasSlideshow && Boolean(videoUrl) && !videoError;
  const isTikTokEmbed = !hasValidVideo && !hasSlideshow && Boolean(validTikTokId);
  const effectiveDuration = realDuration && realDuration > 0 ? realDuration : durationSec || 15;

  const sendTikTokCommand = (type: string, value?: number) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        value !== undefined
          ? { type, value, 'x-tiktok-player': true }
          : { type, 'x-tiktok-player': true },
        'https://www.tiktok.com'
      );
    } catch {
      // ignore cross-origin postMessage errors before iframe ready
    }
  };

  useEffect(() => {
    setRealDuration(null);
    setVideoError(false);
    setSlideIndex(0);
    setIframeLoaded(false);
    setPlayerReady(false);
    setEmbedTimedOut(false);
    setEmbedActive(Boolean(isActive && validTikTokId));
  }, [videoUrl, validTikTokId, isActive]);

  useEffect(() => {
    setIsPlaying(isActive);
    if (!isActive) {
      setCurrentTime(0);
      setSlideIndex(0);
      setEmbedActive(false);
      setIframeLoaded(false);
      setPlayerReady(false);
      setEmbedTimedOut(false);
    } else if (validTikTokId) {
      setEmbedActive(true);
    }
  }, [isActive, sceneTheme, videoUrl, validTikTokId]);

  // Listen for TikTok Player v1 postMessage readiness and time updates
  useEffect(() => {
    if (!embedActive || !validTikTokId || hasValidVideo) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const originUrl = new URL(event.origin);
        const host = originUrl.hostname.toLowerCase();
        if (
          originUrl.protocol !== 'https:' ||
          (host !== 'tiktok.com' && !host.endsWith('.tiktok.com'))
        ) {
          return;
        }
      } catch {
        return;
      }
      let payload: Record<string, unknown> | null = null;
      if (typeof event.data === 'string') {
        try {
          payload = JSON.parse(event.data) as Record<string, unknown>;
        } catch {
          payload = null;
        }
      } else if (event.data && typeof event.data === 'object') {
        payload = event.data as Record<string, unknown>;
      }
      if (!payload || !payload['x-tiktok-player']) return;

      if (payload.type === 'onPlayerReady' || payload.type === 'onStateChange') {
        setIframeLoaded(true);
        setPlayerReady(true);
        setEmbedTimedOut(false);
      }

      if (payload.type === 'onCurrentTime' && payload.value && typeof payload.value === 'object') {
        const val = payload.value as { currentTime?: number; duration?: number };
        if (typeof val.currentTime === 'number' && Number.isFinite(val.currentTime)) {
          setCurrentTime(val.currentTime);
        }
        if (typeof val.duration === 'number' && Number.isFinite(val.duration) && val.duration > 0) {
          setRealDuration(val.duration);
        }
        setIframeLoaded(true);
        setPlayerReady(true);
        setEmbedTimedOut(false);
      }
    };

    window.addEventListener('message', handleMessage);

    const fallbackTimeout = window.setTimeout(() => {
      setPlayerReady((ready) => {
        if (!ready) {
          setEmbedTimedOut(true);
        }
        return ready;
      });
    }, 8000);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.clearTimeout(fallbackTimeout);
    };
  }, [embedActive, validTikTokId, hasValidVideo, embedAttempt]);

  useEffect(() => {
    if (!iframeLoaded || playerReady) return;
    const settleTimer = window.setTimeout(() => {
      setPlayerReady(true);
      setEmbedTimedOut(false);
    }, 1500);
    return () => window.clearTimeout(settleTimer);
  }, [iframeLoaded, playerReady]);

  // Sync play/pause & mute state into TikTok Player v1 via postMessage so it behaves like a native post
  useEffect(() => {
    if (!isTikTokEmbed || !embedActive || !playerReady) return;
    sendTikTokCommand(isActive && isPlaying ? 'play' : 'pause');
    sendTikTokCommand(!isActive || isMuted ? 'mute' : 'unMute');
  }, [isTikTokEmbed, embedActive, playerReady, isActive, isPlaying, isMuted]);

  // Handle real <video> element playback when videoUrl exists
  useEffect(() => {
    if (!hasValidVideo) return;
    const vid = videoRef.current;
    if (!vid) return;
    if (isActive && isPlaying) {
      vid.muted = isMuted;
      vid.playbackRate = speed;
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } else {
      vid.pause();
      if (!isActive) {
        vid.muted = true;
        try {
          if (vid.currentTime !== 0) vid.currentTime = 0;
        } catch {
          // ignore seek before metadata
        }
      }
    }
  }, [hasValidVideo, isActive, isPlaying, isMuted, speed, videoUrl]);

  // Handle photo slideshow auto-advance & synced audio playback
  useEffect(() => {
    if (!hasSlideshow || !slideshowImages) return;
    const aud = audioRef.current;
    if (aud) {
      if (isActive && isPlaying) {
        aud.muted = isMuted;
        aud.play().catch(() => {});
      } else {
        aud.pause();
        if (!isActive) {
          aud.muted = true;
          try {
            aud.currentTime = 0;
          } catch {
            // ignore
          }
        }
      }
    }
    if (!isActive || !isPlaying || slideshowImages.length <= 1) return;
    const interval = window.setInterval(() => {
      setSlideIndex((prev) => {
        const next = prev + 1;
        if (next >= slideshowImages.length) {
          if (autoScroll && onEnded) onEnded();
          return 0;
        }
        return next;
      });
    }, Math.round(3000 / speed));
    return () => window.clearInterval(interval);
  }, [hasSlideshow, slideshowImages, isActive, isPlaying, isMuted, speed, autoScroll, onEnded]);

  // Handle procedural 60fps canvas animation when no active videoUrl/imageUrl/slideshow/TikTok embed
  useEffect(() => {
    if (hasValidVideo || hasSlideshow || imageUrl || isTikTokEmbed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let endedTriggered = false;

    const render = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      if (isActive && isPlaying) {
        elapsed += dt * speed;
        if (elapsed >= durationSec) {
          if (autoScroll && onEnded && !endedTriggered) {
            endedTriggered = true;
            elapsed = 0;
            onEnded();
          } else {
            elapsed = 0;
          }
        }
        setCurrentTime(elapsed);
      } else if (!isActive) {
        elapsed = 0;
        endedTriggered = false;
      }

      drawAnimatedScene(ctx, canvas.width, canvas.height, sceneTheme, now / 1000);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [hasValidVideo, hasSlideshow, imageUrl, isTikTokEmbed, isActive, isPlaying, speed, durationSec, sceneTheme, autoScroll, onEnded]);

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      const rect = e.currentTarget.getBoundingClientRect();
      const burstId = now;
      setHeartBursts((prev) => [
        ...prev,
        { id: burstId, x: e.clientX - rect.left, y: e.clientY - rect.top },
      ]);
      setTimeout(() => {
        setHeartBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 900);
      onDoubleTapLike?.();
    } else {
      setIsPlaying((p) => !p);
    }
    lastTapRef.current = now;
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
    } else if (isTikTokEmbed) {
      sendTikTokCommand('seekTo', val);
    }
  };

  const cycleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    const speeds = [1.0, 1.5, 2.0, 0.5];
    const nextIdx = (speeds.indexOf(speed) + 1) % speeds.length;
    setSpeed(speeds[nextIdx]);
  };

  const progressPct = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <div
      className="relative w-full h-full bg-zinc-950 overflow-hidden select-none cursor-pointer group"
      onClick={handleStageTap}
    >
      {hasSlideshow && slideshowImages ? (
        <div className="relative w-full h-full bg-black overflow-hidden">
          {audioUrl && (
            <audio ref={audioRef} src={audioUrl} loop muted={!isActive || isMuted} />
          )}
          <img
            src={slideshowImages[slideIndex % slideshowImages.length]}
            alt={`Slide ${slideIndex + 1}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-opacity duration-300"
          />
          {slideshowImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIndex((i) => (i - 1 + slideshowImages.length) % slideshowImages.length);
                }}
                aria-label="Previous slide"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIndex((i) => (i + 1) % slideshowImages.length);
                }}
                aria-label="Next slide"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs">
                {slideshowImages.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIndex % slideshowImages.length
                        ? 'w-4 bg-[#FE2C55]'
                        : 'w-1.5 bg-white/45'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      ) : hasValidVideo ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={imageUrl}
          preload="auto"
          playsInline
          muted={!isActive || isMuted}
          loop={!autoScroll}
          onPlay={(e) => {
            if (!isActive) {
              e.currentTarget.pause();
              e.currentTarget.muted = true;
            }
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setRealDuration(d);
          }}
          onTimeUpdate={(e) => {
            if (isActive) setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={() => isActive && autoScroll && onEnded?.()}
          onError={() => setVideoError(true)}
          className="w-full h-full object-cover"
        />
      ) : embedActive && validTikTokId ? (
        <div className="relative w-full h-full bg-black overflow-hidden">
          <iframe
            ref={iframeRef}
            key={`${validTikTokId}-${embedAttempt}`}
            src={`https://www.tiktok.com/player/v1/${validTikTokId}?embed_from=oembed&autoplay=1&muted=1&loop=1&controls=0&music_info=0&description=0&rel=0`}
            title="Asad TikTok video player"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            onLoad={() => setIframeLoaded(true)}
            className="w-full h-full border-0 bg-black pointer-events-none"
          />

          {/* Asad TikTok branded loading / retry cover — stays inside Asad TikTok, no new tabs */}
          {!playerReady && (
            <div
              className="absolute inset-0 z-10 bg-black flex flex-col items-center justify-center p-6 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative mb-3">
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-[#25F4EE]/30 via-transparent to-[#FE2C55]/30 blur-md animate-pulse" />
                <img
                  src="/asad-logo.png"
                  alt="Asad TikTok"
                  className="relative w-24 h-24 rounded-2xl object-cover shadow-2xl border border-white/10"
                />
              </div>
              <p className="text-sm font-display font-bold text-white tracking-tight">Asad TikTok</p>
              {!embedTimedOut ? (
                <div className="mt-2 flex items-center gap-2 text-xs text-zinc-400">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#FE2C55] border-t-transparent animate-spin" />
                  <span>Loading video...</span>
                </div>
              ) : (
                <div className="mt-3 flex flex-col items-center gap-2.5 max-w-[230px]">
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Video preview slow hai — neeche se reload karein.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIframeLoaded(false);
                      setPlayerReady(false);
                      setEmbedTimedOut(false);
                      setEmbedAttempt((n) => n + 1);
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#FE2C55] hover:bg-[#e8254b] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Reload Video
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : imageUrl ? (
        <img
          src={imageUrl}
          alt="Post visual"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <canvas
          ref={canvasRef}
          width={450}
          height={800}
          className="w-full h-full object-cover"
        />
      )}

      {/* Subtle top-right sound toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleMute();
        }}
        aria-label={isMuted ? 'Unmute video' : 'Mute video'}
        className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/65 transition-colors"
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>

      {/* Center Play/Pause indicator (only shown when active video is paused by user) */}
      {isActive && !isPlaying && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/20 pointer-events-none">
          <div className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white shadow-xl">
            <Play className="w-8 h-8 fill-white ml-1" />
          </div>
        </div>
      )}

      {/* Double-tap heart burst */}
      {heartBursts.map((b) => (
        <div
          key={b.id}
          className="absolute z-30 pointer-events-none animate-float-heart"
          style={{ left: b.x - 28, top: b.y - 28 }}
        >
          <Heart className="w-14 h-14 text-[#FE2C55] fill-[#FE2C55] drop-shadow-lg" />
        </div>
      ))}

      {/* Bottom scrub bar & playback controls (matches video walkthrough at 0:00-0:15) */}
      {!compact && (
        <div
          className="absolute bottom-0 left-0 right-0 z-20 px-3 pb-2 pt-4 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative flex items-center gap-2 mb-1.5">
            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.1}
              value={currentTime}
              onChange={handleScrub}
              aria-label="Seek video"
              className="w-full h-1 accent-[#FE2C55] cursor-pointer bg-white/25 rounded-full"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/85 font-mono tabular-nums">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="hover:text-white transition-colors"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <span>
                {formatDuration(currentTime)} / {formatDuration(effectiveDuration)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {onToggleAutoScroll && (
                <button
                  type="button"
                  onClick={onToggleAutoScroll}
                  className="inline-flex items-center gap-1.5 font-sans text-[11px] text-white/90 hover:text-white"
                >
                  <span>Auto scroll</span>
                  <span
                    className={`w-7 h-4 rounded-full relative transition-colors ${
                      autoScroll ? 'bg-[#FE2C55]' : 'bg-white/30'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                        autoScroll ? 'left-3.5' : 'left-0.5'
                      }`}
                    />
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={cycleSpeed}
                className="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white font-mono text-[11px] transition-colors"
                title="Playback speed"
              >
                {speed.toFixed(1)}x
              </button>
            </div>
          </div>
          {/* Thin progress indicator line */}
          <div
            className="hidden group-hover:block absolute bottom-0 left-0 h-0.5 bg-[#FE2C55]"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </div>
  );
}
