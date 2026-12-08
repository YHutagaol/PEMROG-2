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
} from 'lucide-react';
import {
  calculateTaskProgress,
  canManageClass,
  getMemberAvatarUrl,
} from '@/lib/class-logic';
import type {
  ClassMember,
  CourseSchedule,
  TaskPriority,
  WeeklyTask,
} from '@/lib/types';

interface WeeklyTasksViewProps {
  tasks: WeeklyTask[];
  members: ClassMember[];
  schedules: CourseSchedule[];
  activeMember: ClassMember;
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

export function WeeklyTasksView({
  tasks,
  members,
  schedules,
  activeMember,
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
  const [shareToForum, setShareToForum] = useState(true);

  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [newWeek, setNewWeek] = useState(1);
  const [newCourseId, setNewCourseId] = useState(schedules[0]?.id || 'umum');
  const [newCourseCustom, setNewCourseCustom] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('penting');
  const [newAttachment, setNewAttachment] = useState('');
  const [sendTelegramNow, setSendTelegramNow] = useState(true);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const handleOpenCompleteModal = (task: WeeklyTask) => {
    const isCompletedByMe = task.completions.some(
      (c) => c.memberId === activeMember.id
    );
    if (isCompletedByMe) {
      void onToggleCompletion({taskId: task.id});
      return;
    }
    setSelectedTaskForModal(task);
    setCompletionNote('');
    setCompletionUrl('');
    setShareToForum(true);
  };

  const handleConfirmCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskForModal) return;
    setSubmitting(true);
    try {
      await onToggleCompletion({
        taskId: selectedTaskForModal.id,
        note: completionNote,
        referenceUrl: completionUrl,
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
      await onCreateTask({
        weekNumber: newWeek,
        courseId: newCourseId,
        courseNameCustom: newCourseCustom.trim() || undefined,
        title: newTitle.trim(),
        description: newDesc.trim(),
        dueDate: newDueDate.trim(),
        priority: newPriority,
        attachmentUrl: newAttachment.trim() || undefined,
        sendTelegramNow,
      });
      setNewTitle('');
      setNewDesc('');
      setNewDueDate('');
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
            const isCompletedByMe = task.completions.some(
              (c) => c.memberId === activeMember.id
            );
            const progress = calculateTaskProgress(task, members.length);
            const isPeersExpanded = expandedPeersTaskId === task.id;

            const priorityColor =
              task.priority === 'mendesak'
                ? 'text-[#ff5370] font-semibold'
                : task.priority === 'penting'
                  ? 'text-[#d98a18] font-semibold'
                  : 'text-slate-500';

            return (
              <article
                key={task.id}
                className="pc-card pc-card-interactive p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  {/* Compact Metadata Line */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="font-semibold text-[#4099ff] truncate">
                        {task.courseName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums shrink-0">
                        Mg-{task.weekNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`${priorityColor} capitalize shrink-0`}>
                        {task.priority}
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

                    <div className="flex items-center gap-1.5">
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
                            onClick={() => void onDeleteTask(task.id)}
                            aria-label={`Hapus tugas ${task.title}`}
                            className="p-1.5 text-slate-400 hover:text-[#ff5370] hover:bg-[#ffeef1] rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenCompleteModal(task)}
                        aria-label={
                          isCompletedByMe
                            ? `Batalkan tanda selesai untuk ${task.title}`
                            : `Tandai selesai untuk ${task.title}`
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

      {/* Modal: Tandai Tugas Selesai */}
      {selectedTaskForModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-complete-title"
        >
          <div className="pc-card max-w-md w-full p-5 shadow-xl">
            <h3
              id="modal-complete-title"
              className="text-base font-bold text-[#29344a]"
            >
              Tandai Tugas Selesai
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {selectedTaskForModal.title}
            </p>

            <form onSubmit={handleConfirmCompletion} className="mt-4 space-y-3">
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
                  placeholder="Contoh: Sudah selesai bagian CRUD..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                />
              </div>

              <div>
                <label
                  htmlFor="completion-url"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Link Tugas / GitHub (Opsional)
                </label>
                <input
                  id="completion-url"
                  type="url"
                  value={completionUrl}
                  onChange={(e) => setCompletionUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareToForum}
                  onChange={(e) => setShareToForum(e.target.checked)}
                  className="rounded border-slate-300 text-[#4099ff]"
                />
                <span>Bagikan ke Forum Diskusi Kelas</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTaskForModal(null)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-success hover:opacity-95 rounded-md cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Selesai'}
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

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="task-week"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Minggu
                  </label>
                  <input
                    id="task-week"
                    type="number"
                    min={1}
                    max={16}
                    value={newWeek}
                    onChange={(e) => setNewWeek(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>

                <div className="col-span-2">
                  <label
                    htmlFor="task-course"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Mata Kuliah
                  </label>
                  <select
                    id="task-course"
                    value={newCourseId}
                    onChange={(e) => setNewCourseId(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    {schedules.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.courseName}
                      </option>
                    ))}
                    <option value="umum">Lainnya / Ketik Manual</option>
                  </select>
                </div>
              </div>

              {(newCourseId === 'umum' || schedules.length === 0) && (
                <div>
                  <label
                    htmlFor="task-course-custom"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Nama Mata Kuliah (Manual)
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
              )}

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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="task-due"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Tenggat Waktu
                  </label>
                  <input
                    id="task-due"
                    type="text"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    placeholder="Contoh: 10 Des 2026 23:59"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
                  />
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
    </div>
  );
}
