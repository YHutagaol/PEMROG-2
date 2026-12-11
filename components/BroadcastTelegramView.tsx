'use client';

import React, {useState} from 'react';
import {
  Send,
  Megaphone,
  Lock,
  Settings,
  CheckCircle2,
  BellRing,
  Link2,
  Trash2,
} from 'lucide-react';
import {canManageClass, getMemberAvatarUrl} from '@/lib/class-logic';
import {ConfirmDeleteModal} from './ConfirmDeleteModal';
import type {
  BroadcastCategory,
  BroadcastMessage,
  ClassMember,
  TelegramConfig,
  TelegramSimulatedLog,
} from '@/lib/types';

interface BroadcastTelegramViewProps {
  broadcasts: BroadcastMessage[];
  telegramLogs: TelegramSimulatedLog[];
  telegramConfig: TelegramConfig;
  activeMember: ClassMember;
  onCreateBroadcast: (params: {
    title: string;
    content: string;
    category: BroadcastCategory;
    sendToTelegram: boolean;
    customBotToken?: string;
    customChatId?: string;
  }) => Promise<void>;
  onUpdateTelegramConfig: (params: {
    botName: string;
    botUsername: string;
    chatId: string;
    botToken?: string;
    connectedGroupTitle: string;
    webAppUrl: string;
    autoRemindHMinus1: boolean;
  }) => Promise<void>;
  onSyncTelegramChats?: () => Promise<void>;
  onDeleteBroadcast?: (broadcastId: string) => Promise<void>;
  onDeleteTelegramLog?: (params: {
    logId?: string;
    clearAll?: boolean;
  }) => Promise<void>;
}

export function BroadcastTelegramView({
  broadcasts,
  telegramLogs,
  telegramConfig,
  activeMember,
  onCreateBroadcast,
  onUpdateTelegramConfig,
  onSyncTelegramChats,
  onDeleteBroadcast,
  onDeleteTelegramLog,
}: BroadcastTelegramViewProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<BroadcastCategory>('info_penting');
  const [sendToTelegram, setSendToTelegram] = useState(true);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'broadcast' | 'log' | 'clear_logs';
    id?: string;
    title: string;
    subtitle?: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [botName, setBotName] = useState(telegramConfig.botName);
  const [botUsername, setBotUsername] = useState(telegramConfig.botUsername);
  const [chatId, setChatId] = useState(telegramConfig.chatId);
  const [botToken, setBotToken] = useState('');
  const [connectedGroupTitle, setConnectedGroupTitle] = useState(
    telegramConfig.connectedGroupTitle
  );
  const [webAppUrl, setWebAppUrl] = useState(telegramConfig.webAppUrl || '');
  const [autoRemind, setAutoRemind] = useState(
    telegramConfig.autoRemindHMinus1
  );
  const [configSavedNotice, setConfigSavedNotice] = useState(false);

  const isManager = canManageClass(activeMember.role);

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormError('Judul dan isi pesan broadcast wajib diisi.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onCreateBroadcast({
        title: title.trim(),
        content: content.trim(),
        category,
        sendToTelegram,
        customBotToken: botToken.trim() || undefined,
        customChatId: chatId.trim() || undefined,
      });
      setTitle('');
      setContent('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateTelegramConfig({
      botName,
      botUsername,
      chatId,
      botToken: botToken.trim() || undefined,
      connectedGroupTitle,
      webAppUrl,
      autoRemindHMinus1: autoRemind,
    });
    setBotToken('');
    setConfigSavedNotice(true);
    setTimeout(() => setConfigSavedNotice(false), 2500);
  };

  const categoryLabelMap: Record<BroadcastCategory, string> = {
    info_penting: 'Info Penting',
    perubahan_jadwal: 'Perubahan Jadwal',
    pengingat_tugas: 'Pengingat Tugas',
    info_ujian: 'Info Ujian',
  };

  const categoryBadgeColor: Record<BroadcastCategory, string> = {
    info_penting: 'bg-blue-50 text-[#4099ff] border-blue-200',
    perubahan_jadwal: 'bg-amber-50 text-amber-700 border-amber-200',
    pengingat_tugas: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    info_ujian: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="pc-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#29344a]">
            Broadcast Informasi Kelas 07TPLP017
          </h2>
          <p className="text-xs text-[#7a869a]">
            Pengumuman tampil lengkap di sini & notifikasi singkat beserta link
            web dikirim ke Telegram anggota.
          </p>
        </div>

        {isManager && (
          <button
            type="button"
            onClick={() => setIsConfigOpen(!isConfigOpen)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#29344a] bg-[#f6f7fb] border border-slate-200 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#4099ff]" />
            {isConfigOpen ? 'Tutup Pengaturan' : 'Pengaturan Notifikasi Telegram'}
          </button>
        )}
      </div>

      {/* Collapsible Telegram Notification Configuration (Pengurus only) */}
      {isConfigOpen && isManager && (
        <div className="pc-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#29344a]">
              Pengaturan Notifikasi Telegram & Link Web
            </h3>
            {configSavedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1aa88a]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Pengaturan tersimpan
              </span>
            )}
          </div>
          <form
            onSubmit={handleSaveConfig}
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <div>
              <label className="block text-xs font-semibold text-[#29344a] mb-1">
                Bot Token Telegram{' '}
                {telegramConfig.hasCustomToken && (
                  <span className="text-[#1aa88a] font-normal">
                    (Sudah terkonfigurasi)
                  </span>
                )}
              </label>
              <input
                type="password"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder="Kosongkan jika tidak ingin mengubah token"
                className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#29344a] mb-1">
                Chat ID Grup / Channel Telegram Kelas
              </label>
              <input
                type="text"
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
                placeholder="Contoh: -1001234567890"
                className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#29344a] mb-1">
                Link Web Kelas (dikirim di pesan Telegram)
              </label>
              <input
                type="url"
                value={webAppUrl}
                onChange={(e) => setWebAppUrl(e.target.value)}
                placeholder="Otomatis pakai URL web saat ini jika kosong"
                className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#29344a] mb-1">
                Nama Grup Telegram
              </label>
              <input
                type="text"
                value={connectedGroupTitle}
                onChange={(e) => setConnectedGroupTitle(e.target.value)}
                placeholder="Grup Telegram 07TPLP017"
                className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
              />
            </div>
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#555555] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRemind}
                  onChange={(e) => setAutoRemind(e.target.checked)}
                  className="rounded border-slate-300 text-[#4099ff]"
                />
                Aktifkan pengingat otomatis H-1 tugas
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {onSyncTelegramChats && (
                  <button
                    type="button"
                    onClick={() => void onSyncTelegramChats()}
                    className="px-3.5 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                  >
                    Sinkronkan Chat ID Anggota (/start)
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-md bg-[#4099ff] hover:bg-[#2b87f3] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Pengaturan
                </button>
              </div>
            </div>
            <div className="md:col-span-2 rounded-md bg-slate-50 border border-slate-200/80 px-3 py-2 text-[11px] text-[#555555]">
              <strong>Cara agar bot chat japri ke anggota:</strong> Minta
              anggota membuka bot Telegram Anda lalu klik <strong>Start</strong>{' '}
              (atau ketik <code>/start NIM_MEREKA</code>), setelah itu klik{' '}
              <strong>Sinkronkan Chat ID Anggota</strong>. Anda juga bisa mengisi{' '}
              <strong>Chat ID Grup</strong> agar notifikasi langsung masuk ke
              grup kelas.
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Broadcast Composer (Pengurus) & Feed Broadcast */}
        <div className="lg:col-span-7 space-y-4">
          {isManager ? (
            <div className="pc-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Megaphone className="w-4 h-4 text-[#4099ff]" />
                <h3 className="text-sm font-bold text-[#29344a]">
                  Kirim Broadcast Baru
                </h3>
              </div>

              {formError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2 mb-3">
                  {formError}
                </p>
              )}

              <form onSubmit={handleBroadcastSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#29344a] mb-1">
                      Judul Informasi *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Contoh: Perubahan Jadwal Kuliah Pertemuan 5"
                      className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29344a] mb-1">
                      Kategori
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as BroadcastCategory)
                      }
                      className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                    >
                      <option value="info_penting">Info Penting</option>
                      <option value="perubahan_jadwal">Perubahan Jadwal</option>
                      <option value="pengingat_tugas">Pengingat Tugas</option>
                      <option value="info_ujian">Info Ujian</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29344a] mb-1">
                    Isi Lengkap Informasi (Tampil di Halaman Anggota) *
                  </label>
                  <textarea
                    rows={4}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Tulis detail informasi lengkap untuk seluruh anggota kelas 07TPLP017..."
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#555555] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendToTelegram}
                      onChange={(e) => setSendToTelegram(e.target.checked)}
                      className="rounded border-slate-300 text-[#4099ff]"
                    />
                    Kirim notifikasi singkat + link web ke Telegram anggota
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#4099ff] hover:bg-[#2b87f3] text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting ? 'Mengirim...' : 'Publikasikan Broadcast'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="pc-card px-4 py-3 flex items-center gap-2.5 text-xs text-[#666666] bg-slate-50">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                Hanya <strong>Pengurus Kelas</strong> yang dapat mengirim
                broadcast baru. Anda dapat membaca seluruh pengumuman di bawah.
              </span>
            </div>
          )}

          {/* Broadcast List */}
          <div className="pc-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#29344a]">
              Daftar Pengumuman & Broadcast ({broadcasts.length})
            </h3>

            {broadcasts.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#888888] border border-dashed border-slate-200 rounded-lg">
                Belum ada broadcast informasi kelas yang dikirim.
              </div>
            ) : (
              <div className="space-y-3">
                {broadcasts.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-200 p-4 bg-white space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${categoryBadgeColor[item.category]}`}
                      >
                        {categoryLabelMap[item.category]}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#888888]">
                          {item.createdAt}
                        </span>
                        {isManager && onDeleteBroadcast && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'broadcast',
                                id: item.id,
                                title: item.title,
                                subtitle: `${categoryLabelMap[item.category]} · ${item.createdAt}`,
                              })
                            }
                            title="Hapus dari dashboard"
                            aria-label="Hapus riwayat broadcast"
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>

                    <h4 className="text-sm font-bold text-[#29344a]">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#444444] whitespace-pre-line leading-relaxed">
                      {item.content}
                    </p>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7a869a]">
                      <div className="flex items-center gap-2">
                        <img
                          src={getMemberAvatarUrl(item.senderId)}
                          alt={item.senderName}
                          className="w-5 h-5 rounded-full object-cover"
                        />
                        <span className="font-medium text-[#29344a]">
                          {item.senderName}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#1aa88a]">
                        {item.telegramStatusText}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Telegram Short Notification Log */}
        <div className="lg:col-span-5">
          <div className="pc-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[#4099ff]" />
                <h3 className="text-sm font-bold text-[#29344a]">
                  Riwayat Notifikasi Telegram
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[#7a869a]">
                  {telegramLogs.length} log
                </span>
                {isManager &&
                  onDeleteTelegramLog &&
                  telegramLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'clear_logs',
                          title: `Semua Riwayat Log Telegram (${telegramLogs.length} log)`,
                          subtitle: 'Hanya dihapus dari dashboard, pesan di Telegram tetap aman',
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Bersihkan
                    </button>
                  )}
              </div>
            </div>

            <div className="rounded-md bg-blue-50/70 border border-blue-100 px-3 py-2 text-[11px] text-[#29344a] flex items-start gap-2">
              <Link2 className="w-3.5 h-3.5 text-[#4099ff] shrink-0 mt-0.5" />
              <span>
                Pesan yang dikirim ke Telegram hanya berupa{' '}
                <strong>notifikasi singkat + link web</strong> agar anggota
                membuka portal untuk membaca detailnya.
              </span>
            </div>

            {telegramLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#888888] border border-dashed border-slate-200 rounded-lg">
                Belum ada notifikasi Telegram yang dikirim.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {telegramLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-slate-200 bg-[#f9fafc] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#29344a]">
                        {log.senderTitle}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded font-semibold ${
                            log.deliveredViaRealApi
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {log.deliveredViaRealApi ? 'Terkirim' : 'Web Only'}
                        </span>
                        {isManager && onDeleteTelegramLog && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'log',
                                id: log.id,
                                title: `Log Notifikasi (${log.senderTitle})`,
                                subtitle: log.timestamp,
                              })
                            }
                            title="Hapus log dari dashboard"
                            aria-label="Hapus log notifikasi"
                            className="p-1 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <pre className="text-[11px] text-[#333333] whitespace-pre-wrap font-sans leading-relaxed bg-white border border-slate-100 rounded p-2.5">
                      {log.text}
                    </pre>
                    <div className="flex items-center justify-between text-[10px] text-[#888888]">
                      <span>Target: {log.chatTarget}</span>
                      <span>{log.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === 'broadcast'
            ? 'Hapus Riwayat Broadcast?'
            : deleteTarget?.kind === 'clear_logs'
              ? 'Bersihkan Semua Log Telegram?'
              : 'Hapus Log Notifikasi?'
        }
        itemName={deleteTarget?.title || ''}
        subtitle={deleteTarget?.subtitle}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            if (deleteTarget.kind === 'broadcast' && deleteTarget.id) {
              await onDeleteBroadcast?.(deleteTarget.id);
            } else if (deleteTarget.kind === 'clear_logs') {
              await onDeleteTelegramLog?.({clearAll: true});
            } else if (deleteTarget.kind === 'log' && deleteTarget.id) {
              await onDeleteTelegramLog?.({logId: deleteTarget.id});
            }
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
