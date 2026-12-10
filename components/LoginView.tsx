'use client';

import React, {useState} from 'react';
import {
  User,
  UserCheck,
  ShieldCheck,
  GraduationCap,
  AlertCircle,
  Eye,
  EyeOff,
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
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [helpInfo, setHelpInfo] = useState('');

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
    <div
      className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center px-4 py-20 sm:px-6"
      style={{
        fontFamily: 'var(--font-sans), sans-serif',
        background:
          'linear-gradient(135deg, #6EB5FF 0%, #A5D8FF 32%, #DDF0FF 65%, #FFFFFF 100%)',
      }}
    >
      {/* Subtle ambient glow orbs behind the glass card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-400/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-80px] right-[-60px] w-[420px] h-[420px] rounded-full bg-white/80 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[340px] rounded-full bg-sky-300/30 blur-3xl"
      />

      {/* Top-Left Brand Logo matching reference */}
      <div className="absolute top-6 left-6 sm:top-8 sm:left-10 z-20 flex items-center gap-2.5 text-white drop-shadow-sm">
        <div className="w-9 h-9 rounded-xl bg-white/25 border border-white/50 backdrop-blur-md flex items-center justify-center">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        <span
          className="text-base sm:text-lg font-bold tracking-wide"
          style={{fontFamily: 'var(--font-display), sans-serif'}}
        >
          JalurKelas
        </span>
      </div>

      {/* Centered Two-Panel Glassmorphic Card */}
      <div className="relative z-10 w-full max-w-[860px] flex flex-col lg:flex-row items-stretch">
        {/* Left Translucent Welcome Panel */}
        <div
          className="relative w-full lg:w-[48%] rounded-t-[28px] lg:rounded-[28px] lg:rounded-r-none px-8 py-10 sm:px-10 sm:py-12 lg:pr-14 flex flex-col items-center justify-center text-center text-white border border-white/55 backdrop-blur-xl shadow-[0_20px_50px_rgba(14,116,144,0.28)]"
          style={{
            background:
              'linear-gradient(135deg, rgba(3, 105, 161, 0.88) 0%, rgba(2, 132, 199, 0.84) 52%, rgba(14, 165, 233, 0.78) 100%)',
          }}
        >
          <h1
            className="text-3xl sm:text-[34px] font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(12,74,110,0.35)] mb-3"
            style={{fontFamily: 'var(--font-display), sans-serif'}}
          >
            {needsSetup ? 'Selamat Datang!' : 'Welcome Back!'}
          </h1>
          <p className="text-xs sm:text-[13px] font-medium text-white leading-relaxed max-w-[260px] drop-shadow-[0_1px_6px_rgba(12,74,110,0.35)]">
            {needsSetup
              ? 'Database kelas masih kosong. Daftarkan akun Ketua Kelas (Pengurus) pertama untuk mulai mengelola kelas di JalurKelas.'
              : `Satu wadah untuk informasi, tugas, dan diskusi kelas ${classNameLabel}. Silakan masuk menggunakan NIM dan Password Anda.`}
          </p>
        </div>

        {/* Right Overlapping Frosted Glass Login Panel */}
        <div
          className="relative z-10 w-full lg:w-[56%] lg:-ml-6 rounded-b-[28px] lg:rounded-[28px] px-7 py-9 sm:px-11 sm:py-11 border border-white/75 backdrop-blur-2xl shadow-[0_24px_60px_rgba(14,116,144,0.16)] flex flex-col justify-center"
          style={{
            background:
              'linear-gradient(145deg, rgba(255, 255, 255, 0.62) 0%, rgba(224, 242, 254, 0.48) 55%, rgba(255, 255, 255, 0.72) 100%)',
          }}
        >
          <div className="text-center mb-6">
            <h2
              className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900"
              style={{fontFamily: 'var(--font-display), sans-serif'}}
            >
              {needsSetup ? 'Aktivasi Pengurus' : 'Login'}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-600 mt-1">
              {needsSetup
                ? 'Lengkapi detail akun Ketua Kelas pertama'
                : `Masuk ke JalurKelas · ${classNameLabel}`}
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl bg-rose-50/90 backdrop-blur-sm border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {helpInfo && !error && (
            <div className="mb-4 rounded-2xl bg-sky-50/90 backdrop-blur-sm border border-sky-200 px-4 py-2.5 text-xs text-sky-800 text-center">
              {helpInfo}
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleSetup} className="space-y-3.5">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-sky-700 bg-white/70 border border-white/80 rounded-full px-4 py-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Aktivasi Akun Ketua Kelas (Pengurus)</span>
              </div>

              <input
                type="text"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                placeholder="NIM * (contoh: 211011400001)"
                className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-5 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
              />

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Lengkap *"
                className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-5 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
              />

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                  placeholder="Jabatan"
                  className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-4 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                />
                <input
                  type="text"
                  value={telegramUsername}
                  onChange={(e) => setTelegramUsername(e.target.value)}
                  placeholder="@telegram"
                  className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-4 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                />
              </div>

              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="Chat ID Telegram (Opsional)"
                className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-5 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
              />

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password Login * (min. 4 karakter)"
                  className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm pl-5 pr-12 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="pt-1 flex justify-center">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-w-[200px] px-8 h-11 inline-flex items-center justify-center gap-2 rounded-full border border-white/60 text-white font-semibold text-xs tracking-wider uppercase shadow-[0_10px_25px_-5px_rgba(56,189,248,0.5)] hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                  style={{
                    background:
                      'linear-gradient(90deg, #3B82F6 0%, #38BDF8 100%)',
                  }}
                >
                  <UserCheck className="w-4 h-4" />
                  {submitting ? 'Menyimpan...' : 'Buat Akun & Masuk'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="NIM Mahasiswa"
                  autoComplete="username"
                  className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm pl-5 pr-11 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                />
                <User className="w-4 h-4 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm pl-5 pr-11 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between px-2 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-400 accent-sky-500 cursor-pointer"
                  />
                  <span>Ingat saya</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setHelpInfo((prev) =>
                      prev
                        ? ''
                        : 'Lupa password? Hubungi Ketua Kelas atau Pengurus untuk mereset password NIM Anda.'
                    )
                  }
                  className="font-medium text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
                >
                  Lupa password?
                </button>
              </div>

              <div className="pt-2 flex justify-center">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-w-[170px] px-10 h-11 inline-flex items-center justify-center rounded-full border border-white/60 text-white font-semibold text-xs tracking-wider uppercase shadow-[0_10px_25px_-5px_rgba(56,189,248,0.55)] hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                  style={{
                    background:
                      'linear-gradient(90deg, #3B82F6 0%, #38BDF8 100%)',
                  }}
                >
                  {submitting ? 'Memverifikasi...' : 'Sign In'}
                </button>
              </div>

              <p className="text-xs text-slate-600 text-center pt-2">
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() =>
                    setHelpInfo((prev) =>
                      prev
                        ? ''
                        : 'Hubungi Ketua Kelas atau Pengurus untuk mendaftarkan NIM dan Password Anda.'
                    )
                  }
                  className="font-semibold text-slate-900 hover:text-sky-700 transition-colors cursor-pointer"
                >
                  Hubungi Pengurus
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
