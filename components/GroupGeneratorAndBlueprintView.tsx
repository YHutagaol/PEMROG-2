'use client';

import React, { useState } from 'react';
import {
  Shuffle,
  Send,
} from 'lucide-react';
import {
  canManageClass,
  generateBalancedGroups,
  getMemberAvatarUrl,
} from '@/lib/class-logic';
import type {
  ClassMember,
  CourseSchedule,
  GeneratedGroup,
  SavedGroupAllocation,
} from '@/lib/types';

interface GroupGeneratorAndBlueprintViewProps {
  members: ClassMember[];
  schedules: CourseSchedule[];
  savedGroups: SavedGroupAllocation[];
  activeMember: ClassMember;
  onSaveAndShareGroups: (params: {
    courseName: string;
    title: string;
    groups: GeneratedGroup[];
    shareToTelegram: boolean;
  }) => Promise<void>;
}

export function GroupGeneratorAndBlueprintView({
  members,
  schedules,
  savedGroups,
  activeMember,
  onSaveAndShareGroups,
}: GroupGeneratorAndBlueprintViewProps) {
  const isManager = canManageClass(activeMember.role);
  const [courseName, setCourseName] = useState(
    schedules[0]?.courseName || 'Mata Kuliah Kelas'
  );
  const [groupTitle, setGroupTitle] = useState('Kelompok Tugas Praktikum');
  const [groupCount, setGroupCount] = useState(2);
  const [shareToTelegram, setShareToTelegram] = useState(true);
  const [previewGroups, setPreviewGroups] = useState<GeneratedGroup[]>(() =>
    members.length > 0 ? generateBalancedGroups(members, 2, 'Kelompok', 101) : []
  );
  const [submitting, setSubmitting] = useState(false);

  const handleShuffle = () => {
    const randomized = generateBalancedGroups(
      members,
      groupCount,
      'Kelompok',
      Math.floor(Math.random() * 100000)
    );
    setPreviewGroups(randomized);
  };

  const handleSave = async () => {
    setSubmitting(true);
    try {
      await onSaveAndShareGroups({
        courseName,
        title: groupTitle.trim() || 'Pembagian Kelompok Tugas',
        groups: previewGroups,
        shareToTelegram,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Generator Card */}
      <div className="pc-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <h2 className="text-base font-bold text-[#29344a]">
            Generator Kelompok Otomatis ({members.length} Mahasiswa)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="grp-course"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Mata Kuliah
            </label>
            <select
              id="grp-course"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
            >
              {schedules.map((s) => (
                <option key={s.id} value={s.courseName}>
                  {s.courseName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="grp-title"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Judul Kelompok
            </label>
            <input
              id="grp-title"
              type="text"
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label
              htmlFor="grp-count"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Jumlah Kelompok
            </label>
            <div className="flex items-center gap-2">
              <input
                id="grp-count"
                type="number"
                min={2}
                max={Math.max(2, members.length)}
                value={groupCount}
                onChange={(e) => {
                  const count = Number(e.target.value) || 2;
                  setGroupCount(count);
                  setPreviewGroups(
                    generateBalancedGroups(members, count, 'Kelompok')
                  );
                }}
                className="w-20 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
              />
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#29344a] bg-[#f6f7fb] hover:bg-slate-200 border border-slate-200 rounded-md transition-colors cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-[#4099ff]" />
                Acak Ulang
              </button>
            </div>
          </div>
        </div>

        {/* Clean 4-Column Group Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {previewGroups.map((group) => (
            <div
              key={group.groupNumber}
              className="bg-[#f6f7fb] border border-slate-200/80 rounded-lg p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                <span className="text-xs font-bold text-[#4099ff]">
                  {group.groupName}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {group.members.length} orang
                </span>
              </div>
              <ol className="space-y-1.5 text-xs">
                {group.members.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 min-w-0">
                    <img
                      src={getMemberAvatarUrl(m.id)}
                      alt={m.name}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                    <span className="truncate font-medium text-[#29344a]">
                      {m.name}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>

        {isManager && (
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={shareToTelegram}
                onChange={(e) => setShareToTelegram(e.target.checked)}
                className="rounded border-slate-300 text-[#4099ff]"
              />
              <span>Kirim notifikasi ke Telegram kelas</span>
            </label>

            <button
              type="button"
              disabled={submitting || previewGroups.length === 0}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-grd-primary hover:opacity-95 rounded-md cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Menyimpan...' : 'Simpan & Bagikan'}
            </button>
          </div>
        )}

        {savedGroups.length > 0 && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <h3 className="text-xs font-bold text-[#29344a]">
              Riwayat Kelompok Tersimpan ({savedGroups.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {savedGroups.map((sg) => (
                <div
                  key={sg.id}
                  className="rounded-md border border-slate-200 bg-[#f6f7fb] px-3 py-2 text-xs"
                >
                  <div className="font-semibold text-[#29344a]">{sg.title}</div>
                  <div className="text-[11px] text-slate-500">
                    {sg.courseName} · {sg.groups.length} kelompok · {sg.createdAt}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
