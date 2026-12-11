'use client';

import React, {useState} from 'react';
import {
  Search,
  UserPlus,
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  Pencil,
  Trash2,
  AlertTriangle,
  X,
  BookOpen,
} from 'lucide-react';
import {
  canManageClass,
  getAvailablePengurusPositions,
  getMemberAvatarUrl,
} from '@/lib/class-logic';
import {ConfirmDeleteModal} from './ConfirmDeleteModal';
import {TimeStepperInput} from './TimeStepperInput';
import type {
  AttendanceSession,
  AttendanceStatus,
  ClassMember,
  CourseSchedule,
  Lecturer,
  RoleType,
  WeeklyTask,
} from '@/lib/types';

interface DirectoryScheduleViewProps {
  members: ClassMember[];
  lecturers: Lecturer[];
  schedules: CourseSchedule[];
  tasks: WeeklyTask[];
  attendanceSessions: AttendanceSession[];
  activeMember: ClassMember;
  onAddMember: (params: {
    nim: string;
    name: string;
    password: string;
    role: RoleType;
    jabatan: string;
    telegramUsername: string;
    telegramChatId?: string;
    email: string;
    phone: string;
  }) => Promise<void>;
  onUpdateMemberRole?: (params: {
    memberId: string;
    role: RoleType;
  }) => Promise<void>;
  onDeleteMember?: (memberId: string) => Promise<void>;
  onUpdateMember?: (params: {
    memberId: string;
    nim: string;
    name: string;
    role: RoleType;
    jabatan: string;
    telegramUsername: string;
    telegramChatId?: string;
    newPassword?: string;
  }) => Promise<void>;
  onAddLecturer: (params: {
    nidn: string;
    name: string;
    courses: string;
    email: string;
    phone: string;
    officeRoom: string;
    consultationHours: string;
  }) => Promise<void>;
  onUpdateLecturer?: (params: {
    lecturerId: string;
    nidn: string;
    name: string;
    courses: string;
    officeRoom: string;
  }) => Promise<void>;
  onDeleteLecturer?: (lecturerId: string) => Promise<void>;
  onAddSchedule: (params: {
    courseCode: string;
    courseName: string;
    lecturerId: string;
    dayOfWeek: CourseSchedule['dayOfWeek'];
    startTime: string;
    endTime: string;
    room: string;
    sks: number;
  }) => Promise<void>;
  onUpdateSchedule?: (params: {
    scheduleId: string;
    courseName: string;
    lecturerId: string;
    dayOfWeek: CourseSchedule['dayOfWeek'];
    startTime: string;
    endTime: string;
    room: string;
    sks: number;
  }) => Promise<void>;
  onDeleteSchedule?: (scheduleId: string) => Promise<void>;
  onSubmitAttendance: (params: {
    sessionId: string;
    status: AttendanceStatus;
    note?: string;
  }) => Promise<void>;
}

export function DirectoryScheduleView({
  members,
  lecturers,
  schedules,
  tasks,
  attendanceSessions,
  activeMember,
  onAddMember,
  onUpdateMemberRole,
  onDeleteMember,
  onUpdateMember,
  onAddLecturer,
  onUpdateLecturer,
  onDeleteLecturer,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onSubmitAttendance,
}: DirectoryScheduleViewProps) {
  const [subTab, setSubTab] = useState<'mahasiswa' | 'dosen' | 'jadwal'>(
    'mahasiswa'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [mNim, setMNim] = useState('');
  const [mName, setMName] = useState('');
  const [mPassword, setMPassword] = useState('');
  const [mRole, setMRole] = useState<RoleType>('anggota');
  const [mJabatan, setMJabatan] = useState('Anggota Kelas');
  const [mTelegram, setMTelegram] = useState('');
  const [mTelegramChatId, setMTelegramChatId] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [formError, setFormError] = useState('');

  const [editingMember, setEditingMember] = useState<ClassMember | null>(null);
  const [eNim, setENim] = useState('');
  const [eName, setEName] = useState('');
  const [eRole, setERole] = useState<RoleType>('anggota');
  const [eJabatan, setEJabatan] = useState('');
  const [eTelegram, setETelegram] = useState('');
  const [eTelegramChatId, setETelegramChatId] = useState('');
  const [ePassword, setEPassword] = useState('');

  const [isAddLecturerOpen, setIsAddLecturerOpen] = useState(false);
  const [lNidn, setLNidn] = useState('');
  const [lName, setLName] = useState('');
  const [lCourses, setLCourses] = useState('');
  const [lEmail, setLEmail] = useState('');
  const [lPhone, setLPhone] = useState('');
  const [lRoom, setLRoom] = useState('');
  const [lHours, setLHours] = useState('');

  const [editingLecturer, setEditingLecturer] = useState<Lecturer | null>(null);
  const [elNidn, setElNidn] = useState('');
  const [elName, setElName] = useState('');
  const [elCourses, setElCourses] = useState('');
  const [elRoom, setElRoom] = useState('');

  const [isAddScheduleOpen, setIsAddScheduleOpen] = useState(false);
  const [sCode, setSCode] = useState('');
  const [sName, setSName] = useState('');
  const [sLecturerId, setSLecturerId] = useState(lecturers[0]?.id || '');
  const [sDay, setSDay] = useState<CourseSchedule['dayOfWeek']>('Senin');
  const [sStart, setSStart] = useState('08:00');
  const [sEnd, setSEnd] = useState('10:30');
  const [sRoom, setSRoom] = useState('');
  const [sSks, setSSks] = useState(3);

  const [editingSchedule, setEditingSchedule] = useState<CourseSchedule | null>(
    null
  );
  const [esName, setEsName] = useState('');
  const [esLecturerId, setEsLecturerId] = useState('');
  const [esDay, setEsDay] = useState<CourseSchedule['dayOfWeek']>('Senin');
  const [esStart, setEsStart] = useState('08:00');
  const [esEnd, setEsEnd] = useState('10:30');
  const [esRoom, setEsRoom] = useState('');
  const [esSks, setEsSks] = useState(3);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'member' | 'lecturer' | 'schedule';
    id: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isManager = canManageClass(activeMember.role);
  const addPengurusOptions = getAvailablePengurusPositions(members);
  const hasOpenPengurusSlot = addPengurusOptions.some((o) => !o.disabled);
  const editPengurusOptions = getAvailablePengurusPositions(
    members,
    editingMember?.id
  );
  const hasOpenEditPengurusSlot = editPengurusOptions.some(
    (o) => !o.disabled
  );

  const filteredMembers = members.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.nim.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.jabatan.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mNim.trim() || !mName.trim() || mPassword.length < 4) {
      setFormError(
        'NIM, Nama Lengkap, dan Password (minimal 4 karakter) wajib diisi.'
      );
      return;
    }
    if (mTelegram.trim() && !mTelegram.trim().startsWith('@')) {
      setFormError(
        'Username Telegram wajib diawali @ (contoh: @username).'
      );
      return;
    }
    setFormError('');
    await onAddMember({
      nim: mNim,
      name: mName,
      password: mPassword,
      role: mRole,
      jabatan: mJabatan,
      telegramUsername: mTelegram,
      telegramChatId: mTelegramChatId.trim() || undefined,
      email: mEmail,
      phone: mPhone,
    });
    setMNim('');
    setMName('');
    setMPassword('');
    setMRole('anggota');
    setMJabatan('Anggota Kelas');
    setMTelegram('');
    setMTelegramChatId('');
    setMEmail('');
    setMPhone('');
    setIsAddMemberOpen(false);
  };

  const handleAddLecturerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lNidn.trim() || !lName.trim()) {
      setFormError('NIDN dan Nama Dosen wajib diisi.');
      return;
    }
    setFormError('');
    await onAddLecturer({
      nidn: lNidn,
      name: lName,
      courses: lCourses,
      email: lEmail,
      phone: lPhone,
      officeRoom: lRoom,
      consultationHours: lHours,
    });
    setLNidn('');
    setLName('');
    setLCourses('');
    setIsAddLecturerOpen(false);
  };

  const handleAddScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim() || !sRoom.trim()) {
      setFormError('Nama Mata Kuliah dan Ruangan wajib diisi.');
      return;
    }
    setFormError('');
    const resolvedLecturerId = lecturers.some((l) => l.id === sLecturerId)
      ? sLecturerId
      : lecturers[0]?.id || '';
    await onAddSchedule({
      courseCode: '-',
      courseName: sName,
      lecturerId: resolvedLecturerId,
      dayOfWeek: sDay,
      startTime: sStart,
      endTime: sEnd,
      room: sRoom,
      sks: sSks,
    });
    setSCode('');
    setSName('');
    setSRoom('');
    setIsAddScheduleOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Single-Row Toolbar */}
      <div className="pc-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex items-center gap-1 p-1 bg-[#f6f7fb] rounded-md border border-slate-200"
          role="tablist"
          aria-label="Sub-bagian direktori dan jadwal"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'mahasiswa'}
            onClick={() => setSubTab('mahasiswa')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'mahasiswa'
                ? 'bg-[#4099ff] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mahasiswa ({members.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'dosen'}
            onClick={() => setSubTab('dosen')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'dosen'
                ? 'bg-[#4099ff] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dosen ({lecturers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'jadwal'}
            onClick={() => setSubTab('jadwal')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'jadwal'
                ? 'bg-[#4099ff] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Jadwal & Absensi ({schedules.length})
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {subTab === 'mahasiswa' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Cari mahasiswa"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari NIM atau Nama..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#f6f7fb] border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                />
              </div>
              {isManager && (
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setIsAddMemberOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md cursor-pointer shadow-xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Tambah
                </button>
              )}
            </>
          )}

          {subTab === 'dosen' && isManager && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setIsAddLecturerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md cursor-pointer shadow-xs"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Tambah Dosen
            </button>
          )}

          {subTab === 'jadwal' && isManager && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setSLecturerId(lecturers[0]?.id || '');
                setIsAddScheduleOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md cursor-pointer shadow-xs"
            >
              <Calendar className="w-3.5 h-3.5" />
              Tambah Jadwal
            </button>
          )}
        </div>
      </div>

      {/* SUBTAB 1: MAHASISWA */}
      {subTab === 'mahasiswa' && (
        <div className="pc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#f6f7fb] text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">NIM</th>
                  <th className="py-3 px-4">Mahasiswa</th>
                  <th className="py-3 px-4">Role & Jabatan</th>
                  <th className="py-3 px-4">Telegram</th>
                  <th className="py-3 px-4 text-right">Tugas Selesai</th>
                  {isManager && <th className="py-3 px-4 text-right">Kelola</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredMembers.map((member) => {
                  const completedCount = tasks.filter((t) =>
                    t.completions.some((c) => c.memberId === member.id)
                  ).length;

                  return (
                    <tr
                      key={member.id}
                      className="hover:bg-[#f6f7fb]/80 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-[#29344a]">
                        {member.nim}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={getMemberAvatarUrl(member.id, member.avatarUrl)}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                          <span className="font-semibold text-[#29344a]">
                            {member.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={
                            member.role === 'pengurus'
                              ? 'font-semibold text-[#4099ff]'
                              : 'text-slate-500'
                          }
                        >
                          {member.jabatan}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[#4099ff]">
                        <div>{member.telegramUsername}</div>
                        {member.telegramChatId ? (
                          <span className="inline-block text-[10px] font-sans font-semibold text-[#1aa88a]">
                            ✓ ID: {member.telegramChatId}
                          </span>
                        ) : (
                          <span className="inline-block text-[10px] font-sans text-slate-400">
                            Belum ada ID Chat
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#29344a]">
                        {completedCount}/{tasks.length}
                      </td>
                      {isManager && (
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {onUpdateMember && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormError('');
                                  setEditingMember(member);
                                  setENim(member.nim);
                                  setEName(member.name);
                                  setERole(member.role);
                                  setEJabatan(member.jabatan);
                                  setETelegram(
                                    member.telegramUsername === '-'
                                      ? ''
                                      : member.telegramUsername
                                  );
                                  setETelegramChatId(
                                    member.telegramChatId || ''
                                  );
                                  setEPassword('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200/70 transition-all cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                Edit
                              </button>
                            )}
                            {member.id !== activeMember.id && (
                              <>
                                {onUpdateMemberRole && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onUpdateMemberRole({
                                        memberId: member.id,
                                        role:
                                          member.role === 'pengurus'
                                            ? 'anggota'
                                            : 'pengurus',
                                      })
                                    }
                                    className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-100 hover:bg-blue-50 text-[#29344a] hover:text-[#4099ff] border border-slate-200/70 transition-all cursor-pointer"
                                  >
                                    {member.role === 'pengurus'
                                      ? 'Jadikan Anggota'
                                      : 'Jadikan Pengurus'}
                                  </button>
                                )}
                                {onDeleteMember && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteTarget({
                                        type: 'member',
                                        id: member.id,
                                        title: member.name,
                                        subtitle: `NIM ${member.nim} · ${member.jabatan}`,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Hapus
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: DOSEN */}
      {subTab === 'dosen' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lecturers.length === 0 ? (
            <div className="md:col-span-2 pc-card py-10 text-center text-xs text-slate-400">
              Belum ada data dosen pengampu. Klik{' '}
              <span className="font-semibold text-slate-600">Tambah Dosen</span>{' '}
              untuk menambahkan.
            </div>
          ) : (
            lecturers.map((lec, index) => (
              <div key={lec.id} className="pc-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getMemberAvatarUrl(`m${index + 6}`)}
                      alt={lec.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#29344a] truncate">
                        {lec.name}
                      </h3>
                      <p className="text-xs font-mono text-slate-400 tabular-nums">
                        NIDN {lec.nidn}
                      </p>
                    </div>
                  </div>

                  {isManager && (
                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      {onUpdateLecturer && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormError('');
                            setEditingLecturer(lec);
                            setElNidn(lec.nidn);
                            setElName(lec.name);
                            setElCourses(lec.courses.join(', '));
                            setElRoom(
                              lec.officeRoom === '-' ? '' : lec.officeRoom
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200/70 transition-all cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      )}
                      {onDeleteLecturer && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              type: 'lecturer',
                              id: lec.id,
                              title: lec.name,
                              subtitle: `NIDN ${lec.nidn}${lec.courses.length ? ` · ${lec.courses.join(', ')}` : ''}`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Hapus
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div className="font-semibold text-[#4099ff]">
                    {lec.courses.length > 0 ? lec.courses.join(' · ') : '-'}
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Ruang: {lec.officeRoom || '-'}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SUBTAB 3: JADWAL & ABSENSI */}
      {subTab === 'jadwal' && (
        <div className="space-y-4">
          {attendanceSessions.length > 0 && (
            <div className="pc-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#1aa88a]">
                  Presensi Kuliah Aktif · Pertemuan{' '}
                  {attendanceSessions[0].meetingNumber}
                </div>
                <h3 className="text-sm font-bold text-[#29344a]">
                  {attendanceSessions[0].courseName}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {(['Hadir', 'Izin', 'Sakit'] as AttendanceStatus[]).map((st) => {
                  const myRecord = attendanceSessions[0].records.find(
                    (r) => r.memberId === activeMember.id
                  );
                  const isSelected = myRecord?.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        void onSubmitAttendance({
                          sessionId: attendanceSessions[0].id,
                          status: st,
                        })
                      }
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-grd-success text-white shadow-xs'
                          : 'bg-[#f6f7fb] text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {isSelected ? `✓ ${st}` : st}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pc-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#f6f7fb] text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Hari & Jam</th>
                    <th className="py-3 px-4">Mata Kuliah</th>
                    <th className="py-3 px-4">Dosen</th>
                    <th className="py-3 px-4">Ruangan</th>
                    <th className="py-3 px-4 text-right">SKS</th>
                    {isManager && <th className="py-3 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {schedules.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isManager ? 6 : 5}
                        className="py-10 px-4 text-center text-slate-400"
                      >
                        Belum ada jadwal kuliah. Klik{' '}
                        <span className="font-semibold text-slate-600">
                          Tambah Jadwal
                        </span>{' '}
                        untuk menambahkan.
                      </td>
                    </tr>
                  ) : (
                    schedules.map((sched) => {
                      const lec = lecturers.find(
                        (l) => l.id === sched.lecturerId
                      );
                      return (
                        <tr
                          key={sched.id}
                          className="hover:bg-[#f6f7fb]/80 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 text-[#0284c7] font-semibold text-[11px] mr-1.5">
                              {sched.dayOfWeek}
                            </span>
                            <span className="font-mono tabular-nums text-slate-500">
                              {sched.startTime}–{sched.endTime}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#29344a]">
                            {sched.courseName}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {lec?.name || '-'}
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              {sched.room}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#29344a]">
                            {sched.sks}
                          </td>
                          {isManager && (
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {onUpdateSchedule && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFormError('');
                                      setEditingSchedule(sched);
                                      setEsName(sched.courseName);
                                      setEsLecturerId(
                                        lecturers.some(
                                          (l) => l.id === sched.lecturerId
                                        )
                                          ? sched.lecturerId
                                          : lecturers[0]?.id || ''
                                      );
                                      setEsDay(sched.dayOfWeek);
                                      setEsStart(sched.startTime);
                                      setEsEnd(sched.endTime);
                                      setEsRoom(sched.room);
                                      setEsSks(sched.sks);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284c7] border border-sky-200/70 transition-all cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    Edit
                                  </button>
                                )}
                                {onDeleteSchedule && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteTarget({
                                        type: 'schedule',
                                        id: sched.id,
                                        title: sched.courseName,
                                        subtitle: `${sched.dayOfWeek}, ${sched.startTime}–${sched.endTime} · ${sched.room}`,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Hapus
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah Mahasiswa */}
      {isAddMemberOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-member-title"
        >
          <div className="pc-card max-w-md w-full p-5 shadow-xl">
            <h3
              id="modal-member-title"
              className="text-base font-bold text-[#29344a]"
            >
              Tambah Anggota Kelas
            </h3>
            <form onSubmit={handleAddMemberSubmit} className="mt-4 space-y-3">
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-md">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="NIM Mahasiswa"
                  value={mNim}
                  onChange={(e) => setMNim(e.target.value.replace(/\D/g, ''))}
                  placeholder="NIM (240101013)"
                  className="px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                />
                  <select
                    aria-label="Peran Sistem"
                    value={mRole}
                    onChange={(e) => {
                      const val = e.target.value as RoleType;
                      setMRole(val);
                      if (val === 'pengurus') {
                        const firstOpen = addPengurusOptions.find(
                          (o) => !o.disabled
                        );
                        setMJabatan(
                          firstOpen ? firstOpen.value : 'Anggota Kelas'
                        );
                      } else {
                        setMJabatan('Anggota Kelas');
                      }
                    }}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="anggota">Anggota Kelas</option>
                    <option value="pengurus" disabled={!hasOpenPengurusSlot}>
                      {hasOpenPengurusSlot
                        ? 'Pengurus Kelas'
                        : 'Pengurus Kelas (Kuota Penuh)'}
                    </option>
                  </select>
                </div>
                <input
                  type="text"
                  aria-label="Nama Lengkap Mahasiswa"
                  value={mName}
                  onChange={(e) =>
                    setMName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))
                  }
                  placeholder="Nama Lengkap Mahasiswa *"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
                <input
                  type="password"
                  aria-label="Password Login Mahasiswa"
                  value={mPassword}
                  onChange={(e) => setMPassword(e.target.value)}
                  placeholder="Password Login (min. 4 karakter) *"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
                <div
                  className={
                    mRole === 'pengurus' ? 'grid grid-cols-2 gap-3' : ''
                  }
                >
                  {mRole === 'pengurus' && (
                    <select
                      aria-label="Jabatan Pengurus"
                      value={mJabatan}
                      onChange={(e) => setMJabatan(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      {addPengurusOptions.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          disabled={opt.disabled}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    aria-label="Username Telegram"
                    value={mTelegram}
                    onChange={(e) =>
                      setMTelegram(e.target.value.replace(/\s+/g, ''))
                    }
                    placeholder="@username_tg"
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              <input
                type="text"
                aria-label="Chat ID Telegram"
                value={mTelegramChatId}
                onChange={(e) => setMTelegramChatId(e.target.value)}
                placeholder="Chat ID Telegram (opsional, untuk notif personal)"
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
              />
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddMemberOpen(false)}
                  className="px-3.5 py-1.5 text-xs bg-slate-100 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Anggota (Pengurus) */}
      {editingMember && onUpdateMember && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200/80 overflow-hidden">
            <div
              style={{
                background: 'linear-gradient(135deg, #0B41F1 0%, #38BDF8 100%)',
              }}
              className="px-5 py-4 text-white flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <Pencil className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Edit Data Anggota
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Perbarui identitas, role, atau akun Telegram
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                aria-label="Tutup"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
            <div className="p-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!eNim.trim() || !eName.trim()) {
                  setFormError('NIM dan Nama wajib diisi.');
                  return;
                }
                if (ePassword && ePassword.length < 4) {
                  setFormError('Password baru minimal 4 karakter.');
                  return;
                }
                if (eTelegram.trim() && !eTelegram.trim().startsWith('@')) {
                  setFormError(
                    'Username Telegram wajib diawali @ (contoh: @username).'
                  );
                  return;
                }
                setFormError('');
                await onUpdateMember({
                  memberId: editingMember.id,
                  nim: eNim.trim(),
                  name: eName.trim(),
                  role: eRole,
                  jabatan: eJabatan.trim(),
                  telegramUsername: eTelegram.trim(),
                  telegramChatId: eTelegramChatId.trim(),
                  newPassword: ePassword || undefined,
                });
                setEditingMember(null);
              }}
              className="mt-4 space-y-3"
            >
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-md">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    NIM
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={eNim}
                    onChange={(e) => setENim(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Role
                  </label>
                  <select
                    value={eRole}
                    disabled={editingMember.id === activeMember.id}
                    onChange={(e) => {
                      const val = e.target.value as RoleType;
                      setERole(val);
                      if (val === 'pengurus') {
                        if (editingMember.jabatan === 'Ketua Kelas') {
                          setEJabatan('Ketua Kelas');
                        } else {
                          const matchCurrent = editPengurusOptions.find(
                            (o) => !o.disabled && o.value === eJabatan
                          );
                          const firstOpen = editPengurusOptions.find(
                            (o) => !o.disabled
                          );
                          setEJabatan(
                            matchCurrent?.value ||
                              firstOpen?.value ||
                              'Anggota Kelas'
                          );
                        }
                      } else {
                        setEJabatan('Anggota Kelas');
                      }
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white disabled:bg-slate-100"
                  >
                    <option value="anggota">Anggota Kelas</option>
                    <option
                      value="pengurus"
                      disabled={
                        editingMember.role !== 'pengurus' &&
                        !hasOpenEditPengurusSlot
                      }
                    >
                      {editingMember.role !== 'pengurus' &&
                      !hasOpenEditPengurusSlot
                        ? 'Pengurus Kelas (Kuota Penuh)'
                        : 'Pengurus Kelas'}
                    </option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={eName}
                  onChange={(e) =>
                    setEName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div
                className={
                  eRole === 'pengurus' ? 'grid grid-cols-2 gap-3' : ''
                }
              >
                {eRole === 'pengurus' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Jabatan Pengurus
                    </label>
                    <select
                      value={eJabatan}
                      onChange={(e) => setEJabatan(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      {editingMember.jabatan === 'Ketua Kelas' && (
                        <option value="Ketua Kelas">Ketua Kelas</option>
                      )}
                      {editPengurusOptions.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          disabled={opt.disabled}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    @Username Telegram
                  </label>
                  <input
                    type="text"
                    value={eTelegram}
                    onChange={(e) =>
                      setETelegram(e.target.value.replace(/\s+/g, ''))
                    }
                    placeholder="@username"
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  ID Chat Telegram (untuk notif japri)
                </label>
                <input
                  type="text"
                  value={eTelegramChatId}
                  onChange={(e) => setETelegramChatId(e.target.value)}
                  placeholder="Contoh: 5001418086"
                  className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Reset Password Baru (Opsional)
                </label>
                <input
                  type="password"
                  value={ePassword}
                  onChange={(e) => setEPassword(e.target.value)}
                  placeholder="Kosongkan jika tidak diubah"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-lg shadow-sm hover:brightness-105 transition-all cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah Dosen */}
      {isAddLecturerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-lecturer-title"
        >
          <div className="pc-card max-w-md w-full p-5 shadow-xl">
            <h3
              id="modal-lecturer-title"
              className="text-base font-bold text-[#29344a]"
            >
              Tambah Dosen Pengampu
            </h3>
            <form onSubmit={handleAddLecturerSubmit} className="mt-4 space-y-3">
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-md">
                  {formError}
                </div>
              )}
              <input
                type="text"
                inputMode="numeric"
                aria-label="NIDN Dosen"
                value={lNidn}
                onChange={(e) => setLNidn(e.target.value.replace(/\D/g, ''))}
                placeholder="NIDN Dosen"
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
              />
              <input
                type="text"
                aria-label="Nama Dosen"
                value={lName}
                onChange={(e) =>
                  setLName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))
                }
                placeholder="Nama Lengkap Dosen"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              />
              <input
                type="text"
                aria-label="Mata Kuliah"
                value={lCourses}
                onChange={(e) => setLCourses(e.target.value)}
                placeholder="Mata Kuliah"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              />
              <input
                type="text"
                aria-label="Ruang Dosen"
                value={lRoom}
                onChange={(e) => setLRoom(e.target.value)}
                placeholder="Ruang Dosen"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              />
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddLecturerOpen(false)}
                  className="px-3.5 py-1.5 text-xs bg-slate-100 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Jadwal */}
      {isAddScheduleOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-schedule-title"
        >
          <div className="pc-card max-w-md w-full p-5 shadow-xl">
            <h3
              id="modal-schedule-title"
              className="text-base font-bold text-[#29344a]"
            >
              Tambah Jadwal Kuliah
            </h3>
            <form onSubmit={handleAddScheduleSubmit} className="mt-4 space-y-3">
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-md">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nama Mata Kuliah
                </label>
                <input
                  type="text"
                  aria-label="Nama Mata Kuliah"
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder="Contoh: Pemrograman Web 2"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Dosen Pengampu
                </label>
                <select
                  aria-label="Dosen Pengampu"
                  value={sLecturerId}
                  onChange={(e) => setSLecturerId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {lecturers.length === 0 ? (
                    <option value="">Belum ada data dosen</option>
                  ) : (
                    lecturers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Hari Kuliah
                  </label>
                  <select
                    aria-label="Hari Kuliah"
                    value={sDay}
                    onChange={(e) =>
                      setSDay(e.target.value as CourseSchedule['dayOfWeek'])
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(
                      (d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jam Mulai
                  </label>
                  <TimeStepperInput
                    value={sStart}
                    onChange={setSStart}
                    ariaLabel="Jam Mulai"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jam Selesai
                  </label>
                  <TimeStepperInput
                    value={sEnd}
                    onChange={setSEnd}
                    ariaLabel="Jam Selesai"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Ruangan Kelas / Laboratorium
                  </label>
                  <input
                    type="text"
                    aria-label="Ruangan Kelas"
                    value={sRoom}
                    onChange={(e) => setSRoom(e.target.value)}
                    placeholder="Contoh: Ruang 402 / Lab Komputer"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jumlah SKS
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    aria-label="Jumlah SKS"
                    value={sSks}
                    onChange={(e) => setSSks(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddScheduleOpen(false)}
                  className="px-3.5 py-1.5 text-xs bg-slate-100 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-md cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Jadwal Kuliah (Pengurus) */}
      {editingSchedule && onUpdateSchedule && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200/80 overflow-hidden">
            <div
              style={{
                background: 'linear-gradient(135deg, #0B41F1 0%, #38BDF8 100%)',
              }}
              className="px-5 py-4 text-white flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Edit Jadwal Kuliah
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Perbarui mata kuliah, jam, atau ruangan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSchedule(null)}
                aria-label="Tutup"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!esName.trim() || !esRoom.trim()) {
                  setFormError('Nama Mata Kuliah dan Ruangan wajib diisi.');
                  return;
                }
                setFormError('');
                await onUpdateSchedule({
                  scheduleId: editingSchedule.id,
                  courseName: esName.trim(),
                  lecturerId: esLecturerId,
                  dayOfWeek: esDay,
                  startTime: esStart,
                  endTime: esEnd,
                  room: esRoom.trim(),
                  sks: esSks,
                });
                setEditingSchedule(null);
              }}
              className="p-5 space-y-3.5"
            >
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-lg">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nama Mata Kuliah
                </label>
                <input
                  type="text"
                  value={esName}
                  onChange={(e) => setEsName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Dosen Pengampu
                </label>
                <select
                  value={esLecturerId}
                  onChange={(e) => setEsLecturerId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {lecturers.length === 0 ? (
                    <option value="">Belum ada data dosen</option>
                  ) : (
                    lecturers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Hari Kuliah
                  </label>
                  <select
                    value={esDay}
                    onChange={(e) =>
                      setEsDay(e.target.value as CourseSchedule['dayOfWeek'])
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(
                      (d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jam Mulai
                  </label>
                  <TimeStepperInput
                    value={esStart}
                    onChange={setEsStart}
                    ariaLabel="Jam Mulai"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jam Selesai
                  </label>
                  <TimeStepperInput
                    value={esEnd}
                    onChange={setEsEnd}
                    ariaLabel="Jam Selesai"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Ruangan Kelas / Laboratorium
                  </label>
                  <input
                    type="text"
                    value={esRoom}
                    onChange={(e) => setEsRoom(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jumlah SKS
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={esSks}
                    onChange={(e) => setEsSks(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSchedule(null)}
                  className="px-4 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-lg shadow-sm hover:brightness-105 transition-all cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Dosen Pengampu (Pengurus) */}
      {editingLecturer && onUpdateLecturer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200/80 overflow-hidden">
            <div
              style={{
                background: 'linear-gradient(135deg, #0B41F1 0%, #38BDF8 100%)',
              }}
              className="px-5 py-4 text-white flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <GraduationCap className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Edit Dosen Pengampu
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Perbarui NIDN, nama, mata kuliah, atau ruangan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingLecturer(null)}
                aria-label="Tutup"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!elNidn.trim() || !elName.trim()) {
                  setFormError('NIDN dan Nama Dosen wajib diisi.');
                  return;
                }
                setFormError('');
                await onUpdateLecturer({
                  lecturerId: editingLecturer.id,
                  nidn: elNidn.trim(),
                  name: elName.trim(),
                  courses: elCourses.trim(),
                  officeRoom: elRoom.trim(),
                });
                setEditingLecturer(null);
              }}
              className="p-5 space-y-3.5"
            >
              {formError && (
                <div className="p-2.5 text-xs font-medium text-[#e03553] bg-[#ffeef1] rounded-lg">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  NIDN Dosen
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={elNidn}
                  onChange={(e) => setElNidn(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nama Lengkap Dosen
                </label>
                <input
                  type="text"
                  value={elName}
                  onChange={(e) =>
                    setElName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Mata Kuliah
                </label>
                <input
                  type="text"
                  value={elCourses}
                  onChange={(e) => setElCourses(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Ruang Dosen
                </label>
                <input
                  type="text"
                  value={elRoom}
                  onChange={(e) => setElRoom(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingLecturer(null)}
                  className="px-4 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-grd-primary rounded-lg shadow-sm hover:brightness-105 transition-all cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'member'
            ? 'Hapus Anggota Kelas?'
            : deleteTarget?.type === 'lecturer'
              ? 'Hapus Data Dosen?'
              : 'Hapus Jadwal Kuliah?'
        }
        itemName={deleteTarget?.title || ''}
        subtitle={deleteTarget?.subtitle}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            if (deleteTarget.type === 'member' && onDeleteMember) {
              await onDeleteMember(deleteTarget.id);
            } else if (
              deleteTarget.type === 'lecturer' &&
              onDeleteLecturer
            ) {
              await onDeleteLecturer(deleteTarget.id);
            } else if (
              deleteTarget.type === 'schedule' &&
              onDeleteSchedule
            ) {
              await onDeleteSchedule(deleteTarget.id);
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
