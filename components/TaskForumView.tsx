'use client';

import React, {useRef, useState} from 'react';
import {
  MessageSquarePlus,
  ThumbsUp,
  ExternalLink,
  Send,
  Code2,
  MessageCircle,
  Upload,
  FileText,
  Download,
  Eye,
  X,
  Paperclip,
  Trash2,
} from 'lucide-react';
import {canManageClass, getMemberAvatarUrl} from '@/lib/class-logic';
import {ConfirmDeleteModal} from './ConfirmDeleteModal';
import type {
  ClassMember,
  ForumAttachment,
  ForumCategory,
  ForumPost,
  WeeklyTask,
} from '@/lib/types';

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;
const MAX_ATTACHMENTS_COUNT = 3;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function resolveAllowedMimeType(
  file: File
): ForumAttachment['mimeType'] | null {
  const mime = file.type.toLowerCase();
  if (mime === 'image/png') return 'image/png';
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'image/jpeg';
  if (mime === 'application/pdf') return 'application/pdf';

  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'pdf') return 'application/pdf';
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

async function openPdfInNewTab(att: ForumAttachment): Promise<void> {
  const res = await fetch(att.dataUrl);
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  window.open(blobUrl, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

interface TaskForumViewProps {
  posts: ForumPost[];
  tasks: WeeklyTask[];
  activeMember: ClassMember;
  selectedTaskIdFilter: string;
  onChangeTaskFilter: (taskId: string) => void;
  onCreatePost: (params: {
    taskId: string;
    category: ForumCategory;
    title?: string;
    content: string;
    referenceUrl?: string;
    attachments?: ForumAttachment[];
  }) => Promise<void>;
  onAddReply: (postId: string, content: string) => Promise<void>;
  onToggleUpvote: (postId: string) => Promise<void>;
  onDeletePost?: (postId: string) => Promise<void>;
}

export function TaskForumView({
  posts,
  tasks,
  activeMember,
  selectedTaskIdFilter,
  onChangeTaskFilter,
  onCreatePost,
  onAddReply,
  onToggleUpvote,
  onDeletePost,
}: TaskForumViewProps) {
  const isManager = canManageClass(activeMember.role);
  const [deletePostTarget, setDeletePostTarget] = useState<ForumPost | null>(
    null
  );
  const [deletingPost, setDeletingPost] = useState(false);
  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  const effectiveTaskId = tasks.some((t) => t.id === selectedTaskIdFilter)
    ? selectedTaskIdFilter
    : tasks[0]?.id || '';

  const [postTaskId, setPostTaskId] = useState(
    effectiveTaskId || tasks[0]?.id || ''
  );
  const [postContent, setPostContent] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [postAttachments, setPostAttachments] = useState<ForumAttachment[]>([]);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [previewImage, setPreviewImage] = useState<ForumAttachment | null>(
    null
  );
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const filteredPosts = effectiveTaskId
    ? posts.filter((post) => post.taskId === effectiveTaskId)
    : [];

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setFormError('');

    const incoming = Array.from(fileList);
    if (postAttachments.length + incoming.length > MAX_ATTACHMENTS_COUNT) {
      setFormError(
        `Maksimal ${MAX_ATTACHMENTS_COUNT} file lampiran per postingan.`
      );
      return;
    }

    const nextItems: ForumAttachment[] = [];
    for (const file of incoming) {
      const mimeType = resolveAllowedMimeType(file);
      if (!mimeType) {
        setFormError(
          `File "${file.name}" tidak didukung. Gunakan format PNG, JPG, atau PDF.`
        );
        return;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setFormError(
          `Ukuran file "${file.name}" melebihi batas maksimal 2 MB.`
        );
        return;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        nextItems.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType,
          size: file.size,
          dataUrl,
        });
      } catch {
        setFormError(`Gagal memproses file "${file.name}".`);
        return;
      }
    }

    setPostAttachments((prev) => [...prev, ...nextItems]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (attachmentId: string) => {
    setPostAttachments((prev) => prev.filter((item) => item.id !== attachmentId));
  };

  const resetPostForm = () => {
    setPostContent('');
    setPostUrl('');
    setPostAttachments([]);
    setFormError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCreatePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim() && postAttachments.length === 0) {
      setFormError('Isi pembahasan atau lampiran file wajib diisi.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onCreatePost({
        taskId: postTaskId,
        category: 'share_tugas',
        content: postContent.trim(),
        referenceUrl: postUrl.trim() || undefined,
        attachments: postAttachments.length > 0 ? postAttachments : undefined,
      });
      resetPostForm();
      setIsNewPostOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const text = replyDrafts[postId]?.trim();
    if (!text) return;
    await onAddReply(postId, text);
    setReplyDrafts((prev) => ({...prev, [postId]: ''}));
  };

  return (
    <div className="space-y-4">
      {/* Compact Header & Filter Bar */}
      <div className="pc-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[#29344a]">
          Forum Diskusi
        </h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter forum berdasarkan tugas mingguan"
            value={effectiveTaskId}
            onChange={(e) => onChangeTaskFilter(e.target.value)}
            disabled={tasks.length === 0}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4099ff] min-w-[240px] max-w-[360px] sm:max-w-[420px] truncate disabled:opacity-50"
          >
            {tasks.length === 0 ? (
              <option value="">Belum ada tugas</option>
            ) : (
              tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  Minggu {t.weekNumber} - {t.title}
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            disabled={tasks.length === 0}
            onClick={() => {
              setPostTaskId(effectiveTaskId || tasks[0]?.id || '');
              setIsNewPostOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary hover:opacity-95 rounded-md transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Posting Baru
          </button>
        </div>
      </div>

      {/* Clean Activity Feed Cards */}
      {filteredPosts.length === 0 ? (
        <div className="pc-card p-8 text-center">
          <MessageCircle className="w-7 h-7 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-[#29344a]">
            Belum ada diskusi untuk tugas ini
          </h3>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => {
            const hasUpvoted = post.upvotedByIds.includes(activeMember.id);
            const isExpanded = expandedPostId === post.id;
            const categoryLabel =
              post.category === 'share_tugas'
                ? 'Share Tugas'
                : post.category === 'referensi'
                  ? 'Referensi'
                  : 'Diskusi';

            const categoryAccentColor =
              post.category === 'share_tugas'
                ? 'text-[#1aa88a] font-semibold'
                : post.category === 'referensi'
                  ? 'text-[#4099ff] font-semibold'
                  : 'text-[#d98a18] font-semibold';

            return (
              <article key={post.id} className="pc-card p-5 space-y-3">
                {/* Author Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getMemberAvatarUrl(post.authorId || post.authorName)}
                      alt={post.authorName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#29344a] truncate">
                        {post.authorName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <span className={categoryAccentColor}>
                          {categoryLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.courseName}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-slate-400">
                      {post.createdAt}
                    </span>
                    {isManager && onDeletePost && (
                      <button
                        type="button"
                        onClick={() => setDeletePostTarget(post)}
                        title="Hapus postingan (Pengurus)"
                        aria-label={`Hapus postingan ${post.authorName}`}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Hapus
                      </button>
                    )}
                  </div>
                </div>

                {/* Concise Post Content */}
                {post.content.trim() && (
                  <p
                    className={`text-sm text-slate-700 leading-relaxed ${
                      isExpanded ? '' : 'line-clamp-2'
                    }`}
                  >
                    {post.content}
                  </p>
                )}

                {post.attachments && post.attachments.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      <Paperclip className="w-3.5 h-3.5 text-[#4099ff]" />
                      <span>Lampiran ({post.attachments.length})</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {post.attachments.map((att) => {
                        const isPdf = att.mimeType === 'application/pdf';
                        return isPdf ? (
                          <div
                            key={att.id}
                            className="flex items-center justify-between gap-2.5 p-2.5 rounded-md border border-slate-200 bg-[#f6f7fb]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-md bg-[#ffeef1] text-[#e03553] flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#29344a] truncate">
                                  {att.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  PDF · {formatFileSize(att.size)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => void openPdfInNewTab(att)}
                                title="Lihat PDF"
                                className="p-1.5 text-slate-600 hover:text-[#4099ff] hover:bg-white rounded-md transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={att.dataUrl}
                                download={att.name}
                                title="Unduh PDF"
                                className="p-1.5 text-slate-600 hover:text-[#4099ff] hover:bg-white rounded-md transition-colors"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        ) : (
                          <div
                            key={att.id}
                            className="group relative rounded-md border border-slate-200 bg-[#f6f7fb] overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => setPreviewImage(att)}
                              className="block w-full text-left cursor-pointer"
                            >
                              <img
                                src={att.dataUrl}
                                alt={att.name}
                                className="w-full h-36 object-cover bg-white"
                              />
                            </button>
                            <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 bg-white border-t border-slate-100">
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-[#29344a] truncate">
                                  {att.name}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {formatFileSize(att.size)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setPreviewImage(att)}
                                  title="Perbesar Gambar"
                                  className="p-1 text-slate-500 hover:text-[#4099ff] rounded-sm cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href={att.dataUrl}
                                  download={att.name}
                                  title="Unduh Gambar"
                                  className="p-1 text-slate-500 hover:text-[#4099ff] rounded-sm"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isExpanded && post.codeSnippet && (
                  <div className="bg-[#1d2630] text-slate-100 rounded-md p-3.5 overflow-x-auto">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1.5">
                      <Code2 className="w-3.5 h-3.5 text-[#4099ff]" />
                      <span>Potongan Kode</span>
                    </div>
                    <pre className="text-xs font-mono leading-relaxed">
                      <code>{post.codeSnippet}</code>
                    </pre>
                  </div>
                )}

                {/* Compact Action Footer */}
                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void onToggleUpvote(post.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        hasUpvoted
                          ? 'bg-[#ecf5ff] text-[#4099ff] font-semibold'
                          : 'bg-[#f6f7fb] text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{post.upvotedByIds.length}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPostId(isExpanded ? null : post.id)
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 bg-[#f6f7fb] hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#4099ff]" />
                      <span>
                        {isExpanded
                          ? 'Tutup Diskusi'
                          : `${post.replies.length} Balasan`}
                      </span>
                    </button>
                  </div>

                  {post.referenceUrl && (
                    <a
                      href={post.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4099ff] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka Link Tugas
                    </a>
                  )}
                </div>

                {/* Collapsible Replies Section */}
                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    {post.replies.map((reply) => (
                      <div
                        key={reply.id}
                        className="bg-[#f6f7fb] rounded-md p-2.5 flex items-start gap-2.5 text-xs"
                      >
                        <img
                          src={getMemberAvatarUrl(
                            reply.authorId || reply.authorName
                          )}
                          alt={reply.authorName}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 rounded-full object-cover shrink-0 mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className="font-semibold text-[#29344a]">
                              {reply.authorName}
                            </span>
                            <span className="font-mono">{reply.createdAt}</span>
                          </div>
                          <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                            {reply.content}
                          </p>
                        </div>
                      </div>
                    ))}

                    <form
                      onSubmit={(e) => void handleReplySubmit(e, post.id)}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        aria-label={`Tulis komentar balasan untuk ${post.authorName}`}
                        value={replyDrafts[post.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Tulis balasan..."
                        className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        Kirim
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Posting Baru */}
      {isNewPostOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-forum-post-title"
        >
          <div className="pc-card max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 shadow-xl">
            <h3
              id="modal-forum-post-title"
              className="text-base font-bold text-[#29344a]"
            >
              Buat Topik / Share Tugas
            </h3>

            <form onSubmit={handleCreatePostSubmit} className="mt-4 space-y-3">
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-md">
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="forum-task"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tugas Terkait
                </label>
                <select
                  id="forum-task"
                  value={postTaskId}
                  onChange={(e) => setPostTaskId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      Minggu {t.weekNumber} - {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="forum-content"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Isi Pembahasan
                </label>
                <textarea
                  id="forum-content"
                  rows={3}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="forum-url"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Link Tugas / Repo (Opsional)
                </label>
                <input
                  id="forum-url"
                  type="url"
                  value={postUrl}
                  onChange={(e) => setPostUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="forum-file-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Lampiran File (Opsional)
                </label>

                <input
                  ref={fileInputRef}
                  id="forum-file-input"
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
                  multiple
                  onChange={(e) => void handleFilesSelected(e.target.files)}
                  className="hidden"
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    void handleFilesSelected(e.dataTransfer.files);
                  }}
                  className={`rounded-md border-2 border-dashed p-4 text-center transition-colors cursor-pointer ${
                    isDraggingFile
                      ? 'border-[#4099ff] bg-[#ecf5ff]/70'
                      : 'border-slate-300 bg-[#f6f7fb] hover:border-[#4099ff] hover:bg-[#ecf5ff]/30'
                  }`}
                >
                  <Upload className="w-5 h-5 text-[#4099ff] mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-[#29344a]">
                    Klik untuk pilih file atau seret &amp; lepas ke sini
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Mendukung PNG, JPG, dan PDF (maks. 2 MB/file, hingga 3 file)
                  </p>
                </div>

                {postAttachments.length > 0 && (
                  <ul className="mt-2.5 space-y-2">
                    {postAttachments.map((att) => {
                      const isPdf = att.mimeType === 'application/pdf';
                      return (
                        <li
                          key={att.id}
                          className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md border border-slate-200 bg-white"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {isPdf ? (
                              <div className="w-9 h-9 rounded-md bg-[#ffeef1] text-[#e03553] flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                            ) : (
                              <img
                                src={att.dataUrl}
                                alt={att.name}
                                className="w-9 h-9 rounded-md object-cover border border-slate-200 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#29344a] truncate">
                                {att.name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {isPdf ? 'PDF' : 'Gambar'} ·{' '}
                                {formatFileSize(att.size)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att.id)}
                            aria-label={`Hapus lampiran ${att.name}`}
                            className="p-1 text-slate-400 hover:text-[#e03553] hover:bg-[#ffeef1] rounded-md transition-colors cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    resetPostForm();
                    setIsNewPostOpen(false);
                  }}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary hover:opacity-95 rounded-md cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Memposting...' : 'Publikasikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Preview Gambar Lampiran */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewImage.name}`}
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="pc-card max-w-3xl w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#29344a] truncate">
                  {previewImage.name}
                </p>
                <p className="text-[11px] text-slate-400">
                  {formatFileSize(previewImage.size)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewImage.dataUrl}
                  download={previewImage.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md hover:opacity-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  aria-label="Tutup preview gambar"
                  className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-[#f6f7fb] rounded-md p-2 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewImage.dataUrl}
                alt={previewImage.name}
                className="max-w-full max-h-[70vh] object-contain rounded-sm"
              />
            </div>
          </div>
        </div>
      )}
      <ConfirmDeleteModal
        isOpen={Boolean(deletePostTarget)}
        title="Hapus Postingan Forum?"
        itemName={
          deletePostTarget
            ? `Postingan dari ${deletePostTarget.authorName}`
            : ''
        }
        subtitle={
          deletePostTarget
            ? deletePostTarget.content.slice(0, 60) || deletePostTarget.title
            : undefined
        }
        loading={deletingPost}
        onCancel={() => setDeletePostTarget(null)}
        onConfirm={async () => {
          if (!deletePostTarget || !onDeletePost) return;
          setDeletingPost(true);
          try {
            await onDeletePost(deletePostTarget.id);
            setDeletePostTarget(null);
          } finally {
            setDeletingPost(false);
          }
        }}
      />
    </div>
  );
}
