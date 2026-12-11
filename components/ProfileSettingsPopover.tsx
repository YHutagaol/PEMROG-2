'use client';

import React, {useState} from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  LogOut,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  GRADIENT_ABLE_AVATARS,
  GRADIENT_ABLE_HEADER_PRESETS,
  getMemberAvatarUrl,
} from '@/lib/class-logic';
import type {ClassMember, ClassStateData} from '@/lib/types';

interface ProfileSettingsPopoverProps {
  member: ClassMember;
  headerGradientCss: string;
  headerPresetId: string;
  onSelectHeaderPreset: (id: string) => void;
  onSaveProfile: (params: {
    name: string;
    avatarUrl?: string;
    newPassword?: string;
    nim?: string;
    telegramChatId?: string;
    telegramUsername?: string;
  }) => Promise<void>;
  onDataSynced?: (data: ClassStateData) => void;
  onLogout: () => Promise<void>;
}

export function ProfileSettingsPopover({
  member,
  headerGradientCss,
  headerPresetId,
  onSelectHeaderPreset,
  onSaveProfile,
  onDataSynced,
  onLogout,
}: ProfileSettingsPopoverProps) {
  const isPengurus = member.role === 'pengurus';

  const [name, setName] = useState(member.name);
  const [nim, setNim] = useState(member.nim);
  const [avatarUrl, setAvatarUrl] = useState(member.avatarUrl || '');
  const [telegramChatId, setTelegramChatId] = useState(
    member.telegramChatId || ''
  );
  const [telegramUsername, setTelegramUsername] = useState(
    member.telegramUsername === '-' ? '' : member.telegramUsername
  );
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tgBusy, setTgBusy] = useState(false);
  const [tgMessage, setTgMessage] = useState('');
  const [tgLinkOpened, setTgLinkOpened] = useState(false);

  const handleOpenTelegramVerify = async () => {
    setTgBusy(true);
    setTgMessage('');
    try {
      const res = await fetch('/api/class-data', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'GET_TELEGRAM_VERIFY_LINK'}),
      });
      const json = await res.json();
      if (!res.ok) {
        setTgMessage(json?.error || 'Gagal membuat tautan verifikasi.');
        return;
      }
      if (!json.verifyUrl) {
        setTgMessage(
          'Username bot Telegram belum diatur oleh Pengurus di menu Broadcast Telegram.'
        );
        return;
      }
      window.open(json.verifyUrl, '_blank', 'noopener,noreferrer');
      setTgLinkOpened(true);
      setTgMessage(
        'Klik tombol START di Telegram, lalu tekan "Cek Verifikasi" di bawah.'
      );
    } catch {
      setTgMessage('Gagal menghubungi server.');
    } finally {
      setTgBusy(false);
    }
  };

  const handleCheckTelegramVerify = async () => {
    setTgBusy(true);
    setTgMessage('');
    try {
      const res = await fetch('/api/class-data', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'VERIFY_MY_TELEGRAM'}),
      });
      const json = await res.json();
      if (!res.ok) {
        setTgMessage(json?.error || 'Gagal memeriksa verifikasi.');
        return;
      }
      if (json.verified && json.data) {
        setTelegramChatId(json.telegramChatId || '');
        setTgLinkOpened(false);
        setTgMessage('Berhasil! Akun Telegram Anda sudah terhubung.');
        onDataSynced?.(json.data);
      } else {
        setTgMessage(
          json.message ||
            'Belum terdeteksi. Pastikan Anda sudah menekan START di bot Telegram.'
        );
      }
    } catch {
      setTgMessage('Gagal menghubungi server.');
    } finally {
      setTgBusy(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setError('Ukuran foto maksimal 500 KB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (newPassword && newPassword.length < 4) {
      setError('Password baru minimal 4 karakter.');
      return;
    }
    if (
      isPengurus &&
      telegramUsername.trim() &&
      !telegramUsername.trim().startsWith('@')
    ) {
      setError('Username Telegram wajib diawali @ (contoh: @username).');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        avatarUrl,
        newPassword: newPassword || undefined,
        ...(isPengurus
          ? {
              nim: nim.trim(),
              telegramChatId: telegramChatId.trim(),
              telegramUsername: telegramUsername.trim(),
            }
          : {}),
      });
      setNewPassword('');
    } finally {
      setSaving(false);
    }
  };

  const previewAvatar = getMemberAvatarUrl(member.id, avatarUrl);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start text-slate-900">
      {/* Header & Pengaturan Profil Card */}
      <div className="lg:col-span-7 pc-card overflow-hidden">
        <div
          style={{background: headerGradientCss}}
          className="p-5 text-white flex items-center gap-3.5"
        >
          <img
            src={previewAvatar}
            alt={member.name}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-full object-cover border-2 border-white/90 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[11px] text-white/85 font-medium truncate">
              {member.jabatan}
            </div>
            <div className="text-sm font-bold text-white truncate">
              {member.name}
            </div>
            <div className="text-[11px] font-mono text-white/90 tabular-nums">
              {member.nim}
            </div>
          </div>
        </div>

        {/* Pengaturan Profil Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#29344a] flex items-center gap-1.5">
              {isPengurus ? (
                <ShieldCheck className="w-3.5 h-3.5 text-[#4099ff]" />
              ) : (
                <User className="w-3.5 h-3.5 text-[#4099ff]" />
              )}
              Pengaturan Profil
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                isPengurus
                  ? 'bg-blue-50 text-[#4099ff]'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isPengurus ? 'Pengurus' : 'Anggota'}
            </span>
          </div>

          {error && (
            <p className="text-[11px] text-rose-600 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5">
              {error}
            </p>
          )}

          {/* Foto Profil Picker */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
              <span>Foto Profil</span>
              <label className="inline-flex items-center gap-1 text-[#4099ff] hover:underline cursor-pointer">
                <Camera className="w-3 h-3" />
                <span>Upload Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              {GRADIENT_ABLE_AVATARS.slice(0, 6).map((av) => {
                const isSelected = previewAvatar === av;
                return (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatarUrl(av)}
                    className={`relative w-7 h-7 rounded-full overflow-hidden border cursor-pointer transition-transform ${
                      isSelected
                        ? 'ring-2 ring-[#4099ff] scale-105 border-white'
                        : 'border-slate-200 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={av}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                    {isSelected && (
                      <span className="absolute inset-0 bg-[#4099ff]/25 flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) =>
                setName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))
              }
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
            />
          </div>

          {isPengurus ? (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  NIM
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={nim}
                  onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    ID Chat Telegram
                  </label>
                  <input
                    type="text"
                    value={telegramChatId}
                    onChange={(e) => setTelegramChatId(e.target.value)}
                    placeholder="5001418086"
                    className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    @Telegram
                  </label>
                  <input
                    type="text"
                    value={telegramUsername}
                    onChange={(e) =>
                      setTelegramUsername(e.target.value.replace(/\s+/g, ''))
                    }
                    placeholder="@username"
                    className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-md bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 text-[11px] text-slate-600 flex items-center justify-between">
              <span>Notif Bot Telegram:</span>
              <span
                className={
                  member.telegramChatId
                    ? 'font-semibold text-[#1aa88a]'
                    : 'text-slate-400'
                }
              >
                {member.telegramChatId ? 'Terverifikasi ✓' : 'Belum diatur pengurus'}
              </span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Password Baru (Opsional)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Kosongkan jika tidak diubah"
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#4099ff] hover:bg-[#2b87f3] rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>
      </div>

      {/* Right Column: Verifikasi Bot Telegram + Tema & Logout */}
      <div className="lg:col-span-5 space-y-4">
      {/* Verifikasi Bot Telegram Card */}
      <div className="pc-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#29344a]">
            <Send className="w-3.5 h-3.5 text-[#0088cc]" />
            Notifikasi Bot Telegram
          </span>
          {member.telegramChatId ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              Terhubung
            </span>
          ) : (
            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              Belum Terhubung
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          {member.telegramChatId
            ? `Chat ID tersimpan (${member.telegramChatId}). Anda akan menerima japri otomatis saat ada tugas atau pesan baru.`
            : 'Hubungkan Telegram agar bot bisa mengirim pengingat tugas & info kelas langsung ke chat Anda.'}
        </p>

        {tgMessage && (
          <p className="text-[11px] text-sky-700 bg-sky-50 border border-sky-100 rounded px-2 py-1.5 leading-snug">
            {tgMessage}
          </p>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={tgBusy}
            onClick={() => void handleOpenTelegramVerify()}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            <ExternalLink className="w-3 h-3" />
            {member.telegramChatId ? 'Hubungkan Ulang' : 'Hubungkan Telegram'}
          </button>

          {(!member.telegramChatId || tgLinkOpened) && (
            <button
              type="button"
              disabled={tgBusy}
              onClick={() => void handleCheckTelegramVerify()}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#0088cc] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${tgBusy ? 'animate-spin' : ''}`} />
              Cek Verifikasi
            </button>
          )}
        </div>
      </div>

      {/* Theme & Logout Card */}
      <div className="pc-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {GRADIENT_ABLE_HEADER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectHeaderPreset(preset.id)}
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

        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
      </div>
    </div>
  );
}
