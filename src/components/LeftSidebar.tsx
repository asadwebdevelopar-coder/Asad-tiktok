import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Compass,
  Users,
  UserPlus,
  Tv,
  Send,
  Bell,
  PlusSquare,
  MoreHorizontal,
  Search,
  Coins,
  Smartphone,
  ChevronRight,
  ChevronLeft,
  Settings,
  Globe,
  Moon,
  Sun,
  Monitor,
  Clapperboard,
  Sparkles,
  Flame,
  Radio,
  ShoppingBag,
  HelpCircle,
  LogOut,
  Video,
  Image as ImageIcon,
  Check,
  Link2,
} from 'lucide-react';
import { CreatorProfile, MainRoute, StudioSection, ThemeMode } from '../types/app';
import { LANGUAGES_LIST } from '../data/mockData';
import { TikTokLogo, UserAvatar } from './CommonUI';
import { PWAInstallButton } from './PWAInstallBanner';

interface LeftSidebarProps {
  isLoggedIn: boolean;
  onOpenAuthModal: () => void;
  activeRoute: MainRoute;
  onNavigate: (route: MainRoute, studioTab?: StudioSection, uploadKind?: 'videos' | 'photos') => void;
  activeDrawer: 'none' | 'notifications' | 'messages';
  onToggleDrawer: (drawer: 'notifications' | 'messages') => void;
  currentUser: CreatorProfile;
  followedCreators: CreatorProfile[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  onRefreshForYou?: () => void;
  themeMode: ThemeMode;
  onThemeChange: (m: ThemeMode) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  unreadMessages: number;
  onOpenFooterModal: (topic: string) => void;
  onOpenLogoutModal: () => void;
  onOpenLinkModal: () => void;
}

export function LeftSidebar({
  isLoggedIn,
  onOpenAuthModal,
  activeRoute,
  onNavigate,
  activeDrawer,
  onToggleDrawer,
  currentUser,
  followedCreators,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onRefreshForYou,
  themeMode,
  onThemeChange,
  language,
  onLanguageChange,
  unreadMessages,
  onOpenFooterModal,
  onOpenLogoutModal,
  onOpenLinkModal,
}: LeftSidebarProps) {
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [uploadMenuTop, setUploadMenuTop] = useState(340);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [moreSubmenu, setMoreSubmenu] = useState<'root' | 'language' | 'theme'>('root');
  const moreRef = useRef<HTMLDivElement | null>(null);
  const uploadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
        setMoreSubmenu('root');
      }
      if (uploadRef.current && !uploadRef.current.contains(e.target as Node)) {
        setUploadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
    badge?: number;
  }[] = [
    {
      id: 'foryou',
      label: 'For You',
      icon: <Home className="w-[22px] h-[22px]" />,
      active: activeRoute === 'foryou' && activeDrawer === 'none',
      onClick: () => {
        if (activeRoute === 'foryou' && activeDrawer === 'none') {
          onRefreshForYou?.();
        } else {
          onNavigate('foryou');
        }
      },
    },
    {
      id: 'explore',
      label: 'Explore',
      icon: <Compass className="w-[22px] h-[22px]" />,
      active: activeRoute === 'explore' && activeDrawer === 'none',
      onClick: () => onNavigate('explore'),
    },
    {
      id: 'following',
      label: 'Following',
      icon: <Users className="w-[22px] h-[22px]" />,
      active: activeRoute === 'following' && activeDrawer === 'none',
      onClick: () => onNavigate('following'),
    },
    {
      id: 'friends',
      label: 'Friends',
      icon: <UserPlus className="w-[22px] h-[22px]" />,
      active: activeRoute === 'friends' && activeDrawer === 'none',
      onClick: () => onNavigate('friends'),
    },
    {
      id: 'live',
      label: 'LIVE',
      icon: <Tv className="w-[22px] h-[22px]" />,
      active: activeRoute === 'live' && activeDrawer === 'none',
      onClick: () => onNavigate('live'),
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <Send className="w-[21px] h-[21px]" />,
      active: activeDrawer === 'messages',
      onClick: () => onToggleDrawer('messages'),
      badge: unreadMessages,
    },
    {
      id: 'activity',
      label: 'Activity',
      icon: <Bell className="w-[22px] h-[22px]" />,
      active: activeDrawer === 'notifications',
      onClick: () => onToggleDrawer('notifications'),
    },
  ];

  const isCollapsed = activeDrawer !== 'none';

  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 h-screen sticky top-0 z-40 bg-white dark:bg-black border-r border-zinc-200 dark:border-zinc-900 transition-all duration-200 ${
        isCollapsed ? 'w-[76px] px-2.5' : 'w-[228px] px-3'
      } py-4`}
    >
      {/* Brand Mark */}
      <div className="flex items-center justify-between px-2 mb-4">
        <button
          type="button"
          onClick={() => onNavigate('foryou')}
          className="focus:outline-none"
          aria-label="Asad TikTok Home"
        >
          <TikTokLogo size={28} showWordmark={!isCollapsed} />
        </button>
      </div>

      {/* Search Bar */}
      {!isCollapsed ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchQuery.trim()) {
              onSearchSubmit?.(searchQuery.trim());
            }
          }}
          className="px-1 mb-4"
        >
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeRoute !== 'explore' && e.target.value.trim()) {
                  onNavigate('explore');
                }
              }}
              placeholder="Search @ID or link"
              className="w-full h-10 pl-9 pr-10 rounded-full bg-zinc-100 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-500 border border-transparent focus:border-zinc-300 dark:focus:border-zinc-700 focus:outline-none transition-colors"
            />
            {searchQuery.trim() && (
              <button
                type="submit"
                aria-label="Open searched TikTok ID"
                className="absolute right-1.5 w-7 h-7 rounded-full bg-[#FE2C55] hover:bg-[#e8254b] text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="mx-auto mb-4 w-11 h-11 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          title="Search"
        >
          <Search className="w-5 h-5" />
        </button>
      )}

      {/* Primary Nav Links */}
      <nav className="flex-1 overflow-y-auto no-scrollbar space-y-0.5">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            title={item.label}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-0' : 'gap-3.5 px-3'
            } h-11 rounded-lg font-display font-semibold text-[15px] transition-colors whitespace-nowrap relative ${
              item.active
                ? 'text-[#FE2C55] bg-rose-500/5 dark:bg-white/[0.06]'
                : 'text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
            }`}
          >
            <span className="relative shrink-0">
              {item.icon}
              {item.badge && item.badge > 0 ? (
                <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FE2C55] text-white text-[10px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </span>
            {!isCollapsed && <span>{item.label}</span>}
          </button>
        ))}

        {/* Upload button: click opens Upload directly, hover shows Videos / Photos fixed popover */}
        <div
          className="relative"
          ref={uploadRef}
          onMouseEnter={() => {
            if (uploadRef.current) {
              setUploadMenuTop(uploadRef.current.getBoundingClientRect().top);
            }
            setUploadMenuOpen(true);
          }}
          onMouseLeave={() => setUploadMenuOpen(false)}
        >
          <button
            type="button"
            onClick={() => {
              setUploadMenuOpen(false);
              onNavigate('studio', 'upload', 'videos');
            }}
            title="Upload"
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-0' : 'gap-3.5 px-3'
            } h-11 rounded-lg font-display font-semibold text-[15px] text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap`}
          >
            <PlusSquare className="w-[22px] h-[22px] shrink-0" />
            {!isCollapsed && <span>Upload</span>}
          </button>

          {uploadMenuOpen && (
            <div
              style={{ top: uploadMenuTop }}
              className={`fixed ${
                isCollapsed ? 'left-[72px]' : 'left-[224px]'
              } w-44 rounded-xl bg-white dark:bg-[#1F1F23] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-1.5 z-50`}
            >
              <button
                type="button"
                onClick={() => {
                  setUploadMenuOpen(false);
                  onNavigate('studio', 'upload', 'videos');
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
              >
                <Video className="w-4 h-4 text-zinc-500 dark:text-zinc-300" />
                <span>Videos</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMenuOpen(false);
                  onNavigate('studio', 'upload', 'photos');
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
              >
                <ImageIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-300" />
                <span>Photos</span>
              </button>
            </div>
          )}
        </div>

        {/* Profile or Log in */}
        {isLoggedIn ? (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              title="Profile"
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center px-0' : 'gap-3.5 px-3'
              } h-11 rounded-lg font-display font-semibold text-[15px] transition-colors whitespace-nowrap ${
                activeRoute === 'profile' && activeDrawer === 'none'
                  ? 'text-[#FE2C55] bg-rose-500/5 dark:bg-white/[0.06]'
                  : 'text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <UserAvatar
                initials={currentUser.avatarInitials}
                gradient={currentUser.avatarBg}
                imageUrl={currentUser.avatarImage}
                size="xs"
              />
              {!isCollapsed && <span className="truncate">Profile</span>}
            </button>
            <button
              type="button"
              onClick={onOpenLinkModal}
              title="Link / Switch TikTok ID"
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center px-0' : 'gap-3.5 px-3'
              } h-10 rounded-lg font-display font-semibold text-[13px] text-[#FE2C55] hover:bg-rose-500/10 transition-colors whitespace-nowrap`}
            >
              <Link2 className="w-[19px] h-[19px] shrink-0" />
              {!isCollapsed && <span>Link / Switch TikTok</span>}
            </button>
          </div>
        ) : (
          <div className="py-1.5 px-1">
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="w-full h-10 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-white font-display font-semibold text-sm transition-colors"
            >
              {isCollapsed ? 'TikTok' : 'Link TikTok / Log in'}
            </button>
          </div>
        )}

        {/* More Popover Trigger */}
        <div className="relative" ref={moreRef}>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen((o) => !o);
              setMoreSubmenu('root');
            }}
            title="More"
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-0' : 'gap-3.5 px-3'
            } h-11 rounded-lg font-display font-semibold text-[15px] text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap`}
          >
            <MoreHorizontal className="w-[22px] h-[22px] shrink-0" />
            {!isCollapsed && <span>More</span>}
          </button>

          {moreMenuOpen && (
            <div className="fixed left-[76px] md:left-[236px] top-6 bottom-6 w-[280px] max-h-[620px] rounded-2xl bg-white dark:bg-[#1B1B1E] border border-zinc-200 dark:border-zinc-800 shadow-2xl z-50 flex flex-col overflow-hidden">
              {moreSubmenu === 'root' && (
                <div className="flex-1 overflow-y-auto sleek-scroll p-2 space-y-3">
                  <div>
                    <p className="px-3 py-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Settings
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('settings');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Settings className="w-4 h-4" />
                        <span>General</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoreSubmenu('language')}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Globe className="w-4 h-4" />
                        <span>{language}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-zinc-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoreSubmenu('theme')}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Moon className="w-4 h-4" />
                        <span>
                          {themeMode === 'dark'
                            ? 'Dark mode'
                            : themeMode === 'light'
                            ? 'Light mode'
                            : 'Automatic'}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <Sun className="w-3.5 h-3.5" />
                        <Moon className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2">
                    <p className="px-3 py-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Tools
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('studio', 'home');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Clapperboard className="w-4 h-4" />
                        <span>Asad TikTok Studio</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('effects');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Sparkles className="w-4 h-4" />
                        <span>Create TikTok effects</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('promote');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Flame className="w-4 h-4" />
                        <span>Promote post</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('live');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Radio className="w-4 h-4" />
                        <span>LIVE tools</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-zinc-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('coins');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Coins className="w-4 h-4" />
                        <span>Get Coins</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('shop');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <ShoppingBag className="w-4 h-4" />
                        <span>Sell on TikTok Shop</span>
                      </span>
                    </button>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2">
                    <p className="px-3 py-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Other
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('help');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <HelpCircle className="w-4 h-4" />
                        <span>Help Center</span>
                      </span>
                    </button>
                    {isLoggedIn && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onOpenLogoutModal();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-[#FE2C55] hover:bg-rose-500/10"
                      >
                        <span className="flex items-center gap-3">
                          <LogOut className="w-4 h-4" />
                          <span>Log out</span>
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {moreSubmenu === 'language' && (
                <div className="flex flex-col h-full">
                  <div className="flex items-center gap-2 px-3 py-3 border-b border-zinc-200 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setMoreSubmenu('root')}
                      className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10"
                      aria-label="Back"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-display font-semibold text-sm">Language</span>
                  </div>
                  <div className="flex-1 overflow-y-auto sleek-scroll p-1.5">
                    {LANGUAGES_LIST.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          onLanguageChange(l.label);
                          setMoreSubmenu('root');
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10"
                      >
                        <span>{l.label}</span>
                        {language === l.label && <Check className="w-4 h-4 text-[#FE2C55]" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {moreSubmenu === 'theme' && (
                <div className="flex flex-col h-full">
                  <div className="flex items-center gap-2 px-3 py-3 border-b border-zinc-200 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setMoreSubmenu('root')}
                      className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10"
                      aria-label="Back"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-display font-semibold text-sm">Dark mode</span>
                  </div>
                  <div className="p-2 space-y-1">
                    {(
                      [
                        { id: 'auto', label: 'Automatic', icon: <Monitor className="w-4 h-4" /> },
                        { id: 'dark', label: 'Dark mode', icon: <Moon className="w-4 h-4" /> },
                        { id: 'light', label: 'Light mode', icon: <Sun className="w-4 h-4" /> },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onThemeChange(opt.id)}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                      >
                        <span className="flex items-center gap-3">
                          {opt.icon}
                          <span>{opt.label}</span>
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            themeMode === opt.id
                              ? 'border-[#FE2C55] bg-[#FE2C55]'
                              : 'border-zinc-400 dark:border-zinc-600'
                          }`}
                        >
                          {themeMode === opt.id && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Following accounts section */}
        {!isCollapsed && (
          <div className="pt-4 mt-3 border-t border-zinc-200 dark:border-zinc-900">
            <p className="px-3 mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Following accounts
            </p>
            <div className="space-y-1">
              {followedCreators.length === 0 ? (
                <p className="px-3 text-xs text-zinc-500">Accounts you follow will appear here.</p>
              ) : (
                followedCreators.slice(0, 4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onNavigate('following')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <UserAvatar
                      initials={acc.avatarInitials}
                      gradient={acc.avatarBg}
                      size="sm"
                      verified={acc.verified}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                        {acc.displayName}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">{acc.username}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Footer links */}
        {!isCollapsed && (
          <div className="pt-4 mt-3 border-t border-zinc-200 dark:border-zinc-900 px-3 space-y-1.5 text-xs text-zinc-500 dark:text-zinc-500">
            <div className="flex flex-col items-start gap-1">
              <button
                type="button"
                onClick={() => onOpenFooterModal('Company')}
                className="hover:text-zinc-800 dark:hover:text-zinc-300"
              >
                Company
              </button>
              <button
                type="button"
                onClick={() => onOpenFooterModal('Program')}
                className="hover:text-zinc-800 dark:hover:text-zinc-300"
              >
                Program
              </button>
              <button
                type="button"
                onClick={() => onOpenFooterModal('Terms & Policies')}
                className="hover:text-zinc-800 dark:hover:text-zinc-300"
              >
                Terms & Policies
              </button>
            </div>
            <p className="pt-1 text-[11px] text-zinc-400 dark:text-zinc-600">© 2026 Asad TikTok</p>
          </div>
        )}
      </nav>

      {/* Bottom Install, Get Coins & Get App pills */}
      {!isCollapsed ? (
        <div className="pt-3 mt-2 border-t border-zinc-200 dark:border-zinc-900 space-y-2">
          <PWAInstallButton
            label="Install App (PC / Mobile)"
            className="w-full h-9 px-3 rounded-lg bg-[#FE2C55] hover:bg-[#e8254b] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('coins')}
              className="flex-1 h-9 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Get Coins</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('getapp')}
              className="flex-1 h-9 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-300 shrink-0" />
              <span>Get App</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pt-3 mt-2 border-t border-zinc-200 dark:border-zinc-900 flex justify-center">
          <PWAInstallButton compact />
        </div>
      )}
    </aside>
  );
}
