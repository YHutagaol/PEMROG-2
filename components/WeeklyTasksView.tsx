'use client';

import React, {useState} from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Send,
  MessageSquare,
  ExternalLink,
  Trash2,
  Users,
  Clock,
  BookOpen,
  BellRing,
  Upload,
  FileText,
  X,
} from 'lucide-react';
import {
  calculateTaskProgress,
  canManageClass,
  getMemberAvatarUrl,
} from '@/lib/class-logic';
import {ConfirmDeleteModal} from './ConfirmDeleteModal';
import {TimeStepperInput} from './TimeStepperInput';
import type {
  ClassMember,
  CourseSchedule,
  TaskPriority,
  TaskReminderSetting,
  WeeklyTask,
} from '@/lib/types';

interface WeeklyTasksViewProps {
  tasks: WeeklyTask[];
  members: ClassMember[];
  schedules: CourseSchedule[];
  activeMember: ClassMember;
  myReminders?: Record<string, TaskReminderSetting>;
  onSaveTaskReminder?: (params: {
    taskId: string;
    enabled: boolean;
    time: string;
    timesPerDay: number;
  }) => Promise<void>;
  onSaveTaskSubmission?: (params: {
    taskId: string;
    note?: string;
    referenceUrl?: string;
    attachmentName?: string | null;
    attachmentMimeType?: string;
    attachmentDataUrl?: string;
    shareToForum?: boolean;
  }) => Promise<void>;
  onToggleCompletion: (params: {
    taskId: string;
    note?: string;
    referenceUrl?: string;
    shareToForum?: boolean;
  }) => Promise<void>;
  onCreateTask: (params: {
    weekNumber: number;
    courseId: string;
    courseNameCustom?: string;
    title: string;
    description: string;
    dueDate: string;
    priority: TaskPriority;
    attachmentUrl?: string;
    sendTelegramNow: boolean;
  }) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onSendTelegramReminder: (taskId: string) => Promise<void>;
  onOpenForumForTask: (taskId: string) => void;
}

function formatDueDateWib(localDateTime: string): string {
  if (!localDateTime) return '';
  const parsed = new Date(localDateTime);
  if (Number.isNaN(parsed.getTime())) return localDateTime;
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(parsed)
    .replace('.', ':');
  return `${datePart}, ${timePart} WIB`;
}

export function WeeklyTasksView({
  tasks,
  members,
  schedules,
  activeMember,
  myReminders = {},
  onSaveTaskReminder,
  onSaveTaskSubmission,
  onToggleCompletion,
  onCreateTask,
  onDeleteTask,
  onSendTelegramReminder,
  onOpenForumForTask,
}: WeeklyTasksViewProps) {
  const [statusFilter, setStatusFilter] = useState<'semua' | 'belum' | 'selesai'>(
    'semua'
  );
  const [courseFilter, setCourseFilter] = useState<string>('semua');
  const [selectedTaskForModal, setSelectedTaskForModal] =
    useState<WeeklyTask | null>(null);
  const [completionNote, setCompletionNote] = useState('');
  const [completionUrl, setCompletionUrl] = useState('');
  const [shareToForum, setShareToForum] = useState(false);
  const [subFileName, setSubFileName] = useState<string | null>(null);
  const [subFileMime, setSubFileMime] = useState('');
  const [subFileDataUrl, setSubFileDataUrl] = useState('');
  const [subFileError, setSubFileError] = useState('');

  const [reminderTaskId, setReminderTaskId] = useState<string | null>(null);
  const [remEnabled, setRemEnabled] = useState(true);
  const [remTime, setRemTime] = useState('08:00');
  const [remFreq, setRemFreq] = useState(1);
  const [savingReminder, setSavingReminder] = useState(false);

  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [newWeek, setNewWeek] = useState(1);
  const [newCourseCustom, setNewCourseCustom] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [newDueTime, setNewDueTime] = useState('23:59');
  const [newPriority, setNewPriority] = useState<TaskPriority>('penting');
  const [newAttachment, setNewAttachment] = useState('');
  const [sendTelegramNow, setSendTelegramNow] = useState(true);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<WeeklyTask | null>(
    null
  );
  const [deletingTask, setDeletingTask] = useState(false);

  // Collapsed by default so the screen isn't crowded with text
  const [expandedPeersTaskId, setExpandedPeersTaskId] = useState<string | null>(
    null
  );

  const isManager = canManageClass(activeMember.role);

  const filteredTasks = tasks.filter((task) => {
    const isCompletedByMe = task.completions.some(
      (c) => c.memberId === activeMember.id
    );
    if (statusFilter === 'belum' && isCompletedByMe) return false;
    if (statusFilter === 'selesai' && !isCompletedByMe) return false;
    if (courseFilter !== 'semua' && task.courseId !== courseFilter) return false;
    return true;
  });

  const handleOpenSubmissionModal = (task: WeeklyTask) => {
    const myEntry = task.completions.find(
      (c) => c.memberId === activeMember.id
    );
    setSelectedTaskForModal(task);
    setCompletionNote(myEntry?.note || '');
    setCompletionUrl(myEntry?.referenceUrl || '');
    setSubFileName(myEntry?.attachmentName || null);
    setSubFileMime(myEntry?.attachmentMimeType || '');
    setSubFileDataUrl(myEntry?.attachmentDataUrl || '');
    setSubFileError('');
    setShareToForum(false);
  };

  const handleConfirmSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskForModal || !onSaveTaskSubmission) return;
    setSubmitting(true);
    try {
      await onSaveTaskSubmission({
        taskId: selectedTaskForModal.id,
        note: completionNote,
        referenceUrl: completionUrl,
        attachmentName: subFileName,
        attachmentMimeType: subFileMime || undefined,
        attachmentDataUrl: subFileDataUrl || undefined,
        shareToForum,
      });
      setSelectedTaskForModal(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim() || !newDueDate.trim()) {
      setFormError('Judul tugas, deskripsi, dan tenggat waktu wajib diisi.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      const clampedMeeting = Math.min(21, Math.max(1, Number(newWeek) || 1));
      await onCreateTask({
        weekNumber: clampedMeeting,
        courseId: 'umum',
        courseNameCustom: newCourseCustom.trim() || undefined,
        title: newTitle.trim(),
        description: newDesc.trim(),
        dueDate: formatDueDateWib(`${newDueDate.trim()}T${newDueTime}`),
        priority: newPriority,
        attachmentUrl: newAttachment.trim() || undefined,
        sendTelegramNow,
      });
      setNewTitle('');
      setNewDesc('');
      setNewDueDate(new Date().toISOString().slice(0, 10));
      setNewDueTime('23:59');
      setNewCourseCustom('');
      setNewAttachment('');
      setIsAddTaskModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Toolbar Card */}
      <div className="pc-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[#29344a]">
          Daftar Tugas Mingguan
        </h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center gap-1 p-1 bg-[#f6f7fb] rounded-md border border-slate-200"
            role="group"
            aria-label="Filter status penyelesaian tugas"
          >
            <button
              type="button"
              onClick={() => setStatusFilter('semua')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'semua'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({tasks.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('belum')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'belum'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Belum
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('selesai')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'selesai'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Selesai
            </button>
          </div>

          <select
            aria-label="Filter mata kuliah"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
          >
            <option value="semua">Semua Mata Kuliah</option>
            {schedules.map((s) => (
              <option key={s.id} value={s.id}>
                {s.courseName}
              </option>
            ))}
          </select>

          {isManager && (
            <button
              type="button"
              onClick={() => setIsAddTaskModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary hover:opacity-95 rounded-md transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Tugas Baru
            </button>
          )}
        </div>
      </div>

      {/* Clean Task Cards Grid */}
      {filteredTasks.length === 0 ? (
        <div className="pc-card p-8 text-center">
          <BookOpen className="w-7 h-7 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#29344a]">
            Tidak ada tugas pada filter ini
          </h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTasks.map((task) => {
            const myCompletion = task.completions.find(
              (c) => c.memberId === activeMember.id
            );
            const isCompletedByMe = Boolean(myCompletion);
            const progress = calculateTaskProgress(task, members.length);
            const isPeersExpanded = expandedPeersTaskId === task.id;
            const myReminder = myReminders[task.id];
            const isReminderOpen = reminderTaskId === task.id;

            const priorityColor =
              task.priority === 'mendesak'
                ? 'text-[#ff5370] font-semibold'
                : task.priority === 'penting'
                  ? 'text-[#d98a18] font-semibold'
                  : 'text-slate-500';

            return (
              <article
                key={task.id}
                className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-colors duration-200 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.04)] ${
                  isCompletedByMe
                    ? 'bg-emerald-50/80 border-emerald-200'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                <div className="space-y-2">
                  {/* Compact Metadata Line */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-[#4099ff] truncate">
                        {task.courseName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums shrink-0">
                        Pertemuan {task.weekNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`${priorityColor} capitalize shrink-0`}>
                        {task.priority}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                          isCompletedByMe
                            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                        }`}
                      >
                        {isCompletedByMe ? 'Selesai' : 'Belum Selesai'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                      <Clock className="w-3 h-3 text-[#4099ff]" />
                      <span>{task.dueDate.split(' ')[0]}</span>
                    </div>
                  </div>

                  {/* Title & Short Description */}
                  <h3 className="text-sm font-bold text-[#29344a] leading-snug">
                    {task.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {task.description}
                  </p>
                </div>

                {/* Progress + Avatar Stack + Compact Action Buttons */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    {/* Avatar Stack of Completed Peers */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPeersTaskId(isPeersExpanded ? null : task.id)
                      }
                      className="flex items-center gap-2 text-xs text-slate-600 hover:text-[#4099ff] cursor-pointer"
                    >
                      <div className="flex -space-x-2 overflow-hidden">
                        {task.completions.slice(0, 4).map((entry) => {
                          const peer = members.find(
                            (m) => m.id === entry.memberId
                          );
                          if (!peer) return null;
                          return (
                            <img
                              key={peer.id}
                              src={getMemberAvatarUrl(peer.id)}
                              alt={peer.name}
                              referrerPolicy="no-referrer"
                              className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                            />
                          );
                        })}
                      </div>
                      <span className="font-mono tabular-nums text-[11px] font-medium">
                        {progress.completedCount}/{members.length} Selesai (
                        {progress.percentage}%)
                      </span>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {onSaveTaskReminder && !isCompletedByMe && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isReminderOpen) {
                              setReminderTaskId(null);
                              return;
                            }
                            setReminderTaskId(task.id);
                            setRemEnabled(myReminder ? myReminder.enabled : true);
                            setRemTime(myReminder?.time || '08:00');
                            setRemFreq(myReminder?.timesPerDay || 1);
                          }}
                          title="Atur pengingat harian pribadi di Telegram"
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                            myReminder?.enabled
                              ? 'bg-sky-50 text-[#0284c7] border border-sky-200'
                              : 'text-[#39465f] bg-[#f6f7fb] hover:bg-slate-200'
                          }`}
                        >
                          <BellRing className="w-3.5 h-3.5 text-[#0284c7]" />
                          <span>
                            {myReminder?.enabled
                              ? `Harian ${myReminder.time} (${myReminder.timesPerDay}x)`
                              : 'Pengingat Harian'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenForumForTask(task.id)}
                        title="Diskusi Forum"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#39465f] bg-[#f6f7fb] hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#4099ff]" />
                        <span>Diskusi</span>
                      </button>

                      {isManager && (
                        <>
                          <button
                            type="button"
                            onClick={() => void onSendTelegramReminder(task.id)}
                            title="Ingatkan via Bot Telegram"
                            className="p-1.5 text-[#4099ff] bg-[#ecf5ff] hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                            aria-label={`Ingatkan tugas ${task.title} via Bot`}
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTaskTarget(task)}
                            aria-label={`Hapus tugas ${task.title}`}
                            className="p-1.5 text-slate-400 hover:text-[#ff5370] hover:bg-[#ffeef1] rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          void onToggleCompletion({taskId: task.id})
                        }
                        aria-label={
                          isCompletedByMe
                            ? `Ubah status ${task.title} menjadi belum selesai`
                            : `Tandai ${task.title} selesai`
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-xs ${
                          isCompletedByMe
                            ? 'bg-grd-success text-white hover:opacity-95'
                            : 'bg-grd-primary text-white hover:opacity-95'
                        }`}
                      >
                        {isCompletedByMe ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Selesai</span>
                          </>
                        ) : (
                          <>
                            <Circle className="w-3.5 h-3.5" />
                            <span>Tandai</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Thin Progress Bar */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-grd-primary transition-all duration-200"
                      style={{width: `${progress.percentage}%`}}
                    />
                  </div>

                  {/* Daftar Nama Mahasiswa yang Sudah Selesai (selalu terlihat ringkas) */}
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                      <span className="font-semibold text-[#29344a] flex items-center gap-1">
                        <Users className="w-3 h-3 text-[#4099ff]" />
                        Mahasiswa yang sudah selesai:
                      </span>
                      {task.completions.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPeersTaskId(
                              isPeersExpanded ? null : task.id
                            )
                          }
                          className="text-[#4099ff] hover:underline font-medium cursor-pointer"
                        >
                          {isPeersExpanded ? 'Tutup detail' : 'Lihat detail'}
                        </button>
                      )}
                    </div>
                    {task.completions.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">
                        Belum ada mahasiswa yang menandai selesai.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {task.completions.map((entry) => {
                          const peer = members.find(
                            (m) => m.id === entry.memberId
                          );
                          if (!peer) return null;
                          return (
                            <span
                              key={entry.memberId}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-800"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              {peer.name}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Upload / Lampirkan Tugas — Hanya tersedia setelah tugas ditandai Selesai */}
                  {isCompletedByMe && onSaveTaskSubmission && (
                    <div className="rounded-xl bg-white/90 border border-emerald-200/90 p-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-semibold text-emerald-800">
                          Pengumpulan Tugas Anda
                        </div>
                        {myCompletion?.referenceUrl ||
                        myCompletion?.attachmentDataUrl ? (
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            {myCompletion.referenceUrl && (
                              <a
                                href={myCompletion.referenceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#1662F3] hover:underline font-medium"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Link Tugas
                              </a>
                            )}
                            {myCompletion.attachmentDataUrl && (
                              <a
                                href={myCompletion.attachmentDataUrl}
                                download={myCompletion.attachmentName || 'tugas'}
                                className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-medium"
                              >
                                <FileText className="w-3 h-3" />
                                {myCompletion.attachmentName || 'File Lampiran'}
                              </a>
                            )}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">
                            Belum ada file (PDF/JPG/PNG) atau link yang dilampirkan.
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenSubmissionModal(task)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {myCompletion?.referenceUrl ||
                        myCompletion?.attachmentDataUrl
                          ? 'Ubah Lampiran'
                          : 'Masukkan Tugas'}
                      </button>
                    </div>
                  )}

                  {/* Personal Daily Reminder Settings Panel */}
                  {isReminderOpen && onSaveTaskReminder && (
                    <div className="rounded-xl bg-sky-50/70 border border-sky-200/80 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BellRing className="w-4 h-4 text-[#0284c7]" />
                          <span className="text-xs font-bold text-slate-800">
                            Pengingat Harian Pribadi (Bot Telegram)
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-sky-700 border border-sky-200">
                          Auto H-2 Aktif
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Atur pengingat pribadi khusus untuk akun Anda. Selain
                        jadwal harian ini, bot otomatis mengirim pengingat{' '}
                        <strong>H-2 deadline</strong> jika tugas belum selesai.
                      </p>

                      <div className="flex flex-wrap items-end gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pb-1.5">
                          <input
                            type="checkbox"
                            checked={remEnabled}
                            onChange={(e) => setRemEnabled(e.target.checked)}
                            className="rounded border-slate-300 accent-[#0284c7]"
                          />
                          <span>Aktifkan</span>
                        </label>

                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Jam Mulai
                          </span>
                          <TimeStepperInput
                            value={remTime}
                            onChange={setRemTime}
                            ariaLabel="Jam Pengingat Harian"
                          />
                        </div>

                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Frekuensi / Hari
                          </span>
                          <select
                            value={remFreq}
                            onChange={(e) => setRemFreq(Number(e.target.value))}
                            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
                          >
                            <option value={1}>1x sehari</option>
                            <option value={2}>2x sehari</option>
                            <option value={3}>3x sehari</option>
                          </select>
                        </div>

                        <button
                          type="button"
                          disabled={savingReminder}
                          onClick={async () => {
                            setSavingReminder(true);
                            try {
                              await onSaveTaskReminder({
                                taskId: task.id,
                                enabled: remEnabled,
                                time: remTime,
                                timesPerDay: remFreq,
                              });
                              setReminderTaskId(null);
                            } finally {
                              setSavingReminder(false);
                            }
                          }}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#1662F3] hover:bg-[#0F53D9] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {savingReminder ? 'Menyimpan...' : 'Simpan Pengingat'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* On-demand Peer Popover List */}
                  {isPeersExpanded && (
                    <div className="pt-2 space-y-1.5 border-t border-slate-100">
                      <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#4099ff]" />
                        <span>Teman yang Sudah Selesai:</span>
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {task.completions.map((entry) => {
                          const peer = members.find(
                            (m) => m.id === entry.memberId
                          );
                          if (!peer) return null;
                          return (
                            <div
                              key={entry.memberId}
                              className="bg-[#f6f7fb] rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <img
                                  src={getMemberAvatarUrl(peer.id)}
                                  alt={peer.name}
                                  referrerPolicy="no-referrer"
                                  className="w-5 h-5 rounded-full object-cover shrink-0"
                                />
                                <span className="font-medium text-[#29344a] truncate">
                                  {peer.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {entry.referenceUrl && (
                                  <a
                                    href={entry.referenceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#4099ff] hover:underline inline-flex items-center gap-0.5 text-[11px]"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    Link
                                  </a>
                                )}
                                <span className="text-[10px] font-mono text-[#1aa88a]">
                                  ✓
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Masukkan / Lampirkan Tugas (setelah Selesai) */}
      {selectedTaskForModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-complete-title"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200/80">
            <h3
              id="modal-complete-title"
              className="text-base font-bold text-[#29344a]"
            >
              Masukkan Lampiran Tugas
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {selectedTaskForModal.title}
            </p>

            <form
              onSubmit={handleConfirmSubmission}
              className="mt-4 space-y-3"
            >
              <div>
                <label
                  htmlFor="completion-note"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Catatan Singkat (Opsional)
                </label>
                <textarea
                  id="completion-note"
                  rows={2}
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  placeholder="Contoh: Sudah selesai dikerjakan..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                />
              </div>

              <div>
                <label
                  htmlFor="completion-url"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Link Tugas (Google Drive, GitHub, Canva, dll. — Opsional)
                </label>
                <input
                  id="completion-url"
                  type="url"
                  value={completionUrl}
                  onChange={(e) => setCompletionUrl(e.target.value)}
                  placeholder="https://drive.google.com/... atau link lainnya"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Upload File Tugas (PDF, JPG, PNG — Maks. 2 MB)
                </label>
                {subFileError && (
                  <p className="text-[11px] text-rose-600 mb-1">
                    {subFileError}
                  </p>
                )}
                {subFileName ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium truncate">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      {subFileName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSubFileName(null);
                        setSubFileMime('');
                        setSubFileDataUrl('');
                      }}
                      className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                      aria-label="Hapus file lampiran"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 hover:border-sky-400 bg-slate-50 hover:bg-sky-50/40 text-xs text-slate-600 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-[#1662F3]" />
                    <span>Pilih file PDF, JPG, atau PNG</span>
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 2 * 1024 * 1024) {
                          setSubFileError('Ukuran file maksimal 2 MB.');
                          return;
                        }
                        const allowed = [
                          'application/pdf',
                          'image/jpeg',
                          'image/png',
                        ];
                        if (!allowed.includes(file.type)) {
                          setSubFileError(
                            'Format file harus PDF, JPG, atau PNG.'
                          );
                          return;
                        }
                        setSubFileError('');
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setSubFileName(file.name);
                            setSubFileMime(file.type);
                            setSubFileDataUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareToForum}
                  onChange={(e) => setShareToForum(e.target.checked)}
                  className="rounded border-slate-300 text-[#4099ff]"
                />
                <span>
                  Bagikan juga ke Forum Diskusi (opsional)
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTaskForModal(null)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Tugas Baru */}
      {isAddTaskModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-task-title"
        >
          <div className="pc-card max-w-lg w-full p-5 shadow-xl">
            <h3
              id="modal-add-task-title"
              className="text-base font-bold text-[#29344a]"
            >
              Tambah Tugas Mingguan
            </h3>

            <form onSubmit={handleCreateTaskSubmit} className="mt-4 space-y-3">
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-md">
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="task-week"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Pertemuan (Maks. 21)
                </label>
                <input
                  id="task-week"
                  type="number"
                  min={1}
                  max={21}
                  value={newWeek}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!e.target.value) {
                      setNewWeek(1);
                      return;
                    }
                    setNewWeek(Math.min(21, Math.max(1, val)));
                  }}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="task-course-custom"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nama Mata Kuliah
                </label>
                <input
                  id="task-course-custom"
                  type="text"
                  value={newCourseCustom}
                  onChange={(e) => setNewCourseCustom(e.target.value)}
                  placeholder="Contoh: Pemrograman Web 2"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="task-title"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Judul Tugas
                </label>
                <input
                  id="task-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Modul Autentikasi & Middleware"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="task-desc"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Deskripsi Singkat
                </label>
                <textarea
                  id="task-desc"
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div>
                  <label
                    htmlFor="task-due"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Tanggal Tenggat
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Tenggat
                  </label>
                  <TimeStepperInput
                    value={newDueTime}
                    onChange={setNewDueTime}
                    ariaLabel="Jam Tenggat"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="task-priority"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Prioritas
                </label>
                <select
                  id="task-priority"
                  value={newPriority}
                  onChange={(e) =>
                    setNewPriority(e.target.value as TaskPriority)
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="normal">Normal</option>
                  <option value="penting">Penting</option>
                  <option value="mendesak">Mendesak</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendTelegramNow}
                  onChange={(e) => setSendTelegramNow(e.target.checked)}
                  className="rounded border-slate-300 text-[#4099ff]"
                />
                <span>Kirim notifikasi ke Bot Telegram Kelas</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddTaskModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary hover:opacity-95 rounded-md cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTaskTarget)}
        title="Hapus Tugas Mingguan?"
        itemName={deleteTaskTarget?.title || ''}
        subtitle={
          deleteTaskTarget
            ? `Pertemuan ${deleteTaskTarget.weekNumber} · ${deleteTaskTarget.courseName}`
            : undefined
        }
        loading={deletingTask}
        onCancel={() => setDeleteTaskTarget(null)}
        onConfirm={async () => {
          if (!deleteTaskTarget) return;
          setDeletingTask(true);
          try {
            await onDeleteTask(deleteTaskTarget.id);
            setDeleteTaskTarget(null);
          } finally {
            setDeletingTask(false);
          }
        }}
      />
    </div>
  );
}
