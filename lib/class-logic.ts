import type {
  ClassMember,
  GeneratedGroup,
  RoleType,
  WeeklyTask,
} from './types';

/**
 * Checks if a user role has permission to manage class data
 * (members, schedules, lecturers, tasks, broadcasts, attendance sessions).
 */
export function canManageClass(role: RoleType): boolean {
  return role === 'pengurus';
}

/**
 * Calculates completion statistics for a weekly task across all class members.
 */
export function calculateTaskProgress(
  task: Pick<WeeklyTask, 'completions'>,
  totalMembers: number
): {
  completedCount: number;
  pendingCount: number;
  percentage: number;
} {
  if (totalMembers <= 0) {
    return {completedCount: 0, pendingCount: 0, percentage: 0};
  }
  const uniqueIds = new Set(task.completions.map((c) => c.memberId));
  const completedCount = Math.min(uniqueIds.size, totalMembers);
  const pendingCount = Math.max(0, totalMembers - completedCount);
  const percentage = Math.round((completedCount / totalMembers) * 100);

  return {
    completedCount,
    pendingCount,
    percentage,
  };
}

/**
 * Toggles a member's completion state on a WeeklyTask.
 * If already completed, removes the entry.
 */
export function toggleTaskMemberCompletion(
  task: WeeklyTask,
  memberId: string,
  options?: {
    note?: string;
    referenceUrl?: string;
    timestamp?: string;
  }
): {updatedTask: WeeklyTask; isNowCompleted: boolean} {
  const existingIndex = task.completions.findIndex(
    (c) => c.memberId === memberId
  );
  const nowIso = options?.timestamp || new Date().toISOString();

  if (existingIndex >= 0) {
    const nextCompletions = task.completions.filter(
      (c) => c.memberId !== memberId
    );
    return {
      updatedTask: {
        ...task,
        completions: nextCompletions,
      },
      isNowCompleted: false,
    };
  }

  const nextCompletions = [
    ...task.completions,
    {
      memberId,
      completedAt: nowIso,
      note: options?.note?.trim() || undefined,
      referenceUrl: options?.referenceUrl?.trim() || undefined,
    },
  ];

  return {
    updatedTask: {
      ...task,
      completions: nextCompletions,
    },
    isNowCompleted: true,
  };
}

/**
 * Deterministic Fisher-Yates shuffle using an optional numeric seed,
 * and distributes members evenly across `groupCount` groups.
 */
export function generateBalancedGroups(
  members: ClassMember[],
  groupCount: number,
  groupPrefix = 'Kelompok',
  seed?: number
): GeneratedGroup[] {
  const validGroupCount = Math.max(1, Math.min(groupCount, members.length || 1));
  const list = [...members];

  let currentSeed = seed !== undefined ? seed : Date.now();
  const nextRand = () => {
    currentSeed = (currentSeed * 1664525 + 1013904223) % 4294967296;
    return currentSeed / 4294967296;
  };

  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const temp = list[i];
    list[i] = list[j];
    list[j] = temp;
  }

  const groups: GeneratedGroup[] = Array.from(
    {length: validGroupCount},
    (_, idx) => ({
      groupNumber: idx + 1,
      groupName: `${groupPrefix} ${String(idx + 1).padStart(2, '0')}`,
      members: [],
    })
  );

  list.forEach((member, index) => {
    const targetGroupIndex = index % validGroupCount;
    groups[targetGroupIndex].members.push(member);
  });

  return groups;
}

/**
 * Formats a short Telegram notification for a task reminder with a link to the web portal.
 */
export function formatTelegramTaskReminder(
  task: WeeklyTask,
  members: ClassMember[],
  className: string,
  webUrl?: string
): string {
  const stats = calculateTaskProgress(task, members.length);
  const completedMembers = task.completions
    .map((c) => members.find((m) => m.id === c.memberId)?.name)
    .filter(Boolean);

  const completedPreview =
    completedMembers.length > 0
      ? completedMembers.slice(0, 5).join(', ') +
        (completedMembers.length > 5
          ? ` (+${completedMembers.length - 5} lainnya)`
          : '')
      : 'Belum ada yang menandai selesai';

  const lines = [
    `🔔 PENGINGAT TUGAS — Kelas ${className}`,
    `📚 ${task.courseName}: ${task.title}`,
    `⏰ Tenggat: ${task.dueDate}`,
    `📊 Progres: ${stats.completedCount}/${members.length} selesai (${stats.percentage}%)`,
    `✅ Sudah selesai: ${completedPreview}`,
  ];

  if (webUrl) {
    lines.push('', `🔗 Buka web kelas untuk detail & tandai selesai:`, webUrl);
  }

  return lines.join('\n');
}

/**
 * Formats a concise Telegram notification when Pengurus sends a Broadcast,
 * pointing members to read the full announcement on the web portal.
 */
export function formatTelegramBroadcastMessage(params: {
  title: string;
  categoryLabel: string;
  senderName: string;
  senderJabatan: string;
  className: string;
  webUrl?: string;
}): string {
  const lines = [
    `📢 BROADCAST BARU — Kelas ${params.className}`,
    `Kategori: ${params.categoryLabel}`,
    `📌 ${params.title}`,
    `Dikirim oleh: ${params.senderName} (${params.senderJabatan})`,
    '',
    `Ada informasi baru di web kelas. Silakan buka link di bawah untuk membaca detail lengkapnya:`,
  ];

  if (params.webUrl) {
    lines.push(`🔗 ${params.webUrl}`);
  } else {
    lines.push(`🔗 Buka Portal Kelas ${params.className}`);
  }

  return lines.join('\n');
}

export const GRADIENT_ABLE_AVATARS = [
  '/assets/avatar-1_2c5064ae.jpg',
  '/assets/avatar-2_d986a42b.jpg',
  '/assets/avatar-3_ce654603.jpg',
  '/assets/avatar-4_941cc1f4.jpg',
  '/assets/avatar-5_9d26c9ef.jpg',
  '/assets/avatar-6_947775c4.jpg',
  '/assets/avatar-7_929806d9.jpg',
  '/assets/avatar-8_2e3e65c5.jpg',
  '/assets/avatar-9_c5fd4a9b.jpg',
  '/assets/avatar-10_5c720cb7.jpg',
] as const;

/**
 * Deterministically maps a class member ID or string key to a local avatar asset,
 * or returns their custom avatarUrl if provided.
 */
export function getMemberAvatarUrl(
  memberIdOrName: string,
  customAvatarUrl?: string
): string {
  if (customAvatarUrl && customAvatarUrl.trim()) return customAvatarUrl.trim();
  if (!memberIdOrName) return GRADIENT_ABLE_AVATARS[0];
  const numericMatch = memberIdOrName.match(/\d+/);
  if (numericMatch) {
    const idx = Math.max(0, parseInt(numericMatch[0], 10) - 1);
    return GRADIENT_ABLE_AVATARS[idx % GRADIENT_ABLE_AVATARS.length];
  }
  let hash = 0;
  for (let i = 0; i < memberIdOrName.length; i++) {
    hash = (hash * 31 + memberIdOrName.charCodeAt(i)) >>> 0;
  }
  return GRADIENT_ABLE_AVATARS[hash % GRADIENT_ABLE_AVATARS.length];
}

export interface GradientHeaderPreset {
  id: string;
  label: string;
  gradientCss: string;
}

export const GRADIENT_ABLE_HEADER_PRESETS: GradientHeaderPreset[] = [
  {
    id: 'header-1',
    label: 'Gradient Blue (Default)',
    gradientCss: 'linear-gradient(to right, #4099ff, #73b4ff)',
  },
  {
    id: 'header-3',
    label: 'Gradient Indigo',
    gradientCss: 'linear-gradient(to right, #4099ff, #6e7ff3)',
  },
  {
    id: 'header-4',
    label: 'Gradient Teal',
    gradientCss: 'linear-gradient(to right, #38a9f9, #43e9b3)',
  },
  {
    id: 'header-7',
    label: 'Gradient Emerald',
    gradientCss: 'linear-gradient(to right, #11c788, #54e2b7)',
  },
  {
    id: 'header-5',
    label: 'Gradient Slate Dark',
    gradientCss: 'linear-gradient(to right, #3b4650, #647688)',
  },
];

export interface PengurusPositionOption {
  value: string;
  label: string;
  disabled: boolean;
}

function normJabatan(j?: string): string {
  return (j || '').trim().toLowerCase();
}

/**
 * Menghitung kuota jabatan Pengurus:
 * - Wakil Ketua Kelas: maksimal 1
 * - Bendahara: maksimal 2 (otomatis "Bendahara" lalu "Bendahara 2")
 * - Sekretaris: maksimal 2 (otomatis "Sekretaris" lalu "Sekretaris 2")
 */
export function getAvailablePengurusPositions(
  members: ClassMember[],
  excludeMemberId?: string
): PengurusPositionOption[] {
  const others = members.filter(
    (m) => m.id !== excludeMemberId && m.role === 'pengurus'
  );

  const hasWakil = others.some(
    (m) => normJabatan(m.jabatan) === 'wakil ketua kelas'
  );

  const hasBendahara1 = others.some((m) => {
    const j = normJabatan(m.jabatan);
    return j === 'bendahara' || j === 'bendahara 1';
  });
  const hasBendahara2 = others.some(
    (m) => normJabatan(m.jabatan) === 'bendahara 2'
  );

  const hasSekretaris1 = others.some((m) => {
    const j = normJabatan(m.jabatan);
    return j === 'sekretaris' || j === 'sekretaris 1' || j === 'sekertaris';
  });
  const hasSekretaris2 = others.some((m) => {
    const j = normJabatan(m.jabatan);
    return j === 'sekretaris 2' || j === 'sekertaris 2';
  });

  const bendaharaOption: PengurusPositionOption = !hasBendahara1
    ? {value: 'Bendahara', label: 'Bendahara', disabled: false}
    : !hasBendahara2
      ? {value: 'Bendahara 2', label: 'Bendahara 2', disabled: false}
      : {
          value: '__bendahara_full__',
          label: 'Bendahara (Penuh 2/2)',
          disabled: true,
        };

  const sekretarisOption: PengurusPositionOption = !hasSekretaris1
    ? {value: 'Sekretaris', label: 'Sekretaris', disabled: false}
    : !hasSekretaris2
      ? {value: 'Sekretaris 2', label: 'Sekretaris 2', disabled: false}
      : {
          value: '__sekretaris_full__',
          label: 'Sekretaris (Penuh 2/2)',
          disabled: true,
        };

  return [
    {
      value: 'Wakil Ketua Kelas',
      label: hasWakil
        ? 'Wakil Ketua Kelas (Sudah Terisi)'
        : 'Wakil Ketua Kelas',
      disabled: hasWakil,
    },
    bendaharaOption,
    sekretarisOption,
  ];
}

export function resolvePengurusJabatan(
  members: ClassMember[],
  requestedJabatan?: string,
  excludeMemberId?: string
): {jabatan?: string; error?: string} {
  const options = getAvailablePengurusPositions(members, excludeMemberId);
  const req = normJabatan(requestedJabatan);

  if (req === 'ketua kelas') {
    const current = members.find((m) => m.id === excludeMemberId);
    if (current && normJabatan(current.jabatan) === 'ketua kelas') {
      return {jabatan: 'Ketua Kelas'};
    }
  }

  if (req === 'wakil ketua kelas') {
    const wakilOpt = options.find((o) => o.value === 'Wakil Ketua Kelas');
    if (!wakilOpt || wakilOpt.disabled) {
      return {error: 'Jabatan Wakil Ketua Kelas sudah terisi (maksimal 1).'};
    }
    return {jabatan: 'Wakil Ketua Kelas'};
  }

  if (req.startsWith('bendahara')) {
    const benOpt = options[1];
    if (benOpt.disabled) {
      return {error: 'Kuota Bendahara sudah penuh (maksimal 2 orang).'};
    }
    return {jabatan: benOpt.value};
  }

  if (req.startsWith('sekretaris') || req.startsWith('sekertaris')) {
    const sekOpt = options[2];
    if (sekOpt.disabled) {
      return {error: 'Kuota Sekretaris sudah penuh (maksimal 2 orang).'};
    }
    return {jabatan: sekOpt.value};
  }

  // Fallback jika tidak spesifik (misal tombol "Jadikan Pengurus"): pilih slot tersedia pertama
  const firstOpen = options.find((o) => !o.disabled);
  if (!firstOpen) {
    return {
      error:
        'Kuota seluruh jabatan Pengurus (Wakil Ketua, Bendahara 1-2, Sekretaris 1-2) sudah penuh.',
    };
  }
  return {jabatan: firstOpen.value};
}
