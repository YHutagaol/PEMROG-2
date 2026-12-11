'use client';

import React, {useEffect, useState} from 'react';
import {
  CheckSquare,
  MessageSquare,
  Megaphone,
  Users,
  Shuffle,
  LogOut,
  Send,
  Calendar,
  Award,
  TrendingUp,
  Menu,
  Bell,
  MessageCircle,
  LayoutDashboard,
  User,
} from 'lucide-react';
import {INITIAL_CLASS_STATE} from '@/lib/seed-data';
import {
  calculateTaskProgress,
  getMemberAvatarUrl,
  GRADIENT_ABLE_HEADER_PRESETS,
} from '@/lib/class-logic';
import {WeeklyTasksView} from './WeeklyTasksView';
import {TaskForumView} from './TaskForumView';
import {BroadcastTelegramView} from './BroadcastTelegramView';
import {DirectoryScheduleView} from './DirectoryScheduleView';
import {GroupGeneratorAndBlueprintView} from './GroupGeneratorAndBlueprintView';
import {DashboardAnalyticsSection} from './DashboardAnalyticsSection';
import {LoginView} from './LoginView';
import {DirectChatDrawer} from './DirectChatDrawer';
import {ProfileSettingsPopover} from './ProfileSettingsPopover';
import {usePageTransition} from './TransitionProvider';
import {AnimatePresence, motion} from 'motion/react';
import type {ClassMember, ClassStateData} from '@/lib/types';

type ActiveTabId =
  | 'dashboard'
  | 'tugas'
  | 'forum'
  | 'broadcast'
  | 'direktori'
  | 'kelompok'
  | 'profil';

export function KelasSyncApp() {
  const {triggerTransition} = usePageTransition();
  const [classState, setClassState] =
    useState<ClassStateData>(INITIAL_CLASS_STATE);
  const [currentUser, setCurrentUser] = useState<ClassMember | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTabId>('dashboard');
  const [selectedTaskIdForForum, setSelectedTaskIdForForum] =
    useState<string>(INITIAL_CLASS_STATE.tasks[0]?.id || '');
  const [headerPresetId, setHeaderPresetId] = useState<string>('header-1');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isChatDrawerOpen, setIsChatDrawerOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3000);
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/class-data')
      .then((res) => res.json())
      .then((json) => {
        if (!mounted) return;
        setNeedsSetup(Boolean(json?.needsSetup));
        if (json?.currentUser && json?.data) {
          setCurrentUser(json.currentUser);
          setClassState(json.data);
        }
      })
      .catch(() => {
        // Ignore network error on initial load
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    const logoutReq = fetch('/api/class-data', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({action: 'LOGOUT'}),
    });
    triggerTransition({
      subtitle: 'Keluar dari Akun...',
      onMidpoint: () => {
        setCurrentUser(null);
        setClassState(INITIAL_CLASS_STATE);
      },
    });
    await logoutReq;
  };

  const activeMember = currentUser
    ? classState.members.find((m) => m.id === currentUser.id) || currentUser
    : null;

  const activeHeaderPreset =
    GRADIENT_ABLE_HEADER_PRESETS.find((p) => p.id === headerPresetId) ||
    GRADIENT_ABLE_HEADER_PRESETS[0];

  const mutateApi = async (
    payload: Record<string, unknown>,
    successNotice?: string
  ) => {
    const res = await fetch('/api/class-data', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (res.status === 401) {
      setCurrentUser(null);
      showToast(json?.error || 'Sesi berakhir. Silakan login kembali.');
      return;
    }
    if (!res.ok) {
      showToast(json?.error || 'Terjadi kesalahan saat memproses permintaan.');
      return;
    }
    if (json?.data) {
      setClassState(json.data);
    }
    if (successNotice) {
      showToast(successNotice);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f6f7fb] flex items-center justify-center text-xs font-medium text-[#555555]">
        Memuat JalurKelas ({classState.className || '07TPLP017'})...
      </div>
    );
  }

  if (!activeMember) {
    return (
      <LoginView
        classNameLabel={classState.className || '07TPLP017'}
        needsSetup={needsSetup}
        onAuthSuccess={({currentUser: user, data}) => {
          setCurrentUser(user);
          setClassState(data);
          setNeedsSetup(false);
        }}
      />
    );
  }

  // Summary metrics for Gradient Able Order Cards
  const totalTasks = classState.tasks.length;
  const completedByMeCount = classState.tasks.filter((t) =>
    t.completions.some((c) => c.memberId === activeMember.id)
  ).length;
  const totalCompletionsAcrossClass = classState.tasks.reduce(
    (acc, t) => acc + t.completions.length,
    0
  );
  const overallClassCompletions = classState.tasks.reduce(
    (acc, t) =>
      acc + calculateTaskProgress(t, classState.members.length).percentage,
    0
  );
  const averageClassProgress =
    totalTasks > 0 ? Math.round(overallClassCompletions / totalTasks) : 0;

  const activeAttendanceSession = classState.attendanceSessions[0];
  const presentMembersCount = activeAttendanceSession
    ? activeAttendanceSession.records.filter((r) => r.status === 'Hadir').length
    : classState.members.length;

  const notifications = [
    ...classState.broadcasts.slice(0, 5).map((b) => ({
      id: `notif-${b.id}`,
      title: `Broadcast: ${b.title}`,
      subtitle: `${b.senderName} · ${b.createdAt}`,
      tab: 'broadcast' as ActiveTabId,
    })),
    ...classState.tasks.slice(0, 5).map((t) => ({
      id: `notif-${t.id}`,
      title: `Tugas: ${t.title}`,
      subtitle: `${t.courseName} · Tenggat ${t.dueDate}`,
      tab: 'tugas' as ActiveTabId,
    })),
  ];

  const unreadNotifCount = notifications.filter(
    (n) => !readNotifIds.includes(n.id)
  ).length;

  const unreadDmCount = (classState.directMessages || []).filter(
    (dm) => dm.receiverId === activeMember.id && !dm.read
  ).length;

  const renderNavbarCardContent = (inPopover = false) => (
    <div className="space-y-4">
      <div className="pc-card overflow-hidden">
        <div
          style={{background: activeHeaderPreset.gradientCss}}
          className="p-4 text-white flex items-center gap-3"
        >
          <img
            src={getMemberAvatarUrl(activeMember.id)}
            alt={activeMember.name}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full object-cover border-2 border-white/90 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[11px] text-white/85 font-medium truncate">
              {activeMember.jabatan}
            </div>
            <div className="text-sm font-bold text-white truncate">
              {activeMember.name}
            </div>
            <div className="text-[11px] font-mono text-white/90 tabular-nums">
              {activeMember.nim}
            </div>
          </div>
        </div>

        <div className="p-2.5 space-y-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('tugas');
              if (inPopover) setIsProfileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'tugas'
                ? 'bg-[#ecf5ff] text-[#4099ff] font-semibold'
                : 'text-[#39465f] hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <CheckSquare className="w-4 h-4" />
              <span>Tugas Mingguan</span>
            </span>
            <span className="font-mono tabular-nums text-[11px]">
              {classState.tasks.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('forum');
              if (inPopover) setIsProfileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'forum'
                ? 'bg-[#ecf5ff] text-[#4099ff] font-semibold'
                : 'text-[#39465f] hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4" />
              <span>Forum Diskusi</span>
            </span>
            <span className="font-mono tabular-nums text-[11px]">
              {classState.forumPosts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('broadcast');
              if (inPopover) setIsProfileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'broadcast'
                ? 'bg-[#ecf5ff] text-[#4099ff] font-semibold'
                : 'text-[#39465f] hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Megaphone className="w-4 h-4" />
              <span>Broadcast</span>
            </span>
            <span className="font-mono tabular-nums text-[11px]">
              {classState.broadcasts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('direktori');
              if (inPopover) setIsProfileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'direktori'
                ? 'bg-[#ecf5ff] text-[#4099ff] font-semibold'
                : 'text-[#39465f] hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Users className="w-4 h-4" />
              <span>Anggota & Jadwal</span>
            </span>
            <span className="font-mono tabular-nums text-[11px]">
              {classState.members.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('kelompok');
              if (inPopover) setIsProfileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'kelompok'
                ? 'bg-[#ecf5ff] text-[#4099ff] font-semibold'
                : 'text-[#39465f] hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Shuffle className="w-4 h-4" />
              <span>Pembagian Kelompok</span>
            </span>
            <span className="font-mono tabular-nums text-[11px]">
              {classState.savedGroups.length}
            </span>
          </button>
        </div>
      </div>

      <div className="pc-card p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">Hak Akses:</span>
          <span
            className={`px-2 py-0.5 rounded font-semibold ${
              activeMember.role === 'pengurus'
                ? 'bg-blue-50 text-[#4099ff]'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {activeMember.role === 'pengurus' ? 'Pengurus' : 'Anggota'}
          </span>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            {GRADIENT_ABLE_HEADER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setHeaderPresetId(preset.id)}
                aria-label={`Pilih tema ${preset.label}`}
                title={preset.label}
                style={{background: preset.gradientCss}}
                className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                  headerPresetId === preset.id
                    ? 'ring-2 ring-offset-1 ring-[#4099ff] scale-110'
                    : 'opacity-75 hover:opacity-100'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] text-slate-400">Tema</span>
        </div>

        {inPopover && (
          <button
            type="button"
            onClick={() => {
              setIsProfileMenuOpen(false);
              void handleLogout();
            }}
            className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        )}
      </div>

      <div
        className="rounded-lg overflow-hidden text-white p-4 relative shadow-sm bg-grd-primary"
        style={{
          backgroundImage: `url('/assets/nav-card-bg_9c057c0f.svg'), linear-gradient(45deg, #4099ff, #73b4ff)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="text-xs font-bold text-white">
          Notifikasi Telegram {classState.className}
        </div>
        <p className="text-[11px] text-white/85 mt-0.5">
          {classState.telegramConfig.connectedGroupTitle}
        </p>
        <button
          type="button"
          onClick={() => {
            setActiveTab('broadcast');
            if (inPopover) setIsProfileMenuOpen(false);
          }}
          className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1d2630] bg-white hover:bg-slate-100 rounded-md transition-colors cursor-pointer shadow-xs"
        >
          <Send className="w-3 h-3 text-[#4099ff]" />
          Buka Broadcast
        </button>
      </div>
    </div>
  );

  const activeTabLabelMap: Record<ActiveTabId, string> = {
    dashboard: 'Dashboard',
    tugas: 'Daftar Tugas',
    forum: 'Forum Diskusi',
    broadcast: 'Broadcast & Bot',
    direktori: 'Anggota & Jadwal',
    kelompok: 'Pembagian Kelompok',
    profil: 'Profil',
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7FE] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] md:hidden"
        />
      )}

      {/* Left Sidebar: Blue Brand Top + Rounded White Navigation Card */}
      <aside
        aria-label="Sidebar Navigasi"
        className={`fixed md:sticky top-0 left-0 z-40 h-screen bg-white border-r border-slate-200/80 transition-all duration-200 flex flex-col shrink-0 shadow-xs ${
          isMobileSidebarOpen
            ? 'translate-x-0 w-64'
            : '-translate-x-full md:translate-x-0'
        } ${isSidebarCollapsed ? 'md:w-[76px]' : 'md:w-64'}`}
      >
        {/* Top Blue Brand Header */}
        <div
          style={{
            background:
              'linear-gradient(155deg, #1662F3 0%, #1D67F9 60%, #2563EB 100%)',
          }}
          className={`text-white text-center shrink-0 transition-all ${
            isSidebarCollapsed ? 'px-2 py-5' : 'px-5 pt-5 pb-7'
          }`}
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
              setIsMobileSidebarOpen(false);
            }}
            className="flex flex-col items-center gap-1.5"
          >
            <img
              src="/LOGO_JK_WHITE.png"
              alt="Logo JalurKelas"
              className={`object-contain drop-shadow-sm transition-all ${
                isSidebarCollapsed ? 'w-10 h-10' : 'w-24 h-20'
              }`}
            />
            {!isSidebarCollapsed && (
              <div className="text-xs text-white/90 font-semibold tracking-wide">
                Kelas {classState.className}
              </div>
            )}
          </a>
        </div>

        {/* White Rounded Navigation Area */}
        <div className="flex-1 bg-white rounded-t-2xl -mt-4 px-3 pt-4 pb-4 flex flex-col justify-between overflow-y-auto">
          <nav className="space-y-1">
            {(
              [
                {
                  id: 'dashboard',
                  label: 'Dashboard',
                  icon: LayoutDashboard,
                  count: null,
                },
                {
                  id: 'tugas',
                  label: 'Daftar Tugas',
                  icon: CheckSquare,
                  count: classState.tasks.length,
                },
                {
                  id: 'forum',
                  label: 'Forum Diskusi',
                  icon: MessageSquare,
                  count: classState.forumPosts.length,
                },
                {
                  id: 'broadcast',
                  label: 'Broadcast & Bot',
                  icon: Megaphone,
                  count: classState.broadcasts.length,
                },
                {
                  id: 'direktori',
                  label: 'Anggota & Jadwal',
                  icon: Users,
                  count: classState.members.length,
                },
                {
                  id: 'kelompok',
                  label: 'Pembagian Kelompok',
                  icon: Shuffle,
                  count: classState.savedGroups.length,
                },
                {
                  id: 'profil',
                  label: 'Profil',
                  icon: User,
                  count: null,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1662F3] text-white font-semibold shadow-sm shadow-blue-500/25'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    {!isSidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>
                  {!isSidebarCollapsed && item.count !== null && (
                    <span
                      className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Sidebar Logout */}
          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Keluar"
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!isSidebarCollapsed && <span>Logout</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Right Column: Clean White Top Header + Main Workspace + Footer */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-7 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setIsSidebarCollapsed((prev) => !prev);
                setIsMobileSidebarOpen((prev) => !prev);
              }}
              aria-label="Buka atau tutup sidebar navigasi"
              title="Buka / Tutup Navbar"
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1
              className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate"
              style={{fontFamily: 'var(--font-display), sans-serif'}}
            >
              {activeTabLabelMap[activeTab]}
            </h1>
          </div>

          {/* Top-Right: Notification Bell, Chat Bubble, User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 relative">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsNotifOpen((prev) => !prev);
                  setIsProfileMenuOpen(false);
                }}
                aria-label="Notifikasi kelas"
                className="relative p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <motion.div
                  animate={
                    isNotifOpen
                      ? {rotate: [0, -14, 12, -8, 4, 0]}
                      : {rotate: 0}
                  }
                  transition={{duration: 0.4}}
                >
                  <Bell className="w-5 h-5" />
                </motion.div>
                {unreadNotifCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#1662F3] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotifOpen && (
                  <>
                    <div
                      onClick={() => setIsNotifOpen(false)}
                      className="fixed inset-0 z-40"
                    />
                    <motion.div
                      initial={{opacity: 0, scale: 0.78, y: -8}}
                      animate={{opacity: 1, scale: 1, y: 0}}
                      exit={{opacity: 0, scale: 0.85, y: -6}}
                      transition={{duration: 0.2, ease: [0.22, 1, 0.36, 1]}}
                      className="origin-top-right absolute right-0 mt-2 w-80 bg-white text-[#222222] rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden"
                    >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-[#f6f7fb]">
                      <span className="text-xs font-bold text-[#29344a]">
                        Notifikasi Kelas
                      </span>
                      {unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setReadNotifIds(notifications.map((n) => n.id))
                          }
                          className="text-[11px] font-semibold text-[#1662F3] hover:underline cursor-pointer"
                        >
                          Tandai semua dibaca
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">
                          Belum ada notifikasi baru.
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          const isUnread = !readNotifIds.includes(notif.id);
                          return (
                            <button
                              key={notif.id}
                              type="button"
                              onClick={() => {
                                setReadNotifIds((prev) =>
                                  prev.includes(notif.id)
                                    ? prev
                                    : [...prev, notif.id]
                                );
                                setActiveTab(notif.tab);
                                setIsNotifOpen(false);
                              }}
                              className={`w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-2.5 ${
                                isUnread ? 'bg-blue-50/40' : ''
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                  isUnread ? 'bg-[#1662F3]' : 'bg-slate-200'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#29344a] truncate">
                                  {notif.title}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {notif.subtitle}
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                </>
              )}
              </AnimatePresence>
            </div>

            {/* Chat Bubble Icon (Japri) */}
            <button
              type="button"
              onClick={() => {
                setIsChatDrawerOpen(true);
                setIsProfileMenuOpen(false);
                setIsNotifOpen(false);
              }}
              aria-label="Buka chat japri anggota"
              title="Chat Japri"
              className="relative p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-5 h-5" />
              {unreadDmCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#ff5370] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {unreadDmCount}
                </span>
              )}
            </button>

            {/* Profile Avatar + Name -> Navigates to Profil page in left sidebar */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('profil');
                setIsNotifOpen(false);
                setIsMobileSidebarOpen(false);
              }}
              aria-label="Buka halaman profil"
              className={`flex items-center gap-2.5 rounded-full pl-1 pr-2.5 py-1 transition-colors cursor-pointer ${
                activeTab === 'profil'
                  ? 'bg-blue-50 ring-1 ring-[#1662F3]/30'
                  : 'hover:bg-slate-100'
              }`}
            >
              <img
                src={getMemberAvatarUrl(
                  activeMember.id,
                  activeMember.avatarUrl
                )}
                alt={activeMember.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-xs"
              />
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900 max-w-[140px] truncate">
                  Halo, {activeMember.name}
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  {activeMember.jabatan} · {classState.className}
                </div>
              </div>
            </button>
          </div>
        </header>

        {/* Toast Feedback Banner */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 bg-[#1d2630] text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 text-xs font-medium max-w-md"
          >
            {toastMessage}
          </div>
        )}

        {/* Main Workspace Content Area */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-7 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.22, ease: [0.22, 1, 0.36, 1]}}
              className="space-y-5"
            >
              {/* Welcome Banner + 4 Pastel-Icon Stat Cards + Analytics ONLY on Dashboard */}
              {activeTab === 'dashboard' && (
            <>
              {/* Welcome Banner matching reference */}
              <div
                className="rounded-2xl border border-blue-100/90 px-6 py-5 flex items-center justify-between gap-4 overflow-hidden shadow-xs"
                style={{
                  background:
                    'linear-gradient(120deg, #F0F7FF 0%, #E0F2FE 55%, #DBEAFE 100%)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-slate-600">
                    Selamat Datang, 👋
                  </p>
                  <h2
                    className="text-xl sm:text-2xl font-bold text-[#1662F3] tracking-tight mt-0.5 truncate"
                    style={{fontFamily: 'var(--font-display), sans-serif'}}
                  >
                    {activeMember.name}!
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 max-w-xl">
                    Pantau tugas pertemuan, forum diskusi, jadwal kuliah, dan
                    pengumuman kelas {classState.className} dalam satu wadah.
                  </p>
                </div>

                {/* Minimalist Book Stack Illustration */}
                <div className="hidden sm:flex items-center shrink-0 pr-2">
                  <svg
                    width="132"
                    height="78"
                    viewBox="0 0 132 78"
                    fill="none"
                    aria-hidden="true"
                  >
                    <ellipse
                      cx="68"
                      cy="70"
                      rx="56"
                      ry="6"
                      fill="#BFDBFE"
                      fillOpacity="0.6"
                    />
                    <rect
                      x="28"
                      y="50"
                      width="84"
                      height="16"
                      rx="4"
                      fill="#2563EB"
                    />
                    <rect
                      x="34"
                      y="53"
                      width="72"
                      height="10"
                      rx="2"
                      fill="#EFF6FF"
                    />
                    <rect
                      x="22"
                      y="33"
                      width="80"
                      height="16"
                      rx="4"
                      fill="#F59E0B"
                    />
                    <rect
                      x="28"
                      y="36"
                      width="68"
                      height="10"
                      rx="2"
                      fill="#FEF3C7"
                    />
                    <rect
                      x="34"
                      y="16"
                      width="78"
                      height="16"
                      rx="4"
                      fill="#38BDF8"
                    />
                    <rect
                      x="40"
                      y="19"
                      width="66"
                      height="10"
                      rx="2"
                      fill="#F0F9FF"
                    />
                    <path
                      d="M14 58C14 58 8 46 16 38C22 44 18 58 18 58H14Z"
                      fill="#22C55E"
                    />
                    <rect
                      x="10"
                      y="56"
                      width="12"
                      height="12"
                      rx="3"
                      fill="#E2E8F0"
                    />
                  </svg>
                </div>
              </div>

              {/* 4 Clean White Stat Cards with Pastel Icons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div
                  onClick={() => setActiveTab('tugas')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ')
                      setActiveTab('tugas');
                  }}
                  className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] hover:shadow-md transition-all cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1662F3] flex items-center justify-center shrink-0">
                    <CheckSquare className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500">
                      Tugas Mingguan
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 leading-tight mt-0.5">
                      {totalTasks}
                    </div>
                    <div className="text-[11px] font-semibold text-[#1662F3] mt-0.5">
                      {completedByMeCount}/{totalTasks} Selesai Anda
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('forum')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ')
                      setActiveTab('forum');
                  }}
                  className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] hover:shadow-md transition-all cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500">
                      Ketuntasan Kelas
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 leading-tight mt-0.5">
                      {averageClassProgress}%
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-600 mt-0.5">
                      {totalCompletionsAcrossClass} Total Checklist
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('direktori')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ')
                      setActiveTab('direktori');
                  }}
                  className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] hover:shadow-md transition-all cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500">
                      Anggota Kelas
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 leading-tight mt-0.5">
                      {classState.members.length}
                    </div>
                    <div className="text-[11px] font-semibold text-violet-600 mt-0.5">
                      {presentMembersCount}/{classState.members.length} Hadir
                      Sesi Ini
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('broadcast')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ')
                      setActiveTab('broadcast');
                  }}
                  className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] hover:shadow-md transition-all cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500">
                      Broadcast & Bot
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 leading-tight mt-0.5">
                      {classState.broadcasts.length}
                    </div>
                    <div className="text-[11px] font-semibold text-amber-600 mt-0.5">
                      {classState.telegramLogs.length} Log Terkirim
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Clean Status Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Info Terbaru
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('broadcast')}
                        aria-label="Lihat semua broadcast"
                        className="p-1.5 text-[#1662F3] bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs font-bold text-slate-800 mt-1.5 truncate">
                      {classState.broadcasts[0]?.title || 'Belum ada info'}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1662F3] rounded-full"
                        style={{width: '82%'}}
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Kuliah Terdekat
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('direktori')}
                        aria-label="Buka jadwal kuliah"
                        className="p-1.5 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer transition-colors"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs font-bold text-slate-800 mt-1.5 truncate">
                      {classState.schedules[0]?.courseName
                        ? `${classState.schedules[0].courseName} (${classState.schedules[0].dayOfWeek}, ${classState.schedules[0].startTime})`
                        : 'Belum ada jadwal kuliah'}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{width: '75%'}}
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Status Bot
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('broadcast')}
                        aria-label="Buka log bot Telegram"
                        className="p-1.5 text-sky-600 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs font-bold text-slate-800 font-mono mt-1.5 truncate">
                      {classState.telegramConfig.botUsername}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-500 rounded-full"
                        style={{width: '88%'}}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <DashboardAnalyticsSection
                tasks={classState.tasks}
                members={classState.members}
                schedules={classState.schedules}
                forumPosts={classState.forumPosts}
                broadcasts={classState.broadcasts}
                attendanceSessions={classState.attendanceSessions}
                telegramConfig={classState.telegramConfig}
                telegramLogs={classState.telegramLogs}
                activeMember={activeMember}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenForumForTask={(taskId) => {
                  setSelectedTaskIdForForum(taskId);
                  setActiveTab('forum');
                }}
              />
            </>
          )}

          {/* Dedicated Daftar Tugas Mingguan View */}
          {activeTab === 'tugas' && (
            <WeeklyTasksView
              tasks={classState.tasks}
              members={classState.members}
              schedules={classState.schedules}
              activeMember={activeMember}
              myReminders={
                classState.telegramConfig.memberTaskReminders?.[
                  activeMember.id
                ] || {}
              }
              onSaveTaskReminder={async (params) => {
                await mutateApi(
                  {
                    action: 'SAVE_TASK_REMINDER',
                    ...params,
                  },
                  params.enabled
                    ? `Pengingat harian diatur (${params.time} WIB, ${params.timesPerDay}x/hari).`
                    : 'Pengingat harian dinonaktifkan.'
                );
              }}
              onSaveTaskSubmission={async (params) => {
                await mutateApi(
                  {
                    action: 'SAVE_TASK_SUBMISSION',
                    ...params,
                  },
                  'Lampiran / link tugas berhasil disimpan!'
                );
              }}
              onToggleCompletion={async ({
                taskId,
                note,
                referenceUrl,
                shareToForum,
              }) => {
                await mutateApi(
                  {
                    action: 'TOGGLE_TASK_COMPLETION',
                    taskId,
                    memberId: activeMember.id,
                    note,
                    referenceUrl,
                    shareToForum,
                  },
                  `Status tugas diperbarui.`
                );
              }}
              onCreateTask={async (params) => {
                await mutateApi(
                  {
                    action: 'CREATE_TASK',
                    ...params,
                  },
                  'Tugas mingguan ditambahkan!'
                );
              }}
              onDeleteTask={async (taskId) => {
                await mutateApi(
                  {
                    action: 'DELETE_TASK',
                    taskId,
                  },
                  'Tugas dihapus.'
                );
              }}
              onSendTelegramReminder={async (taskId) => {
                await mutateApi(
                  {
                    action: 'SEND_TASK_REMINDER_TELEGRAM',
                    taskId,
                  },
                  'Pengingat dikirim ke Bot Telegram!'
                );
              }}
              onOpenForumForTask={(taskId) => {
                setSelectedTaskIdForForum(taskId);
                setActiveTab('forum');
              }}
            />
          )}

          {/* Dedicated Profil Page */}
          {activeTab === 'profil' && (
            <div className="w-full">
              <ProfileSettingsPopover
                member={activeMember}
                headerGradientCss={activeHeaderPreset.gradientCss}
                headerPresetId={headerPresetId}
                onSelectHeaderPreset={setHeaderPresetId}
                onSaveProfile={async (params) => {
                  const res = await fetch('/api/class-data', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                      action: 'UPDATE_OWN_PROFILE',
                      ...params,
                    }),
                  });
                  const json = await res.json();
                  if (!res.ok) {
                    showToast(
                      json?.error || 'Gagal memperbarui pengaturan profil.'
                    );
                    return;
                  }
                  if (json?.data) setClassState(json.data);
                  if (json?.currentUser) setCurrentUser(json.currentUser);
                  showToast('Pengaturan profil berhasil disimpan.');
                }}
                onDataSynced={(nextData) => {
                  setClassState(nextData);
                  const updatedMe = nextData.members.find(
                    (m) => m.id === activeMember.id
                  );
                  if (updatedMe) setCurrentUser(updatedMe);
                  showToast('Telegram berhasil diverifikasi dan terhubung!');
                }}
                onLogout={async () => {
                  await handleLogout();
                }}
              />
            </div>
          )}

          {activeTab === 'forum' && (
            <TaskForumView
              posts={classState.forumPosts}
              tasks={classState.tasks}
              activeMember={activeMember}
              selectedTaskIdFilter={selectedTaskIdForForum}
              onChangeTaskFilter={setSelectedTaskIdForForum}
              onCreatePost={async (params) => {
                await mutateApi(
                  {
                    action: 'CREATE_FORUM_POST',
                    ...params,
                  },
                  'Topik diskusi dipublikasikan!'
                );
              }}
              onAddReply={async (postId, content) => {
                await mutateApi(
                  {
                    action: 'ADD_FORUM_REPLY',
                    postId,
                    content,
                  },
                  'Balasan ditambahkan.'
                );
              }}
              onToggleUpvote={async (postId) => {
                await mutateApi({
                  action: 'TOGGLE_FORUM_UPVOTE',
                  postId,
                });
              }}
              onDeletePost={async (postId) => {
                await mutateApi(
                  {
                    action: 'DELETE_FORUM_POST',
                    postId,
                  },
                  'Postingan forum dihapus.'
                );
              }}
            />
          )}

          {activeTab === 'broadcast' && (
            <BroadcastTelegramView
              broadcasts={classState.broadcasts}
              telegramLogs={classState.telegramLogs}
              telegramConfig={classState.telegramConfig}
              activeMember={activeMember}
              onCreateBroadcast={async (params) => {
                await mutateApi(
                  {
                    action: 'CREATE_BROADCAST',
                    ...params,
                  },
                  'Broadcast berhasil dikirim!'
                );
              }}
              onDeleteBroadcast={async (broadcastId) => {
                await mutateApi(
                  {
                    action: 'DELETE_BROADCAST',
                    broadcastId,
                  },
                  'Riwayat broadcast dihapus dari dashboard.'
                );
              }}
              onDeleteTelegramLog={async (params) => {
                await mutateApi(
                  {
                    action: 'DELETE_TELEGRAM_LOG',
                    ...params,
                  },
                  params.clearAll
                    ? 'Semua riwayat log Telegram dibersihkan.'
                    : 'Log notifikasi dihapus dari dashboard.'
                );
              }}
              onUpdateTelegramConfig={async (params) => {
                await mutateApi(
                  {
                    action: 'UPDATE_TELEGRAM_CONFIG',
                    ...params,
                  },
                  'Pengaturan notifikasi disimpan.'
                );
              }}
              onSyncTelegramChats={async () => {
                const res = await fetch('/api/class-data', {
                  method: 'POST',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify({action: 'SYNC_TELEGRAM_CHATS'}),
                });
                const json = await res.json();
                if (!res.ok) {
                  showToast(
                    json?.error || 'Gagal menyinkronkan Chat ID Telegram.'
                  );
                  return;
                }
                if (json?.data) {
                  setClassState(json.data);
                }
                const meta = json?.meta;
                showToast(
                  `Sinkronisasi selesai: ${meta?.linkedCount ?? 0} anggota baru terhubung (${meta?.connectedTotal ?? 0}/${meta?.totalMembers ?? 0} total).`
                );
              }}
            />
          )}

          {activeTab === 'direktori' && (
            <DirectoryScheduleView
              members={classState.members}
              lecturers={classState.lecturers}
              schedules={classState.schedules}
              tasks={classState.tasks}
              attendanceSessions={classState.attendanceSessions}
              activeMember={activeMember}
              onAddMember={async (params) => {
                await mutateApi(
                  {
                    action: 'ADD_MEMBER',
                    ...params,
                  },
                  `Anggota ${params.name} ditambahkan.`
                );
              }}
              onUpdateMemberRole={async (params) => {
                await mutateApi(
                  {
                    action: 'UPDATE_MEMBER_ROLE',
                    ...params,
                  },
                  'Role anggota diperbarui.'
                );
              }}
              onDeleteMember={async (memberId) => {
                await mutateApi(
                  {
                    action: 'DELETE_MEMBER',
                    memberId,
                  },
                  'Anggota dihapus.'
                );
              }}
              onUpdateMember={async (params) => {
                await mutateApi(
                  {
                    action: 'UPDATE_MEMBER_BY_PENGURUS',
                    ...params,
                  },
                  `Data ${params.name} diperbarui.`
                );
              }}
              onAddLecturer={async (params) => {
                await mutateApi(
                  {
                    action: 'ADD_LECTURER',
                    ...params,
                  },
                  `Dosen ${params.name} ditambahkan.`
                );
              }}
              onUpdateLecturer={async (params) => {
                await mutateApi(
                  {
                    action: 'UPDATE_LECTURER',
                    ...params,
                  },
                  `Data dosen ${params.name} diperbarui.`
                );
              }}
              onDeleteLecturer={async (lecturerId) => {
                await mutateApi(
                  {
                    action: 'DELETE_LECTURER',
                    lecturerId,
                  },
                  'Data dosen dihapus.'
                );
              }}
              onAddSchedule={async (params) => {
                await mutateApi(
                  {
                    action: 'ADD_SCHEDULE',
                    ...params,
                  },
                  `Jadwal ${params.courseName} ditambahkan.`
                );
              }}
              onUpdateSchedule={async (params) => {
                await mutateApi(
                  {
                    action: 'UPDATE_SCHEDULE',
                    ...params,
                  },
                  `Jadwal ${params.courseName} diperbarui.`
                );
              }}
              onDeleteSchedule={async (scheduleId) => {
                await mutateApi(
                  {
                    action: 'DELETE_SCHEDULE',
                    scheduleId,
                  },
                  'Jadwal kuliah dihapus.'
                );
              }}
              onSubmitAttendance={async (params) => {
                await mutateApi(
                  {
                    action: 'SUBMIT_ATTENDANCE',
                    ...params,
                    memberId: activeMember.id,
                  },
                  `Presensi (${params.status}) tercatat.`
                );
              }}
            />
          )}

          {activeTab === 'kelompok' && (
            <GroupGeneratorAndBlueprintView
              members={classState.members}
              schedules={classState.schedules}
              savedGroups={classState.savedGroups}
              activeMember={activeMember}
              onSaveAndShareGroups={async (params) => {
                await mutateApi(
                  {
                    action: 'SAVE_GENERATED_GROUPS',
                    ...params,
                  },
                  'Kelompok disimpan & notifikasi dikirim!'
                );
              }}
            />
          )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Minimal Footer */}
        <footer className="bg-white/80 border-t border-slate-200/70 py-3.5 px-6 mt-auto">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              © 2026 JalurKelas · Kelas {classState.className} — Satu Jalur
              Informasi & Diskusi Kelas
            </span>
            <span>
              Login sebagai: {activeMember.name} ({activeMember.nim})
            </span>
          </div>
        </footer>
      </div>

      <DirectChatDrawer
        isOpen={isChatDrawerOpen}
        onClose={() => setIsChatDrawerOpen(false)}
        members={classState.members}
        activeMember={activeMember}
        directMessages={classState.directMessages || []}
        onSendMessage={async (receiverId, content) => {
          await mutateApi({
            action: 'SEND_DIRECT_MESSAGE',
            receiverId,
            content,
          });
        }}
        onMarkRead={async (peerId) => {
          await mutateApi({
            action: 'MARK_DM_READ',
            peerId,
          });
        }}
      />
    </div>
  );
}
