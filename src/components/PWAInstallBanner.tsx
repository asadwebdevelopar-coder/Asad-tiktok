import React, { useState } from 'react';
import { Download, Monitor, Smartphone, Share, X, Check } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
  label = 'Install App',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Install Asad TikTok on Mobile or PC"
        className={
          className ||
          `inline-flex items-center justify-center gap-2 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white font-semibold transition-colors ${
            compact ? 'w-11 h-11 p-0' : 'px-3.5 py-2 text-xs'
          }`
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        {!compact && <span className="whitespace-nowrap">{label}</span>}
      </button>

      {guideOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B1B1E] text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Install Asad TikTok on Mobile or PC</h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs leading-relaxed">
              {isIOS ? (
                <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 p-4 space-y-2">
                  <p className="font-bold text-sm flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#FE2C55]" />
                    Install on iPhone / iPad (Safari)
                  </p>
                  <p className="text-zinc-600 dark:text-zinc-300">
                    1. Tap the <Share className="w-3.5 h-3.5 inline mx-0.5" /> <strong>Share</strong> button in Safari&apos;s toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 p-4 space-y-1.5">
                    <p className="font-bold text-sm flex items-center gap-2">
                      <Monitor className="w-4 h-4 text-[#FE2C55]" />
                      Install on PC / Laptop (Chrome / Edge)
                    </p>
                    <p className="text-zinc-600 dark:text-zinc-300">
                      Open this app directly in its own browser tab, then click the <strong>Install</strong> icon in the address bar (or open Browser Menu ⋮ → <strong>Cast, save, and share</strong> → <strong>Install Asad TikTok</strong>).
                    </p>
                  </div>

                  <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 p-4 space-y-1.5">
                    <p className="font-bold text-sm flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-[#25F4EE]" />
                      Install on Android Mobile
                    </p>
                    <p className="text-zinc-600 dark:text-zinc-300">
                      Open in Chrome and tap <strong>⋮ Menu → Install app</strong> (or <strong>Add to Home screen</strong>) to download it as a standalone app.
                    </p>
                  </div>
                </>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 1800);
                  }}
                  className="flex-1 h-10 rounded-xl border border-zinc-300 dark:border-zinc-700 font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-white/10"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : null}
                  <span>{copiedUrl ? 'App link copied!' : 'Copy App Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-[#FE2C55] text-white font-semibold"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 md:bottom-4 left-4 z-[60] flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>Offline Mode — Cached app &amp; saved videos active</span>
    </div>
  );
};
