'use client';

import React, { useState } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  MessageSquare,
  Megaphone,
  Calendar,
  ExternalLink,
  BookOpen,
  Users,
  Shield,
  Database,
  Home,
} from 'lucide-react';
import { calculateTaskProgress, canManageClass, getMemberAvatarUrl } from '@/lib/class-logic';
import type {
  AttendanceSession,
  BroadcastMessage,
  ClassMember,
  CourseSchedule,
  ForumPost,
  TelegramConfig,
  TelegramSimulatedLog,
  WeeklyTask,
} from '@/lib/types';

interface DashboardAnalyticsSectionProps {
  tasks: WeeklyTask[];
  members: ClassMember[];
  schedules: CourseSchedule[];
  forumPosts: ForumPost[];
  broadcasts: BroadcastMessage[];
  attendanceSessions: AttendanceSession[];
  telegramConfig: TelegramConfig;
  telegramLogs: TelegramSimulatedLog[];
  activeMember: ClassMember;
  onNavigateTab: (
    tab: 'tugas' | 'forum' | 'broadcast' | 'direktori' | 'kelompok'
  ) => void;
  onOpenForumForTask: (taskId: string) => void;
}

export function DashboardAnalyticsSection({
  tasks,
  members,
  schedules,
  forumPosts,
  broadcasts,
  attendanceSessions,
  telegramConfig,
  telegramLogs,
  activeMember,
  onNavigateTab,
  onOpenForumForTask,
}: DashboardAnalyticsSectionProps) {
  const [campaignTab, setCampaignTab] = useState<
    'ringkasan' | 'jadwal' | 'presensi' | 'bot_log'
  >('ringkasan');
  const isManager = canManageClass(activeMember.role);

  const totalMembers = members.length || 1;
  const totalTasks = tasks.length;

  // Weekly progress chart data computed from actual tasks
  const weeklyChartPoints = tasks.slice(0, 6).map((t) => ({
    week: `Mg-${t.weekNumber}`,
    completedPct: calculateTaskProgress(t, totalMembers).percentage,
    discussionCount: forumPosts.filter((p) => p.taskId === t.id).length,
  }));

  const actualClassAveragePct =
    totalTasks > 0
      ? Math.round(
        tasks.reduce(
          (acc, t) =>
            acc + calculateTaskProgress(t, totalMembers).percentage,
          0
        ) / totalTasks
      )
      : 0;

  // Donut stats for Student Task Completion vs Pending
  const completedTasksByMe = tasks.filter((t) =>
    t.completions.some((c) => c.memberId === activeMember.id)
  ).length;
  const pendingTasksByMe = Math.max(0, totalTasks - completedTasksByMe);
  const myCompletionPct =
    totalTasks > 0 ? Math.round((completedTasksByMe / totalTasks) * 100) : 0;

  // Attendance stats for active session
  const currentSession = attendanceSessions[0];
  const presentCount = currentSession
    ? currentSession.records.filter((r) => r.status === 'Hadir').length
    : totalMembers;
  const excuseCount = Math.max(0, totalMembers - presentCount);
  const attendancePct = Math.round((presentCount / totalMembers) * 100);

  // Per-course completion metrics for SEO/Conversion style cards
  const courseMetrics = schedules.slice(0, 3).map((sched, idx) => {
    const courseTasks = tasks.filter((t) => t.courseId === sched.id);
    const avgPct =
      courseTasks.length > 0
        ? Math.round(
          courseTasks.reduce(
            (acc, t) =>
              acc + calculateTaskProgress(t, totalMembers).percentage,
            0
          ) / courseTasks.length
        )
        : 80 - idx * 8;
    return {
      course: sched,
      taskCount: courseTasks.length,
      avgPct,
      trend: idx === 0 ? '+12.4%' : idx === 1 ? '+8.5%' : '+5.2%',
      accentClass:
        idx === 0
          ? 'text-[#4099ff]'
          : idx === 1
            ? 'text-[#ff5370]'
            : 'text-[#2ed8b6]',
      barClass:
        idx === 0
          ? 'bg-grd-primary'
          : idx === 1
            ? 'bg-grd-danger'
            : 'bg-grd-success',
    };
  });

  // Compute dynamic SVG polyline & area paths so dots sit 100% on the curve
  const chartCoords = weeklyChartPoints.map((pt, i) => ({
    week: pt.week,
    x: 55 + i * 86,
    yBlue: Math.round(155 - (pt.completedPct / 100) * 115),
    yTeal: Math.round(155 - ((pt.discussionCount * 4.5) / 100) * 115),
  }));

  const blueLinePoints = chartCoords.map((c) => `${c.x},${c.yBlue}`).join(' ');
  const blueAreaPath =
    chartCoords.length > 0
      ? `M ${chartCoords[0].x} ${chartCoords[0].yBlue} ${chartCoords
        .slice(1)
        .map((c) => `L ${c.x} ${c.yBlue}`)
        .join(' ')} L ${chartCoords[chartCoords.length - 1].x} 155 L ${chartCoords[0].x
      } 155 Z`
      : '';

  const tealLinePoints = chartCoords.map((c) => `${c.x},${c.yTeal}`).join(' ');
  const tealAreaPath =
    chartCoords.length > 0
      ? `M ${chartCoords[0].x} ${chartCoords[0].yTeal} ${chartCoords
        .slice(1)
        .map((c) => `L ${c.x} ${c.yTeal}`)
        .join(' ')} L ${chartCoords[chartCoords.length - 1].x} 155 L ${chartCoords[0].x
      } 155 Z`
      : '';

  return (
    <div className="space-y-5">
      {/* Row 1: Unique Visitor / Tren Ketuntasan Mingguan (col-xl-6) + 2 Customer Donut Cards (col-xl-6) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Tren Ketuntasan & Diskusi Mingguan (Area Chart Card) */}
        <div className="xl:col-span-6 pc-card p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#29344a]">
                Tren Ketuntasan Tugas & Diskusi
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Progres penyelesaian tugas mingguan mahasiswa TI-4A
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs shrink-0">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#4099ff] inline-block shrink-0" />
                Ketuntasan (%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#2ed8b6] inline-block shrink-0" />
                Diskusi Forum
              </span>
            </div>
          </div>

          {/* Clean SVG Area & Line Chart matching Gradient Able ApexCharts */}
          <div className="relative pt-1">
            <svg
              viewBox="0 0 520 185"
              className="w-full h-44 overflow-visible"
              role="img"
              aria-label="Grafik tren ketuntasan tugas mingguan"
            >
              <defs>
                <linearGradient id="grdBlueArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4099ff" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#4099ff" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="grdTealArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2ed8b6" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#2ed8b6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[35, 75, 115, 155].map((y, idx) => (
                <g key={y}>
                  <line
                    x1="36"
                    y1={y}
                    x2="500"
                    y2={y}
                    stroke="#eef1f6"
                    strokeDasharray="3 3"
                  />
                  <text
                    x="4"
                    y={y + 4}
                    className="text-[10px] fill-slate-400 font-mono"
                  >
                    {100 - idx * 25}%
                  </text>
                </g>
              ))}

              {/* Area & Line for Ketuntasan (%) */}
              <path d={blueAreaPath} fill="url(#grdBlueArea)" />
              <polyline
                points={blueLinePoints}
                fill="none"
                stroke="#4099ff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Area & Line for Forum Activity */}
              <path d={tealAreaPath} fill="url(#grdTealArea)" />
              <polyline
                points={tealLinePoints}
                fill="none"
                stroke="#2ed8b6"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data Points & Week X-Axis Labels */}
              {chartCoords.map((pt) => (
                <g key={pt.week}>
                  <circle
                    cx={pt.x}
                    cy={pt.yBlue}
                    r="4"
                    fill="#ffffff"
                    stroke="#4099ff"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.yTeal}
                    r="3.5"
                    fill="#ffffff"
                    stroke="#2ed8b6"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y="174"
                    textAnchor="middle"
                    className="text-[10px] fill-slate-500 font-mono"
                  >
                    {pt.week}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-center">
            <div>
              <div className="text-[11px] text-slate-400">Ketuntasan Saat Ini</div>
              <div className="text-sm font-bold font-mono tabular-nums text-[#29344a]">
                {actualClassAveragePct}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Share Referensi</div>
              <div className="text-sm font-bold font-mono tabular-nums text-[#4099ff]">
                {forumPosts.length} Topik
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Notifikasi Bot</div>
              <div className="text-sm font-bold font-mono tabular-nums text-[#1aa88a]">
                {telegramLogs.length} Log
              </div>
            </div>
          </div>
        </div>

        {/* Right: 2 Radial / Donut Cards matching Gradient Able Customers White + Blue cards */}
        <div className="xl:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Card 1: White Card - Progres Tugas Anda */}
          <div className="pc-card p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Progres Tugas Anda
              </span>
              <div className="text-right">
                <div className="text-2xl font-bold font-mono tabular-nums text-[#29344a]">
                  {completedTasksByMe}/{totalTasks}
                </div>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#2ed8b6] font-mono tabular-nums">
                  {myCompletionPct}%
                  <TrendingUp className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            {/* Radial Ring SVG */}
            <div className="my-3 flex items-center justify-center">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#eef2f7"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#2ed8b6"
                    strokeWidth="10"
                    strokeDasharray={`${(myCompletionPct / 100) * 238.7} 238.7`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold font-mono tabular-nums text-[#29344a]">
                    {myCompletionPct}%
                  </span>
                  <span className="text-[10px] text-slate-400">Tuntas</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-center">
              <div>
                <div className="text-base font-bold font-mono tabular-nums text-[#29344a]">
                  {completedTasksByMe}
                </div>
                <span className="text-xs text-[#1aa88a] font-medium">
                  Selesai
                </span>
              </div>
              <div>
                <div className="text-base font-bold font-mono tabular-nums text-[#29344a]">
                  {pendingTasksByMe}
                </div>
                <span className="text-xs text-[#4099ff] font-medium">
                  Belum
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Primary Blue Card - Kehadiran Kuliah (matches bg-primary text-white customerChart) */}
          <div className="bg-grd-primary rounded-lg p-5 text-white shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <span className="text-xs font-semibold text-white/90">
                Kehadiran Kuliah
              </span>
              <div className="text-right">
                <div className="text-2xl font-bold font-mono tabular-nums text-white">
                  {presentCount}/{totalMembers}
                </div>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-white/90 font-mono tabular-nums">
                  {attendancePct}%
                  <TrendingUp className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            {/* White Radial Ring SVG */}
            <div className="my-3 flex items-center justify-center">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="10"
                    strokeDasharray={`${(attendancePct / 100) * 238.7} 238.7`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold font-mono tabular-nums text-white">
                    {attendancePct}%
                  </span>
                  <span className="text-[10px] text-white/80">Hadir</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/20 text-center">
              <div>
                <div className="text-base font-bold font-mono tabular-nums text-white">
                  {presentCount}
                </div>
                <span className="text-xs text-white/85 font-medium">Hadir</span>
              </div>
              <div>
                <div className="text-base font-bold font-mono tabular-nums text-white">
                  {excuseCount}
                </div>
                <span className="text-xs text-white/85 font-medium">
                  Izin/Sakit
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Conversion / Course Progress Stack (col-lg-4) + Activity Feed Timeline (col-lg-8) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left (4 cols): 3 Stacked Course Progress / Action Cards matching Gradient Able Conversion section */}
        <div className="lg:col-span-4 space-y-3.5">
          {courseMetrics.map((item) => (
            <div
              key={item.course.id}
              className="pc-card overflow-hidden flex flex-col justify-between"
            >
              <div className="p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-[#29344a] truncate">
                    {item.course.courseName}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {item.course.dayOfWeek}
                  </span>
                </div>
                <div className="flex items-baseline justify-between mt-2">
                  <h4 className="text-xl font-bold font-mono tabular-nums text-[#29344a]">
                    {item.avgPct}%
                    <span
                      className={`text-xs font-semibold ms-2 ${item.accentClass}`}
                    >
                      {item.trend}
                    </span>
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {item.taskCount} Tugas Aktif
                  </span>
                </div>
              </div>
              <div className="w-full h-1.5 bg-slate-100">
                <div
                  className={`h-full ${item.barClass}`}
                  style={{ width: `${item.avgPct}%` }}
                />
              </div>
            </div>
          ))}

          {/* Quick Action CTA Card matching Subscribers / Followers card */}
          <div className="pc-card p-4 text-center flex items-center justify-between gap-3">
            <div className="text-left">
              <div className="text-xs font-bold text-[#29344a]">
                grup {telegramConfig.connectedGroupTitle}
              </div>
              <p className="text-[11px] text-slate-500">
                Bot aktif: {telegramConfig.botUsername}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('broadcast')}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-success rounded-full hover:opacity-95 transition-opacity cursor-pointer shrink-0 shadow-xs"
            >
              Kirim Info
            </button>
          </div>
        </div>

        {/* Right (8 cols): Activity Feed Card matching Gradient Able feed-blog timeline */}
        <div className="lg:col-span-8 pc-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#29344a]">
                Activity Feed Kelas & Forum Tugas
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Aktivitas terbaru penyelesaian tugas, diskusi forum, dan
                pengumuman ketua kelas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('forum')}
              className="text-xs font-semibold text-[#4099ff] hover:underline cursor-pointer"
            >
              Buka Semua Diskusi
            </button>
          </div>

          <ul className="space-y-4 relative before:content-[''] before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {forumPosts.slice(0, 3).map((post, idx) => {
              const tagLabel =
                post.category === 'share_tugas'
                  ? 'Share Tugas'
                  : post.category === 'referensi'
                    ? 'Referensi'
                    : 'Diskusi';
              const tagColor =
                idx === 0
                  ? 'text-[#ff5370] font-semibold'
                  : idx === 1
                    ? 'text-[#1aa88a] font-semibold'
                    : 'text-[#4099ff] font-semibold';

              return (
                <li key={post.id} className="relative pl-11">
                  <img
                    src={getMemberAvatarUrl(post.authorId || post.authorName)}
                    alt={post.authorName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover ring-4 ring-white absolute left-0 top-0.5 shadow-xs"
                  />
                  <div className="bg-[#f6f7fb] rounded-lg p-3.5 space-y-1.5 border border-slate-200/60">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={tagColor}>{tagLabel}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-bold text-[#29344a]">
                          {post.authorName}
                        </span>
                        <span className="text-slate-500">
                          memposting pada {post.courseName}:
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {post.createdAt}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-[#29344a]">
                      {post.title}
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {post.content}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenForumForTask(post.taskId)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4099ff] hover:underline cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        Lihat {post.replies.length} Balasan
                      </button>

                      {post.referenceUrl && (
                        <a
                          href={post.referenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1aa88a] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Repositori Tugas
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Row 3: Campaign Monitor / Monitoring Akademik Kelas (Full-width Tabbed Table Card matching product-sale.component.html) */}
      <div className="pc-card overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#29344a]">
              Monitoring Akademik & Rekapitulasi Kelas
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tabel pemantauan progres mata kuliah, jadwal perkuliahan,
              kehadiran, dan riwayat transmisi Bot Telegram
            </p>
          </div>

          {/* Nav-Pills matching Gradient Able Campaign Monitor */}
          <div
            className="flex flex-wrap items-center gap-1.5 bg-[#f6f7fb] p-1 rounded-md border border-slate-200"
            role="tablist"
            aria-label="Tab Monitoring Akademik"
          >
            <button
              type="button"
              role="tab"
              aria-selected={campaignTab === 'ringkasan'}
              onClick={() => setCampaignTab('ringkasan')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${campaignTab === 'ringkasan'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Home className="w-3.5 h-3.5" />
              Progres Mata Kuliah
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={campaignTab === 'jadwal'}
              onClick={() => setCampaignTab('jadwal')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${campaignTab === 'jadwal'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Jadwal Kuliah
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={campaignTab === 'presensi'}
              onClick={() => setCampaignTab('presensi')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${campaignTab === 'presensi'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Rekap Presensi
            </button>
            {isManager && (
              <button
                type="button"
                role="tab"
                aria-selected={campaignTab === 'bot_log'}
                onClick={() => setCampaignTab('bot_log')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${campaignTab === 'bot_log'
                    ? 'bg-[#4099ff] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Database className="w-3.5 h-3.5" />
                Log Bot Telegram
              </button>
            )}
          </div>
        </div>

        {/* Tab Content Table matching product-sale.component.html with inline progress bars */}
        <div className="overflow-x-auto">
          {campaignTab === 'ringkasan' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#f6f7fb] text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Mata Kuliah</th>
                  <th className="py-3 px-4">Dosen Pengampu</th>
                  <th className="py-3 px-4">Ketuntasan Kelas</th>
                  <th className="py-3 px-4">Partisipasi Diskusi</th>
                  <th className="py-3 px-4 text-right">Status Tugas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {schedules.map((sched, index) => {
                  const courseTasks = tasks.filter(
                    (t) => t.courseId === sched.id
                  );
                  const pct =
                    courseTasks.length > 0
                      ? Math.round(
                        courseTasks.reduce(
                          (acc, t) =>
                            acc +
                            calculateTaskProgress(t, totalMembers).percentage,
                          0
                        ) / courseTasks.length
                      )
                      : 75;
                  const forumCount = forumPosts.filter(
                    (p) => p.courseName === sched.courseName
                  ).length;
                  const forumPct = Math.min(100, 45 + forumCount * 22);
                  const barColors = [
                    'bg-grd-primary',
                    'bg-grd-success',
                    'bg-grd-warning',
                    'bg-grd-danger',
                  ];
                  const barClass = barColors[index % barColors.length];

                  return (
                    <tr
                      key={sched.id}
                      className="hover:bg-[#f6f7fb]/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#29344a]">
                        {sched.courseCode}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#4099ff]">
                        {sched.courseName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {tasks.find((t) => t.courseId === sched.id)
                          ?.lecturerName || 'Dosen Pengampu TI'}
                      </td>
                      <td className="py-3 px-4 w-48">
                        <div className="font-mono tabular-nums font-semibold text-[#29344a]">
                          {pct}% Selesai
                        </div>
                        <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden mt-1">
                          <div
                            className={`h-full ${barClass}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 w-48">
                        <div className="font-mono tabular-nums text-slate-600">
                          {forumCount} Topik Diskusi
                        </div>
                        <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full bg-grd-success"
                            style={{ width: `${forumPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#1aa88a]">
                        {courseTasks.length} Tugas Mingguan
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {campaignTab === 'jadwal' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#f6f7fb] text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Hari</th>
                  <th className="py-3 px-4">Jam Perkuliahan</th>
                  <th className="py-3 px-4">Mata Kuliah</th>
                  <th className="py-3 px-4">Ruangan Lab/Kelas</th>
                  <th className="py-3 px-4 text-right">Beban SKS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {schedules.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-[#f6f7fb]/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-[#29344a]">
                      {s.dayOfWeek}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      {s.startTime} – {s.endTime} WIB
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#4099ff]">
                      {s.courseName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{s.room}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#29344a]">
                      {s.sks} SKS
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {campaignTab === 'presensi' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#f6f7fb] text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">NIM</th>
                  <th className="py-3 px-4">Nama Mahasiswa</th>
                  <th className="py-3 px-4">Jabatan</th>
                  <th className="py-3 px-4">Progres Tugas Individu</th>
                  <th className="py-3 px-4 text-right">Status Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {members.slice(0, 6).map((m) => {
                  const doneCount = tasks.filter((t) =>
                    t.completions.some((c) => c.memberId === m.id)
                  ).length;
                  const pct =
                    totalTasks > 0
                      ? Math.round((doneCount / totalTasks) * 100)
                      : 0;
                  const attStatus =
                    currentSession?.records.find((r) => r.memberId === m.id)
                      ?.status || 'Hadir';

                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-[#f6f7fb]/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#29344a]">
                        {m.nim}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <img
                            src={getMemberAvatarUrl(m.id)}
                            alt={m.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full object-cover"
                          />
                          <span className="font-semibold text-[#29344a]">
                            {m.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-500">{m.jabatan}</td>
                      <td className="py-3 px-4 w-52">
                        <div className="font-mono tabular-nums text-slate-700">
                          {doneCount}/{totalTasks} Tugas ({pct}%)
                        </div>
                        <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full bg-grd-primary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#1aa88a]">
                        {attStatus}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {isManager && campaignTab === 'bot_log' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#f6f7fb] text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Pengirim / Trigger</th>
                  <th className="py-3 px-4">Ringkasan Pesan Bot Telegram</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {telegramLogs.slice(0, 5).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#f6f7fb]/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#4099ff]">
                      {log.senderTitle}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-md truncate">
                      {log.text.split('\n')[0]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#1aa88a] font-semibold">
                      Terkirim
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
