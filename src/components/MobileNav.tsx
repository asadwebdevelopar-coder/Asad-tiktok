import React, { useState } from 'react';
import {
  Home,
  Compass,
  Plus,
  Inbox,
  User,
  Menu,
  X,
  Search,
  Tv,
  Users,
  Clapperboard,
  Settings,
  Moon,
  Sun,
  HelpCircle,
  Coins,
  Smartphone,
  Flame,
  Sparkles,
  Send,
  LogOut,
  LogIn,
  Link2,
} from 'lucide-react';
import { MainRoute, StudioSection, ThemeMode } from '../types/app';
import { TikTokLogo } from './CommonUI';
import { PWAInstallButton } from './PWAInstallBanner';

interface MobileNavProps {
  isLoggedIn: boolean;
  onOpenAuthModal: () => void;
  onOpenLogoutModal: () => void;
  activeRoute: MainRoute;
  onNavigate: (route: MainRoute, studioTab?: StudioSection) => void;
  activeDrawer: 'none' | 'notifications' | 'messages';
  onToggleDrawer: (drawer: 'notifications' | 'messages') => void;
  themeMode: ThemeMode;
  onThemeChange: (m: ThemeMode) => void;
  unreadMessages: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  onRefreshForYou?: () => void;
  onOpenLinkModal: () => void;
}

export function MobileNav({
  isLoggedIn,
  onOpenAuthModal,
  onOpenLogoutModal,
  activeRoute,
  onNavigate,
  activeDrawer,
  onToggleDrawer,
  themeMode,
  onThemeChange,
  unreadMessages,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onRefreshForYou,
  onOpenLinkModal,
}: MobileNavProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const isFeedOverlay = activeRoute === 'foryou' || activeRoute === 'following';

  return (
    <>
      {/* Mobile Top Bar (compact <= 52px) */}
      <header
        className={`md:hidden fixed top-0 left-0 right-0 z-40 h-13 px-3 flex items-center justify-between transition-colors ${
          isFeedOverlay
            ? 'bg-gradient-to-b from-black/75 to-transparent text-white'
            : 'bg-white/90 dark:bg-black/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-900 text-zinc-900 dark:text-white'
        }`}
      >
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="Open menu"
          className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10"
        >
          <Menu className="w-5 h-5" />
        </button>

        {searchOpen ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (searchQuery.trim()) {
                onSearchSubmit?.(searchQuery.trim());
                setSearchOpen(false);
              }
            }}
            className="flex-1 mx-2 flex items-center gap-1.5"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeRoute !== 'explore' && e.target.value.trim()) onNavigate('explore');
              }}
              placeholder="Search @ID or TikTok link..."
              autoFocus
              className="w-full h-9 px-3 rounded-full bg-zinc-900/85 text-white text-sm border border-white/20 focus:outline-none focus:border-[#FE2C55]"
            />
            {searchQuery.trim() && (
              <button
                type="submit"
                className="h-9 px-3 rounded-full bg-[#FE2C55] text-white text-xs font-semibold shrink-0"
              >
                Open
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="w-9 h-9 flex items-center justify-center shrink-0"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-3 text-sm font-display font-bold">
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className={`px-1.5 py-1 whitespace-nowrap ${
                activeRoute === 'live' ? 'text-[#FE2C55]' : 'opacity-75 hover:opacity-100'
              }`}
            >
              LIVE
            </button>
            <button
              type="button"
              onClick={() => onNavigate('following')}
              className={`px-1.5 py-1 whitespace-nowrap ${
                activeRoute === 'following'
                  ? 'underline decoration-2 underline-offset-4 opacity-100'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              Following
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeRoute === 'foryou') {
                  onRefreshForYou?.();
                } else {
                  onNavigate('foryou');
                }
              }}
              className={`px-1.5 py-1 whitespace-nowrap ${
                activeRoute === 'foryou'
                  ? 'underline decoration-2 underline-offset-4 opacity-100'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              For You
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setSearchOpen((s) => !s)}
          aria-label="Search"
          className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10"
        >
          <Search className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Fixed Bottom Thumb Bar (h-14) */}
      <nav
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 px-2 grid grid-cols-5 items-center border-t backdrop-blur-md ${
          isFeedOverlay
            ? 'bg-black/90 border-white/10 text-white'
            : 'bg-white/95 dark:bg-black/95 border-zinc-200 dark:border-zinc-900 text-zinc-900 dark:text-white'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (activeRoute === 'foryou' && activeDrawer === 'none') {
              onRefreshForYou?.();
            } else {
              onNavigate('foryou');
            }
          }}
          className={`flex flex-col items-center justify-center min-h-[44px] ${
            activeRoute === 'foryou' && activeDrawer === 'none'
              ? 'text-[#FE2C55]'
              : 'opacity-75'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5">Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className={`flex flex-col items-center justify-center min-h-[44px] ${
            activeRoute === 'explore' || activeRoute === 'friends'
              ? 'text-[#FE2C55]'
              : 'opacity-75'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5">Explore</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('studio', 'upload')}
          aria-label="Upload video"
          className="flex items-center justify-center min-h-[44px]"
        >
          <div className="relative w-11 h-7 rounded-lg bg-white text-black flex items-center justify-center shadow-[inset_3px_0_0_#25F4EE,inset_-3px_0_0_#FE2C55]">
            <Plus className="w-5 h-5 stroke-[2.75]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onToggleDrawer('notifications')}
          className={`relative flex flex-col items-center justify-center min-h-[44px] ${
            activeDrawer !== 'none' ? 'text-[#FE2C55]' : 'opacity-75'
          }`}
        >
          <div className="relative">
            <Inbox className="w-5 h-5" />
            {unreadMessages > 0 && (
              <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 rounded-full bg-[#FE2C55] text-white text-[9px] font-bold flex items-center justify-center">
                {unreadMessages}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium mt-0.5">Inbox</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className={`flex flex-col items-center justify-center min-h-[44px] ${
            activeRoute === 'profile' && activeDrawer === 'none'
              ? 'text-[#FE2C55]'
              : 'opacity-75'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5">Profile</span>
        </button>
      </nav>

      {/* Mobile Full Feature Drawer */}
      {sheetOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSheetOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#121215] text-zinc-900 dark:text-white flex flex-col z-10 shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
              <TikTokLogo size={24} />
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {[
                { label: 'Link / Switch TikTok ID', icon: <Link2 className="w-4 h-4 text-[#FE2C55]" />, action: onOpenLinkModal },
                { label: 'Friends', icon: <Users className="w-4 h-4" />, action: () => onNavigate('friends') },
                { label: 'LIVE', icon: <Tv className="w-4 h-4" />, action: () => onNavigate('live') },
                { label: 'Messages', icon: <Send className="w-4 h-4" />, action: () => onToggleDrawer('messages') },
                { label: 'Asad TikTok Studio', icon: <Clapperboard className="w-4 h-4" />, action: () => onNavigate('studio', 'home') },
                { label: 'Promote post', icon: <Flame className="w-4 h-4" />, action: () => onNavigate('promote') },
                { label: 'Effect House', icon: <Sparkles className="w-4 h-4" />, action: () => onNavigate('effects') },
                { label: 'Settings', icon: <Settings className="w-4 h-4" />, action: () => onNavigate('settings') },
                { label: 'Get Coins', icon: <Coins className="w-4 h-4 text-amber-400" />, action: () => onNavigate('coins') },
                { label: 'Get App', icon: <Smartphone className="w-4 h-4" />, action: () => onNavigate('getapp') },
                { label: 'Help Center', icon: <HelpCircle className="w-4 h-4" />, action: () => onNavigate('help') },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    item.action();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}

              <div className="pt-3 mt-2 border-t border-zinc-200 dark:border-zinc-800 px-3 space-y-3">
                <PWAInstallButton
                  label="Install Asad TikTok"
                  className="w-full h-10 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-black text-xs font-semibold flex items-center justify-center gap-2"
                />
                <div>
                  <p className="text-xs font-medium text-zinc-500 mb-2">Appearance</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onThemeChange('dark')}
                      className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border ${
                        themeMode === 'dark'
                          ? 'bg-zinc-900 text-white border-[#FE2C55]'
                          : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      Dark
                    </button>
                    <button
                      type="button"
                      onClick={() => onThemeChange('light')}
                      className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border ${
                        themeMode === 'light'
                          ? 'bg-zinc-100 text-zinc-900 border-[#FE2C55]'
                          : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      Light
                    </button>
                  </div>
                </div>

                {isLoggedIn ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSheetOpen(false);
                      onOpenLogoutModal();
                    }}
                    className="w-full h-10 rounded-xl bg-rose-500/10 text-[#FE2C55] text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSheetOpen(false);
                      onOpenAuthModal();
                    }}
                    className="w-full h-10 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Create ID / Log in</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
