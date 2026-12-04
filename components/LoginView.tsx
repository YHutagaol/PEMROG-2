'use client';

import React, {useState} from 'react';
import {
  Lock,
  UserCheck,
  ShieldCheck,
  GraduationCap,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import type {ClassStateData, ClassMember} from '@/lib/types';

interface LoginViewProps {
  classNameLabel: string;
  needsSetup: boolean;
  onAuthSuccess: (payload: {
    currentUser: ClassMember;
    data: ClassStateData;
  }) => void;
}

export function LoginView({
  classNameLabel,
  needsSetup,
  onAuthSuccess,
}: LoginViewProps) {
  const [nim, setNim] = useState('');
  const [password, setPassword] = useState('');

  // First-time Ketua Kelas setup fields
  const [name, setName] = useState('');
  const [jabatan, setJabatan] = useState('Ketua Kelas');
  const [telegramUsername, setTelegramUsername] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nim.trim() || !password) {
      setError('NIM dan Password wajib diisi.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/class-data', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          action: 'LOGIN',
          nim: nim.trim(),
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.currentUser || !json?.data) {
        setError(json?.error || 'Gagal login. Periksa NIM dan Password Anda.');
        return;
      }
      onAuthSuccess({currentUser: json.currentUser, data: json.data});
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nim.trim() || !name.trim() || password.length < 4) {
      setError(
        'NIM, Nama Lengkap, dan Password (minimal 4 karakter) wajib diisi.'
      );
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/class-data', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          action: 'SETUP_FIRST_PENGURUS',
          nim: nim.trim(),
          name: name.trim(),
          password,
          jabatan: jabatan.trim() || 'Ketua Kelas',
          telegramUsername: telegramUsername.trim(),
          telegramChatId: telegramChatId.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.currentUser || !json?.data) {
        setError(json?.error || 'Gagal membuat akun pengurus pertama.');
        return;
      }
      onAuthSuccess({currentUser: json.currentUser, data: json.data});
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7fb] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 overflow-hidden">
          <div
            style={{
              background: 'linear-gradient(135deg, #4099ff 0%, #6e7ff3 100%)',
            }}
            className="px-6 py-6 text-white"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Portal Akademik Kelas
                </p>
                <h1 className="text-xl font-bold tracking-tight">
                  Kelas {classNameLabel}
                </h1>
              </div>
            </div>
            <p className="text-xs text-white/90 leading-relaxed">
              {needsSetup
                ? 'Database kelas masih kosong. Daftarkan akun Ketua Kelas (Pengurus) pertama untuk mulai mengelola data kelas.'
                : 'Masuk menggunakan NIM dan Password yang telah didaftarkan oleh Pengurus Kelas.'}
            </p>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {needsSetup ? (
              <form onSubmit={handleSetup} className="space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#4099ff] bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Aktivasi Akun Ketua Kelas (Role: Pengurus)</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29344a] mb-1">
                    NIM *
                  </label>
                  <input
                    type="text"
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="Contoh: 211011400001"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29344a] mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29344a] mb-1">
                      Jabatan
                    </label>
                    <input
                      type="text"
                      value={jabatan}
                      onChange={(e) => setJabatan(e.target.value)}
                      placeholder="Ketua Kelas"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29344a] mb-1">
                      Username Telegram
                    </label>
                    <input
                      type="text"
                      value={telegramUsername}
                      onChange={(e) => setTelegramUsername(e.target.value)}
                      placeholder="@username"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29344a] mb-1">
                    Chat ID Telegram (Opsional)
                  </label>
                  <input
                    type="text"
                    value={telegramChatId}
                    onChange={(e) => setTelegramChatId(e.target.value)}
                    placeholder="Untuk notifikasi personal (opsional)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29344a] mb-1">
                    Password Login *
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 4 karakter"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#4099ff] hover:bg-[#2b87f3] text-white font-semibold text-sm py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  {submitting
                    ? 'Menyimpan...'
                    : 'Buat Akun Ketua Kelas & Masuk'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29344a] mb-1.5">
                    NIM Mahasiswa
                  </label>
                  <input
                    type="text"
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="Masukkan NIM Anda"
                    autoComplete="username"
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29344a] mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#4099ff] hover:bg-[#2b87f3] text-white font-semibold text-sm py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  {submitting ? 'Memverifikasi...' : 'Masuk ke Kelas 07TPLP017'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-[11px] text-[#7a869a] text-center pt-1">
                  Belum punya akun? Hubungi Ketua Kelas / Pengurus untuk
                  mendaftarkan NIM Anda.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
