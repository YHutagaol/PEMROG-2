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
import type {ClassMember, ClassStateData} from '@/lib/types';

type ActiveTabId =
  | 'tugas'
  | 'forum'
  | 'broadcast'
  | 'direktori'
  | 'kelompok';

export function KelasSyncApp() {
  const [classState, setClassState] =
    useState<ClassStateData>(INITIAL_CLASS_STATE);
  const [currentUser, setCurrentUser] = useState<ClassMember | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTabId>('tugas');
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
    await fetch('/api/class-data', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({action: 'LOGOUT'}),
    });
    setCurrentUser(null);
    setClassState(INITIAL_CLASS_STATE);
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
          backgroundImage: `url('/assets/aistudio/nav-card-bg_9c057c0f.svg'), linear-gradient(45deg, #4099ff, #73b4ff)`,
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

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7fb] text-[#222222]">
      {/* Gradient Able Top Header Bar */}
      <header
        style={{background: activeHeaderPreset.gradientCss}}
        className="sticky top-0 z-40 text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-4 shadow-sm transition-colors duration-200"
      >
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('tugas');
            }}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            JalurKelas · {classState.className}
          </a>
          <button
            type="button"
            onClick={() => {
              setIsSidebarCollapsed((prev) => !prev);
              setIsMobileSidebarOpen((prev) => !prev);
            }}
            aria-label="Buka atau tutup sidebar navigasi"
            title="Buka / Tutup Navbar"
            className="p-1.5 rounded-md text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        {/* Top-Right Icons: Bell Notification, Chat Bubble (Japri), Profile Avatar */}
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
              className="relative p-2 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2ed8b6] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <>
                <div
                  onClick={() => setIsNotifOpen(false)}
                  className="fixed inset-0 z-40"
                />
                <div className="absolute right-0 mt-2 w-80 bg-white text-[#222222] rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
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
                        className="text-[11px] font-semibold text-[#4099ff] hover:underline cursor-pointer"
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
                                isUnread ? 'bg-[#4099ff]' : 'bg-slate-200'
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
                </div>
              </>
            )}
          </div>

          {/* Chat Bubble Icon (Japri Sesama Anggota / Pengurus) */}
          <button
            type="button"
            onClick={() => {
              setIsChatDrawerOpen(true);
              setIsProfileMenuOpen(false);
              setIsNotifOpen(false);
            }}
            aria-label="Buka chat japri anggota"
            title="Chat Japri"
            className="relative p-2 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <MessageCircle className="w-5 h-5" />
            {unreadDmCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff5370] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                {unreadDmCount}
              </span>
            )}
          </button>

          {/* Profile Avatar Top-Right -> Opens Image 1 Navbar Card */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsProfileMenuOpen((prev) => !prev);
                setIsNotifOpen(false);
              }}
              aria-label="Buka menu profil dan navigasi"
              className="flex items-center gap-2 rounded-full p-0.5 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <img
                src={getMemberAvatarUrl(activeMember.id, activeMember.avatarUrl)}
                alt={activeMember.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border-2 border-white/90 shadow-xs"
              />
            </button>

            {isProfileMenuOpen && (
              <>
                <div
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="fixed inset-0 z-40"
                />
                <div className="absolute right-0 mt-2 w-80 max-h-[85vh] overflow-y-auto z-50 rounded-xl bg-[#f6f7fb] p-2.5 shadow-2xl border border-slate-200">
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
                    onLogout={async () => {
                      setIsProfileMenuOpen(false);
                      await handleLogout();
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Toast Feedback Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#1d2630] text-white px-4 py-3 rounded-lg shadow-lg border border-slate-700 text-xs font-medium max-w-md"
        >
          {toastMessage}
        </div>
      )}

      {/* Main Layout: Gradient Able Left Sidebar + Main Content */}
      <div className="flex-1 flex relative">
        {/* Mobile Sidebar Backdrop */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-slate-900/30 md:hidden"
          />
        )}

        {/* Left Navigation Sidebar (Image 2 style) */}
        <aside
          aria-label="Sidebar Navigasi"
          className={`fixed md:sticky top-[56px] left-0 z-30 h-[calc(100vh-56px)] bg-white border-r border-slate-200/90 transition-all duration-200 flex flex-col justify-between shrink-0 ${
            isMobileSidebarOpen
              ? 'translate-x-0 w-60'
              : '-translate-x-full md:translate-x-0'
          } ${isSidebarCollapsed ? 'md:w-16' : 'md:w-60'}`}
        >
          <div className="py-4 overflow-y-auto">
            {!isSidebarCollapsed && (
              <div className="px-5 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Navigasi
              </div>
            )}

            <nav className="space-y-0.5">
              {(
                [
                  {
                    id: 'tugas',
                    label: 'Tugas Mingguan',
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
                    label: 'Broadcast',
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
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer border-l-4 ${
                      isActive
                        ? 'border-[#4099ff] bg-slate-100/90 text-[#29344a] font-semibold'
                        : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#29344a]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#4099ff]' : 'text-slate-500'
                        }`}
                      />
                      {!isSidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {!isSidebarCollapsed && item.count !== null && (
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Workspace Content Area */}
        <main className="flex-1 min-w-0 max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
          {/* 4 Gradient Able Order Cards + 3 Wave Widgets ONLY on the main Dashboard ('tugas') tab so inner pages stay super clean */}
          {activeTab === 'tugas' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div
                  onClick={() => setActiveTab('tugas')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ')
                      setActiveTab('tugas');
                  }}
                  className="bg-grd-primary rounded-lg p-4 text-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="text-xs font-medium text-white/90">
                    Tugas Mingguan
                  </div>
                  <div className="flex items-center justify-between my-2">
                    <CheckSquare className="w-6 h-6 text-white/90" />
                    <span className="text-2xl font-bold font-mono tabular-nums">
                      {totalTasks}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/90 pt-1.5 border-t border-white/20">
                    <span>Selesai Anda</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {completedByMeCount}/{totalTasks}
                    </span>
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
                  className="bg-grd-success rounded-lg p-4 text-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="text-xs font-medium text-white/90">
                    Ketuntasan Kelas
                  </div>
                  <div className="flex items-center justify-between my-2">
                    <TrendingUp className="w-6 h-6 text-white/90" />
                    <span className="text-2xl font-bold font-mono tabular-nums">
                      {averageClassProgress}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/90 pt-1.5 border-t border-white/20">
                    <span>Total Checklist</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {totalCompletionsAcrossClass} Selesai
                    </span>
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
                  className="bg-grd-warning rounded-lg p-4 text-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="text-xs font-medium text-white/90">
                    Anggota Kelas
                  </div>
                  <div className="flex items-center justify-between my-2">
                    <Users className="w-6 h-6 text-white/90" />
                    <span className="text-2xl font-bold font-mono tabular-nums">
                      {classState.members.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/90 pt-1.5 border-t border-white/20">
                    <span>Hadir Sesi Ini</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {presentMembersCount}/{classState.members.length}
                    </span>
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
                  className="bg-grd-danger rounded-lg p-4 text-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="text-xs font-medium text-white/90">
                    Broadcast & Bot
                  </div>
                  <div className="flex items-center justify-between my-2">
                    <Award className="w-6 h-6 text-white/90" />
                    <span className="text-2xl font-bold font-mono tabular-nums">
                      {classState.broadcasts.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/90 pt-1.5 border-t border-white/20">
                    <span>Log Bot</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {classState.telegramLogs.length} Terkirim
                    </span>
                  </div>
                </div>
              </div>

              {/* 3 Compact Wave Statistics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="pc-card relative overflow-hidden p-4 flex flex-col justify-between">
                  <img
                    src="/assets/aistudio/img-status-4_7df0b69a.svg"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute right-0 bottom-0 h-20 w-auto pointer-events-none opacity-80"
                  />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400">
                        Info Terbaru
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('broadcast')}
                        aria-label="Lihat semua broadcast"
                        className="p-1 text-[#4099ff] hover:bg-[#ecf5ff] rounded-md cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs font-bold text-[#29344a] mt-1 truncate">
                      {classState.broadcasts[0]?.title || 'Belum ada info'}
                    </div>
                  </div>
                  <div className="relative z-10 mt-3">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-grd-primary"
                        style={{width: '82%'}}
                      />
                    </div>
                  </div>
                </div>

                <div className="pc-card relative overflow-hidden p-4 flex flex-col justify-between">
                  <img
                    src="/assets/aistudio/img-status-5_f4d679fe.svg"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute right-0 bottom-0 h-20 w-auto pointer-events-none opacity-80"
                  />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400">
                        Kuliah Terdekat
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('direktori')}
                        aria-label="Buka jadwal kuliah"
                        className="p-1 text-[#2ed8b6] hover:bg-[#eafbf8] rounded-md cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs font-bold text-[#29344a] mt-1 truncate">
                      {classState.schedules[0]?.courseName} (
                      {classState.schedules[0]?.dayOfWeek},{' '}
                      {classState.schedules[0]?.startTime})
                    </div>
                  </div>
                  <div className="relative z-10 mt-3">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-grd-success"
                        style={{width: '75%'}}
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-grd-primary rounded-lg relative overflow-hidden p-4 text-white shadow-sm flex flex-col justify-between">
                  <img
                    src="/assets/aistudio/img-status-6_5ecce3bf.svg"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute right-0 bottom-0 h-20 w-auto pointer-events-none opacity-85"
                  />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-white/85">
                        Status Bot
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('broadcast')}
                        aria-label="Buka log bot Telegram"
                        className="p-1 text-white hover:bg-white/20 rounded-md cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs font-bold text-white font-mono mt-1 truncate">
                      {classState.telegramConfig.botUsername}
                    </div>
                  </div>
                  <div className="relative z-10 mt-3">
                    <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden">
                      <div className="h-full bg-white" style={{width: '88%'}} />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Active Module View */}
          {activeTab === 'tugas' && (
            <>
              <WeeklyTasksView
                tasks={classState.tasks}
                members={classState.members}
                schedules={classState.schedules}
                activeMember={activeMember}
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
              onAddSchedule={async (params) => {
                await mutateApi(
                  {
                    action: 'ADD_SCHEDULE',
                    ...params,
                  },
                  `Jadwal ${params.courseName} ditambahkan.`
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
        </main>
      </div>

      {/* Minimal Footer */}
      <footer className="bg-white border-t border-slate-200 py-3.5 px-6 mt-10">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>JalurKelas · Kelas {classState.className} — Satu Jalur Informasi & Diskusi Kelas</span>
          <span>
            Login sebagai: {activeMember.name} ({activeMember.nim})
          </span>
        </div>
      </footer>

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
