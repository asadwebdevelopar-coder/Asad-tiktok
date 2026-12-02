import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  Lock,
  Bell,
  Briefcase,
  Megaphone,
  Clock,
  SlidersHorizontal,
  Users,
  Accessibility,
  ChevronRight,
  Check,
  Search,
  MessageCircle,
  X,
  Send,
  Sparkles,
  Download,
  Copy,
  AlertCircle,
  ShoppingBag,
  Store,
  TrendingUp,
} from 'lucide-react';
import { CreatorProfile, VideoPost } from '../types/app';
import { TikTokLogo, UserAvatar } from './CommonUI';
import { SceneThumbnail } from './VideoScenePlayer';
import { PWAInstallButton } from './PWAInstallBanner';

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`w-11 h-6 rounded-full relative transition-colors shrink-0 ${
        checked ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'left-5.5' : 'left-0.5'
        }`}
      />
    </button>
  );
}

/* ---------------- 1. SETTINGS PAGE ---------------- */
export function SettingsPage({
  onBack,
  currentUser,
  onOpenUpload,
  onDeleteAccount,
}: {
  onBack: () => void;
  currentUser: CreatorProfile;
  onOpenUpload: () => void;
  onDeleteAccount?: () => void;
}) {
  const [activeCat, setActiveCat] = useState('Manage account');
  const [privateAcc, setPrivateAcc] = useState(false);
  const [desktopNotif, setDesktopNotif] = useState(false);
  const [bizVerify, setBizVerify] = useState(false);
  const [targetedAds, setTargetedAds] = useState(true);
  const [offTiktokAds, setOffTiktokAds] = useState(true);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [dataRequested, setDataRequested] = useState(false);

  const cats = [
    { id: 'Manage account', icon: <User className="w-4 h-4" /> },
    { id: 'Privacy', icon: <Lock className="w-4 h-4" /> },
    { id: 'Push notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'Business verification', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'Ads', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'Screen time', icon: <Clock className="w-4 h-4" /> },
    { id: 'Content preferences', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'Family Pairing', icon: <Users className="w-4 h-4" /> },
    { id: 'Accessibility', icon: <Accessibility className="w-4 h-4" /> },
  ];

  const scrollToSection = (id: string) => {
    setActiveCat(id);
    const el = document.getElementById(`settings-${id.replace(/\s+/g, '-').toLowerCase()}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black text-zinc-900 dark:text-white flex flex-col">
      <header className="h-14 px-4 md:px-8 bg-white dark:bg-[#121214] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <TikTokLogo size={24} />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenUpload}
            className="h-9 px-3.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
          >
            + Upload
          </button>
          <UserAvatar
            initials={currentUser.avatarInitials}
            gradient={currentUser.avatarBg}
            imageUrl={currentUser.avatarImage}
            size="sm"
          />
        </div>
      </header>

      <div className="max-w-5xl w-full mx-auto flex-1 p-4 md:p-8 flex flex-col md:flex-row gap-6">
        <aside className="w-full md:w-60 shrink-0 bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-2 h-fit md:sticky md:top-20 flex md:flex-col gap-1 overflow-x-auto no-scrollbar">
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => scrollToSection(c.id)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                activeCat === c.id
                  ? 'text-[#FE2C55] bg-rose-500/10'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5'
              }`}
            >
              {c.icon}
              <span>{c.id}</span>
            </button>
          ))}
        </aside>

        <main className="flex-1 bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 md:p-8 space-y-8">
          <section id="settings-manage-account" className="space-y-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display font-bold text-xl">Manage account</h2>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-semibold">Account control</p>
                <p className="text-xs text-zinc-500">Log out &amp; delete current account ID</p>
              </div>
              <button
                type="button"
                onClick={onDeleteAccount}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500/10 text-[#FE2C55] hover:bg-rose-500/20 text-xs font-semibold inline-flex items-center gap-1"
              >
                <span>Delete / Log out</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-semibold">Account region</p>
                <p className="text-xs text-zinc-500">Initial registration region</p>
              </div>
              <span className="text-xs font-semibold text-zinc-500">Pakistan / Global</span>
            </div>
          </section>

          <section id="settings-privacy" className="space-y-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display font-bold text-xl">Privacy</h2>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Private account</p>
                <p className="text-xs text-zinc-500">
                  With a private account, only users you approve can follow you and watch your videos.
                </p>
              </div>
              <ToggleSwitch checked={privateAcc} onChange={() => setPrivateAcc((v) => !v)} label="Private account" />
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-semibold">Download your data</p>
                <p className="text-xs text-zinc-500">Get a copy of your TikTok data</p>
              </div>
              <button
                type="button"
                onClick={() => setDataRequested(true)}
                className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold"
              >
                {dataRequested ? 'Requested ✓' : 'Request'}
              </button>
            </div>
          </section>

          <section id="settings-push-notifications" className="space-y-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display font-bold text-xl">Push notifications</h2>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Allow in browser</p>
                <p className="text-xs text-zinc-500">
                  Stay on top of notifications for likes, comments, and latest videos.
                </p>
              </div>
              <ToggleSwitch checked={desktopNotif} onChange={() => setDesktopNotif((v) => !v)} label="Browser notifications" />
            </div>
          </section>

          <section id="settings-business-verification" className="space-y-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display font-bold text-xl">Business verification</h2>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Business verification</p>
                <p className="text-xs text-zinc-500">
                  Verify your business to access marketing tools and exclusive features.
                </p>
              </div>
              <ToggleSwitch checked={bizVerify} onChange={() => setBizVerify((v) => !v)} label="Business verification" />
            </div>
          </section>

          <section id="settings-ads" className="space-y-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display font-bold text-xl">Ads</h2>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Targeted ads outside of TikTok</p>
                <p className="text-xs text-zinc-500">Manage personalized advertising preferences.</p>
              </div>
              <ToggleSwitch checked={targetedAds} onChange={() => setTargetedAds((v) => !v)} label="Targeted ads" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Using Off-TikTok activity for ad targeting</p>
                <p className="text-xs text-zinc-500">Tailor ads based on advertiser partner signals.</p>
              </div>
              <ToggleSwitch checked={offTiktokAds} onChange={() => setOffTiktokAds((v) => !v)} label="Off-TikTok ads" />
            </div>
          </section>

          <section id="settings-screen-time" className="space-y-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-display font-bold text-xl">Screen time</h2>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Weekly screen time updates</p>
                <p className="text-xs text-zinc-500">Stay updated on your time from your Inbox.</p>
              </div>
              <ToggleSwitch checked={weeklySummary} onChange={() => setWeeklySummary((v) => !v)} label="Weekly screen time" />
            </div>
          </section>

          <section id="settings-accessibility" className="space-y-4">
            <h2 className="font-display font-bold text-xl">Accessibility</h2>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Increase color contrast</p>
                <p className="text-xs text-zinc-500">Increases color contrast when visiting on desktop.</p>
              </div>
              <ToggleSwitch checked={highContrast} onChange={() => setHighContrast((v) => !v)} label="Color contrast" />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

/* ---------------- 2. PROMOTE POST PAGE ---------------- */
export function PromotePage({
  onBack,
  posts,
  currentUser,
}: {
  onBack: () => void;
  posts: VideoPost[];
  currentUser: CreatorProfile;
}) {
  const [navTab, setNavTab] = useState<'create' | 'dashboard' | 'mine'>('create');
  const [goalTab, setGoalTab] = useState<'Boost account' | 'Get sales' | 'Get leads'>('Boost account');
  const [goalChoice, setGoalChoice] = useState('More video views');
  const [selectedPack, setSelectedPack] = useState('reach');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [orders, setOrders] = useState<{ id: string; title: string; cost: string; status: string }[]>([]);

  const packs = [
    { id: 'reach', title: 'Reach more people', sub: 'in 12 hours · 69.11K - 147.56K Video views', price: 'S$11.00' },
    { id: 'interact', title: 'Get more interactions', sub: '6.64K - 15.5K Likes & comments', price: 'S$56.00' },
    { id: 'follow', title: 'Grow your following', sub: '43 - 215 New followers', price: 'S$320.00' },
  ];

  const activePack = packs.find((p) => p.id === selectedPack) || packs[0];
  const myPost = posts.find((p) => p.authorId === 'me') || posts[0];

  const handlePay = () => {
    if (!agreedTerms) return;
    setOrders((prev) => [
      { id: String(Date.now()), title: myPost?.caption || 'Promoted Post', cost: activePack.price, status: 'Active' },
      ...prev,
    ]);
    setNavTab('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8F8F9] dark:bg-[#0D0D10] text-zinc-900 dark:text-white flex flex-col">
      <header className="h-14 px-4 md:px-8 bg-white dark:bg-[#141418] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <TikTokLogo size={24} wordmarkText="Asad TikTok Promote" />
        </div>
        <UserAvatar initials={currentUser.avatarInitials} gradient={currentUser.avatarBg} size="sm" />
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        <aside className="w-full md:w-56 bg-white dark:bg-[#141418] border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 p-3 flex md:flex-col gap-2">
          <button
            type="button"
            onClick={() => setNavTab('create')}
            className="h-10 px-4 rounded-full bg-[#FE2C55] text-white text-sm font-semibold"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setNavTab('dashboard')}
            className={`px-3 py-2 rounded-lg text-sm font-semibold text-left ${
              navTab === 'dashboard' ? 'text-[#FE2C55] bg-rose-500/10' : ''
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setNavTab('mine')}
            className={`px-3 py-2 rounded-lg text-sm font-semibold text-left ${
              navTab === 'mine' ? 'text-[#FE2C55] bg-rose-500/10' : ''
            }`}
          >
            Mine
          </button>
        </aside>

        <main className="flex-1 p-4 md:p-8 max-w-3xl mx-auto w-full space-y-6">
          {navTab === 'create' && (
            <>
              <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                <h2 className="font-display font-bold text-base">Choose your goal</h2>
                <div className="flex items-center gap-4 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold">
                  {(['Boost account', 'Get sales', 'Get leads'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGoalTab(g)}
                      className={`pb-2 border-b-2 ${goalTab === g ? 'border-zinc-900 dark:border-white' : 'border-transparent text-zinc-500'}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  {['More likes & comments', 'More video views', 'More followers', 'More profile views'].map(
                    (opt) => (
                      <label key={opt} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-white/5 cursor-pointer text-sm">
                        <span>{opt}</span>
                        <input
                          type="radio"
                          name="goal"
                          checked={goalChoice === opt}
                          onChange={() => setGoalChoice(opt)}
                          className="accent-[#FE2C55]"
                        />
                      </label>
                    )
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                <h2 className="font-display font-bold text-base">Select creatives</h2>
                {myPost && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900">
                    <div className="w-12 h-14 rounded-lg overflow-hidden shrink-0">
                      <SceneThumbnail theme={myPost.sceneTheme} className="w-full h-full" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{myPost.caption}</p>
                      <p className="text-xs text-zinc-500">Posted on {myPost.createdAt}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                <h2 className="font-display font-bold text-base">Choose a promotion pack</h2>
                {packs.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setSelectedPack(pack.id)}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
                      selectedPack === pack.id
                        ? 'border-[#FE2C55] bg-rose-500/5'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold">{pack.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{pack.sub}</p>
                    </div>
                    <span className="font-mono font-bold text-sm">{pack.price}</span>
                  </button>
                ))}
              </div>

              <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 flex flex-wrap items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-xs text-zinc-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="accent-[#FE2C55]"
                  />
                  <span>I agree to the Promote Program Terms and Advertising Policy.</span>
                </label>
                <div className="flex items-center gap-4">
                  <span className="font-mono font-bold text-lg">{activePack.price}</span>
                  <button
                    type="button"
                    disabled={!agreedTerms}
                    onClick={handlePay}
                    className="h-10 px-8 rounded-lg bg-[#FE2C55] text-white text-sm font-semibold disabled:opacity-40"
                  >
                    Pay
                  </button>
                </div>
              </div>
            </>
          )}

          {navTab === 'dashboard' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5">
                <h2 className="font-display font-bold text-base mb-4">Results overview (Last 28 days)</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'Ad cost', val: orders.length ? orders[0].cost : 'S$0' },
                    { label: 'Video views', val: orders.length ? '1,420' : '0' },
                    { label: 'New followers', val: orders.length ? '18' : '0' },
                    { label: 'Profile views', val: orders.length ? '94' : '0' },
                  ].map((s) => (
                    <div key={s.label}>
                      <p className="text-xs text-zinc-500">{s.label}</p>
                      <p className="font-display font-bold text-xl tabular-nums mt-1">{s.val}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5">
                <h2 className="font-display font-bold text-base mb-3">Order history</h2>
                {orders.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm text-zinc-500">You don&apos;t have any past orders.</p>
                    <button
                      type="button"
                      onClick={() => setNavTab('create')}
                      className="px-5 py-2 rounded-lg bg-[#FE2C55] text-white text-xs font-semibold"
                    >
                      Try promote
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {orders.map((o) => (
                      <div key={o.id} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 flex items-center justify-between text-sm">
                        <span className="font-semibold">{o.title}</span>
                        <span className="font-mono">{o.cost} · {o.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {navTab === 'mine' && (
            <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
              {['Discount coupons', 'Beneficiary and payer', 'Payment', 'Requests', 'Help center', 'Invoices'].map(
                (row) => (
                  <div key={row} className="flex items-center justify-between p-4 text-sm font-medium">
                    <span>{row}</span>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </div>
                )
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* ---------------- 3. EFFECT HOUSE PAGE ---------------- */
export function EffectHousePage({ onBack }: { onBack: () => void }) {
  const [downloaded, setDownloaded] = useState(false);
  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <header className="h-16 px-4 md:px-10 border-b border-zinc-900 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="p-2 rounded-lg hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <TikTokLogo size={24} wordmarkText="Asad TikTok Effects" />
        </div>
        <button
          type="button"
          onClick={() => setDownloaded(true)}
          className="px-4 py-2 rounded-lg bg-[#25F4EE] text-black text-xs font-bold"
        >
          {downloaded ? 'Installer Ready ✓' : 'Download'}
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-8">
        <div className="space-y-3 max-w-2xl">
          <h1 className="font-display font-extrabold text-4xl md:text-6xl tracking-tight text-balance">
            TikTok effect house
          </h1>
          <p className="text-base md:text-lg text-zinc-400">
            Build fun and <strong className="text-white">creative</strong> effects for TikTok
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl w-full">
          {[
            { label: 'AI Portrait', bg: 'from-rose-500 to-pink-600' },
            { label: 'Sunburst Glow', bg: 'from-amber-400 to-orange-500' },
            { label: '3D Portal', bg: 'from-sky-400 to-blue-600' },
            { label: 'Motion Mesh', bg: 'from-emerald-400 to-teal-600' },
          ].map((orb) => (
            <div
              key={orb.label}
              className={`h-28 rounded-3xl bg-gradient-to-br ${orb.bg} p-4 flex flex-col justify-between items-center shadow-xl`}
            >
              <Sparkles className="w-7 h-7 text-white" />
              <span className="text-xs font-bold text-white">{orb.label}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setDownloaded(true)}
            className="h-11 px-6 rounded-full bg-gradient-to-r from-[#25F4EE] to-sky-400 text-black font-bold text-sm"
          >
            Download Effect House AI
          </button>
          <button
            type="button"
            onClick={onBack}
            className="h-11 px-6 rounded-full bg-zinc-900 border border-zinc-700 text-white font-semibold text-sm"
          >
            Download Effect House Classic
          </button>
        </div>
      </main>
    </div>
  );
}

/* ---------------- 4. HELP CENTER PAGE ---------------- */
export function HelpCenterPage({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsgs, setChatMsgs] = useState([
    { from: 'bot', text: 'Hi! How can we help you today with your TikTok account?' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [activeFaq, setActiveFaq] = useState<string | null>(null);

  const faqs = [
    { q: 'How to log in', a: 'Use your email, phone number, or linked username to sign in securely.' },
    { q: 'Forgot my password', a: 'Select Reset password on the sign-in screen to receive a verification code.' },
    { q: 'Reset password', a: 'Go to Settings → Manage account → Password to update your credentials.' },
    { q: 'Lost or stolen passwords', a: 'Secure your account immediately and enable two-step verification.' },
    { q: 'Save your login information', a: 'Allow browser session persistence when signing in on trusted devices.' },
    { q: 'Suspended account', a: 'Submit an appeal via Support tickets if you believe your account was flagged in error.' },
  ].filter((f) => !query.trim() || f.q.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#F8F8F9] dark:bg-[#0D0D10] text-zinc-900 dark:text-white flex flex-col">
      <header className="h-14 px-4 md:px-10 bg-white dark:bg-[#141418] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <TikTokLogo size={24} wordmarkText="Asad TikTok Help" />
        </div>
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
        >
          Support tickets
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto p-5 md:p-10 space-y-8">
        <div className="space-y-4">
          <h1 className="font-display font-extrabold text-3xl md:text-4xl">How can we help?</h1>
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help articles"
              className="w-full h-11 pl-11 pr-4 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-4">
          <h2 className="font-display font-bold text-base">Frequently asked questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {faqs.map((f) => (
              <div key={f.q} className="rounded-xl bg-zinc-50 dark:bg-zinc-900 p-3">
                <button
                  type="button"
                  onClick={() => setActiveFaq(activeFaq === f.q ? null : f.q)}
                  className="w-full text-left text-sm font-semibold flex items-center justify-between"
                >
                  <span>{f.q}</span>
                  <ChevronRight className={`w-4 h-4 transition-transform ${activeFaq === f.q ? 'rotate-90' : ''}`} />
                </button>
                {activeFaq === f.q && <p className="text-xs text-zinc-500 mt-2">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: 'Account', desc: 'Manage your profile, login information, and account settings.' },
            { title: 'Using TikTok', desc: 'Discover how to use the app and interact with others.' },
            { title: 'Posts', desc: 'Create, manage, and fix your videos.' },
            { title: 'TikTok LIVE', desc: 'Get tips and support for TikTok LIVE!' },
            { title: 'Monetization', desc: 'Get support with monetization, payments, and e-commerce.' },
            { title: 'Privacy & user safety', desc: 'Learn about privacy, user safety, and reporting content.' },
          ].map((c) => (
            <div
              key={c.title}
              className="bg-white dark:bg-[#18181D] rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-1.5"
            >
              <h3 className="font-display font-bold text-base">{c.title}</h3>
              <p className="text-xs text-zinc-500 leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Floating Chat With Us Button */}
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        className="fixed bottom-6 right-6 z-40 h-11 px-5 rounded-full bg-[#FE2C55] text-white font-semibold text-sm shadow-xl inline-flex items-center gap-2 hover:bg-[#e8254b]"
      >
        <MessageCircle className="w-4 h-4" />
        <span>Chat with us</span>
      </button>

      {chatOpen && (
        <div className="fixed bottom-20 right-6 z-50 w-80 max-w-[90vw] rounded-2xl bg-white dark:bg-[#1B1B1E] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col h-96">
          <div className="px-4 py-3 bg-[#FE2C55] text-white flex items-center justify-between font-bold text-sm">
            <span>TikTok Support</span>
            <button type="button" onClick={() => setChatOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs">
            {chatMsgs.map((m, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-xl max-w-[85%] ${
                  m.from === 'me'
                    ? 'ml-auto bg-[#FE2C55] text-white'
                    : 'bg-zinc-100 dark:bg-zinc-800'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              const txt = chatInput.trim();
              setChatMsgs((prev) => [
                ...prev,
                { from: 'me', text: txt },
                { from: 'bot', text: 'Thanks! A support specialist has logged your request.' },
              ]);
              setChatInput('');
            }}
            className="p-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type your question..."
              className="flex-1 h-9 px-3 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs focus:outline-none"
            />
            <button type="submit" className="w-9 h-9 rounded-full bg-[#FE2C55] text-white flex items-center justify-center">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------------- 5. GET COINS PAGE ---------------- */
export function GetCoinsPage({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white flex flex-col">
      <header className="h-14 px-4 md:px-8 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <TikTokLogo size={24} />
        <button type="button" onClick={onBack} className="text-xs font-semibold hover:underline">
          Back to Feed
        </button>
      </header>
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7 text-zinc-500" />
          </div>
          <h1 className="font-display font-bold text-xl">Recharging is currently unavailable</h1>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Recharging on desktop web is currently unavailable in your country or region. Stay tuned for future updates!
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-10 h-10 rounded-lg bg-[#FE2C55] text-white text-sm font-semibold hover:bg-[#e8254b]"
          >
            Back
          </button>
        </div>
      </main>
    </div>
  );
}

/* ---------------- 6. GET APP PAGE ---------------- */
export function GetAppPage({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<'Asad TikTok' | 'Asad TikTok Lite'>('Asad TikTok');
  const [copied, setCopied] = useState(false);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <header className="h-16 px-4 md:px-10 border-b border-zinc-900 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="p-2 rounded-lg hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <TikTokLogo size={26} />
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-6 md:p-12 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex p-1 rounded-full bg-zinc-900 border border-zinc-800">
            {(['Asad TikTok', 'Asad TikTok Lite'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                  tab === t ? 'bg-white text-black' : 'text-zinc-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <h1 className="font-display font-extrabold text-3xl md:text-5xl tracking-tight text-balance">
              Download {tab} on PC, iOS &amp; Android
            </h1>
            <p className="text-sm text-zinc-400">
              Install the app directly on your computer or phone for full-screen playback and offline access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton
              label={`Install ${tab} Now`}
              className="h-11 px-6 rounded-xl bg-[#FE2C55] hover:bg-[#e8254b] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
            />
          </div>

          {/* Crisp SVG QR Card */}
          <div className="w-56 p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3 text-center">
            <p className="text-[11px] text-zinc-400">Scan to download the app</p>
            <div className="bg-white p-3 rounded-xl inline-block">
              <svg width="140" height="140" viewBox="0 0 21 21" className="fill-black">
                <rect x="0" y="0" width="7" height="7" />
                <rect x="1" y="1" width="5" height="5" fill="white" />
                <rect x="2" y="2" width="3" height="3" />
                <rect x="14" y="0" width="7" height="7" />
                <rect x="15" y="1" width="5" height="5" fill="white" />
                <rect x="16" y="2" width="3" height="3" />
                <rect x="0" y="14" width="7" height="7" />
                <rect x="1" y="15" width="5" height="5" fill="white" />
                <rect x="2" y="16" width="3" height="3" />
                <rect x="9" y="1" width="2" height="2" />
                <rect x="9" y="5" width="3" height="2" />
                <rect x="9" y="9" width="3" height="3" />
                <rect x="13" y="9" width="2" height="4" />
                <rect x="17" y="10" width="3" height="2" />
                <rect x="9" y="15" width="3" height="4" />
                <rect x="15" y="15" width="4" height="4" />
              </svg>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="w-full h-9 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Link copied!' : 'Copy link'}</span>
            </button>
          </div>
        </div>

        {/* Phone Showcase */}
        <div className="flex justify-center">
          <div className="w-64 aspect-[9/17] rounded-[36px] border-4 border-zinc-800 overflow-hidden shadow-2xl relative">
            <SceneThumbnail theme="neon_city" className="w-full h-full" />
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <TikTokLogo size={52} showWordmark={false} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ---------------- 7. SELLER SHOP PORTAL ---------------- */
export function SellerShopPage({ onBack }: { onBack: () => void }) {
  const [registered, setRegistered] = useState(false);
  return (
    <div className="min-h-screen bg-[#F8F8F9] dark:bg-[#0D0D10] text-zinc-900 dark:text-white flex flex-col">
      <header className="h-14 px-4 md:px-8 bg-white dark:bg-[#141418] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <TikTokLogo size={24} wordmarkText="Asad TikTok Shop" />
        </div>
      </header>
      <main className="flex-1 max-w-4xl w-full mx-auto p-6 md:p-12 space-y-8">
        <div className="rounded-2xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-4">
          <Store className="w-12 h-12 text-[#FE2C55] mx-auto" />
          <h1 className="font-display font-extrabold text-3xl">Sell on TikTok Shop</h1>
          <p className="text-sm text-zinc-500 max-w-lg mx-auto">
            Turn your short videos and LIVE broadcasts into a storefront. Connect products, manage orders, and track affiliate commissions.
          </p>
          <button
            type="button"
            onClick={() => setRegistered(true)}
            className="h-11 px-8 rounded-lg bg-[#FE2C55] text-white font-semibold text-sm hover:bg-[#e8254b]"
          >
            {registered ? 'Seller Application Submitted ✓' : 'Register as a Seller'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: <ShoppingBag className="w-5 h-5 text-[#FE2C55]" />, title: 'In-Video Shopping', desc: 'Tag products directly in your short videos.' },
            { icon: <TrendingUp className="w-5 h-5 text-emerald-500" />, title: 'Creator Affiliates', desc: 'Partner with creators to promote your catalog.' },
            { icon: <Download className="w-5 h-5 text-sky-500" />, title: 'Unified Orders', desc: 'Manage shipping and payouts from one dashboard.' },
          ].map((f) => (
            <div key={f.title} className="rounded-xl bg-white dark:bg-[#18181D] border border-zinc-200 dark:border-zinc-800 p-5 space-y-2">
              {f.icon}
              <h3 className="font-display font-bold text-sm">{f.title}</h3>
              <p className="text-xs text-zinc-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
