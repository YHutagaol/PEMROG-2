'use client';

import React, {useState} from 'react';
import {
  User,
  UserCheck,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import type {ClassStateData, ClassMember} from '@/lib/types';
import {usePageTransition} from './TransitionProvider';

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
  const {triggerTransition} = usePageTransition();

  // Lupa Password via OTP Telegram state
  const [forgotStep, setForgotStep] = useState<
    'idle' | 'request' | 'verify' | 'new_password'
  >('idle');
  const [forgotNim, setForgotNim] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotNim.trim()) {
      setError('Masukkan NIM Anda terlebih dahulu.');
      return;
    }
    setError('');
    setHelpInfo('');
    setForgotBusy(true);
    try {
      const res = await fetch('/api/class-data', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          action: 'REQUEST_PASSWORD_OTP',
          nim: forgotNim.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || 'Gagal mengirim kode OTP.');
        return;
      }
      setChallengeToken(json.challengeToken || '');
      setForgotStep('verify');
      setHelpInfo(
        `Kode OTP 6 digit telah dikirim ke Telegram (${json.memberName || forgotNim}). Berlaku 5 menit.`
      );
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setForgotBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.length !== 6) {
      setError('Masukkan 6 digit kode OTP dari Telegram.');
      return;
    }
    setError('');
    setForgotBusy(true);
    try {
      const res = await fetch('/api/class-data', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          action: 'VERIFY_PASSWORD_OTP',
          challengeToken,
          otp: otpInput,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.verified || !json?.resetToken) {
        setError(json?.error || 'Kode OTP salah atau kedaluwarsa.');
        return;
      }
      setResetToken(json.resetToken);
      setForgotStep('new_password');
      setHelpInfo('OTP terverifikasi! Silakan buat password baru Anda.');
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setForgotBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 4) {
      setError('Password baru minimal 4 karakter.');
      return;
    }
    if (newPass !== confirmPass) {
      setError('Konfirmasi password baru tidak cocok.');
      return;
    }
    setError('');
    setForgotBusy(true);
    try {
      const res = await fetch('/api/class-data', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          action: 'RESET_PASSWORD_WITH_OTP',
          resetToken,
          newPassword: newPass,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || 'Gagal menyimpan password baru.');
        return;
      }
      setNim(forgotNim);
      setPassword('');
      setForgotStep('idle');
      setOtpInput('');
      setNewPass('');
      setConfirmPass('');
      setHelpInfo(
        'Password berhasil diperbarui! Silakan login menggunakan password baru Anda.'
      );
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setForgotBusy(false);
    }
  };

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
      triggerTransition({
        onMidpoint: () =>
          onAuthSuccess({currentUser: json.currentUser, data: json.data}),
      });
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
    if (
      telegramUsername.trim() &&
      !telegramUsername.trim().startsWith('@')
    ) {
      setError('Username Telegram wajib diawali @ (contoh: @username).');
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
      triggerTransition({
        onMidpoint: () =>
          onAuthSuccess({currentUser: json.currentUser, data: json.data}),
      });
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
        <img
          src="/LOGO_JK_WHITE.png"
          alt="Logo JalurKelas"
          className="w-10 h-10 object-contain shrink-0 drop-shadow-sm"
        />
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
                inputMode="numeric"
                value={nim}
                onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
                placeholder="NIM * (contoh: 211011400001)"
                className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-5 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
              />

              <input
                type="text"
                value={name}
                onChange={(e) =>
                  setName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))
                }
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
                  onChange={(e) =>
                    setTelegramUsername(e.target.value.replace(/\s+/g, ''))
                  }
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
          ) : forgotStep !== 'idle' ? (
            <div className="space-y-4">
              {forgotStep === 'request' && (
                <form onSubmit={handleRequestOtp} className="space-y-4">
                  <div className="text-xs text-slate-600 text-center">
                    Masukkan NIM Anda untuk menerima kode OTP 6 digit melalui
                    Bot Telegram.
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={forgotNim}
                      onChange={(e) =>
                        setForgotNim(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="Masukkan NIM Anda"
                      className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm pl-5 pr-11 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                    />
                    <User className="w-4 h-4 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <div className="flex justify-center">
                    <button
                      type="submit"
                      disabled={forgotBusy}
                      className="min-w-[200px] px-8 h-11 inline-flex items-center justify-center rounded-full border border-white/60 text-white font-semibold text-xs tracking-wider uppercase shadow-[0_10px_25px_-5px_rgba(56,189,248,0.55)] hover:brightness-105 transition-all disabled:opacity-60 cursor-pointer"
                      style={{
                        background:
                          'linear-gradient(90deg, #3B82F6 0%, #38BDF8 100%)',
                      }}
                    >
                      {forgotBusy ? 'Mengirim OTP...' : 'Kirim Kode OTP'}
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 'verify' && (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) =>
                      setOtpInput(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="Masukkan 6 digit kode OTP"
                    className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-5 text-center font-mono tracking-[0.35em] text-base font-bold text-slate-800 placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                  />
                  <div className="flex justify-center">
                    <button
                      type="submit"
                      disabled={forgotBusy}
                      className="min-w-[200px] px-8 h-11 inline-flex items-center justify-center rounded-full border border-white/60 text-white font-semibold text-xs tracking-wider uppercase shadow-[0_10px_25px_-5px_rgba(56,189,248,0.55)] hover:brightness-105 transition-all disabled:opacity-60 cursor-pointer"
                      style={{
                        background:
                          'linear-gradient(90deg, #3B82F6 0%, #38BDF8 100%)',
                      }}
                    >
                      {forgotBusy ? 'Memverifikasi...' : 'Verifikasi OTP'}
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 'new_password' && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <input
                    type="password"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Password Baru (min. 4 karakter)"
                    className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-5 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                  />
                  <input
                    type="password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Ulangi Password Baru"
                    className="w-full h-11 rounded-full border border-white/85 bg-white/80 backdrop-blur-sm px-5 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-300/25 transition"
                  />
                  <div className="flex justify-center">
                    <button
                      type="submit"
                      disabled={forgotBusy}
                      className="min-w-[200px] px-8 h-11 inline-flex items-center justify-center rounded-full border border-white/60 text-white font-semibold text-xs tracking-wider uppercase shadow-[0_10px_25px_-5px_rgba(56,189,248,0.55)] hover:brightness-105 transition-all disabled:opacity-60 cursor-pointer"
                      style={{
                        background:
                          'linear-gradient(90deg, #3B82F6 0%, #38BDF8 100%)',
                      }}
                    >
                      {forgotBusy ? 'Menyimpan...' : 'Simpan Password Baru'}
                    </button>
                  </div>
                </form>
              )}

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep('idle');
                    setError('');
                    setHelpInfo('');
                  }}
                  className="text-xs font-semibold text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
                >
                  ← Kembali ke Login
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={nim}
                  onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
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
                  onClick={() => {
                    setError('');
                    setHelpInfo('');
                    setForgotNim(nim);
                    setForgotStep('request');
                  }}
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
