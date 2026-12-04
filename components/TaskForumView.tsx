'use client';

import React, {useState} from 'react';
import {
  MessageSquarePlus,
  ThumbsUp,
  ExternalLink,
  Send,
  Code2,
  MessageCircle,
} from 'lucide-react';
import {getMemberAvatarUrl} from '@/lib/class-logic';
import type {
  ClassMember,
  ForumCategory,
  ForumPost,
  WeeklyTask,
} from '@/lib/types';

interface TaskForumViewProps {
  posts: ForumPost[];
  tasks: WeeklyTask[];
  activeMember: ClassMember;
  selectedTaskIdFilter: string;
  onChangeTaskFilter: (taskId: string) => void;
  onCreatePost: (params: {
    taskId: string;
    category: ForumCategory;
    title: string;
    content: string;
    referenceUrl?: string;
    codeSnippet?: string;
  }) => Promise<void>;
  onAddReply: (postId: string, content: string) => Promise<void>;
  onToggleUpvote: (postId: string) => Promise<void>;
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
}: TaskForumViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<
    'semua' | ForumCategory
  >('semua');
  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  const [postTaskId, setPostTaskId] = useState(
    selectedTaskIdFilter !== 'semua'
      ? selectedTaskIdFilter
      : tasks[0]?.id || 't1'
  );
  const [postCategory, setPostCategory] =
    useState<ForumCategory>('share_tugas');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [postCode, setPostCode] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const filteredPosts = posts.filter((post) => {
    if (
      selectedTaskIdFilter !== 'semua' &&
      post.taskId !== selectedTaskIdFilter
    ) {
      return false;
    }
    if (categoryFilter !== 'semua' && post.category !== categoryFilter) {
      return false;
    }
    return true;
  });

  const handleCreatePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) {
      setFormError('Judul topik dan isi pembahasan wajib diisi.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onCreatePost({
        taskId: postTaskId,
        category: postCategory,
        title: postTitle.trim(),
        content: postContent.trim(),
        referenceUrl: postUrl.trim() || undefined,
        codeSnippet: postCode.trim() || undefined,
      });
      setPostTitle('');
      setPostContent('');
      setPostUrl('');
      setPostCode('');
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
          Forum Diskusi & Share Tugas
        </h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center gap-1 p-1 bg-[#f6f7fb] rounded-md border border-slate-200"
            role="group"
            aria-label="Filter kategori diskusi"
          >
            <button
              type="button"
              onClick={() => setCategoryFilter('semua')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'semua'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({posts.length})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('share_tugas')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'share_tugas'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Share Tugas
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('diskusi')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'diskusi'
                  ? 'bg-[#4099ff] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tanya Jawab
            </button>
          </div>

          <select
            aria-label="Filter forum berdasarkan tugas mingguan"
            value={selectedTaskIdFilter}
            onChange={(e) => onChangeTaskFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4099ff] max-w-[200px] truncate"
          >
            <option value="semua">Semua Tugas</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>
                [Mg-{t.weekNumber}] {t.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsNewPostOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary hover:opacity-95 rounded-md transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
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
            Belum ada topik pada filter ini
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
                        {post.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <span className="font-medium text-slate-700">
                          {post.authorName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={categoryAccentColor}>
                          {categoryLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.courseName}</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {post.createdAt}
                  </span>
                </div>

                {/* Concise Post Content */}
                <p
                  className={`text-xs text-slate-600 leading-relaxed ${
                    isExpanded ? '' : 'line-clamp-2'
                  }`}
                >
                  {post.content}
                </p>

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
                          <p className="text-slate-600 mt-0.5">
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
                        aria-label={`Tulis komentar balasan untuk ${post.title}`}
                        value={replyDrafts[post.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Tulis balasan..."
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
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
          <div className="pc-card max-w-lg w-full p-5 shadow-xl">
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

              <div className="grid grid-cols-2 gap-3">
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
                        [Mg-{t.weekNumber}] {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="forum-cat"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Kategori
                  </label>
                  <select
                    id="forum-cat"
                    value={postCategory}
                    onChange={(e) =>
                      setPostCategory(e.target.value as ForumCategory)
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="share_tugas">Share Tugas Selesai</option>
                    <option value="diskusi">Tanya Jawab</option>
                    <option value="referensi">Referensi</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="forum-title"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Judul
                </label>
                <input
                  id="forum-title"
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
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
                  htmlFor="forum-code"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Potongan Kode (Opsional)
                </label>
                <textarea
                  id="forum-code"
                  rows={2}
                  value={postCode}
                  onChange={(e) => setPostCode(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-slate-50"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewPostOpen(false)}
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
    </div>
  );
}
