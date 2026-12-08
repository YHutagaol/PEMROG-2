import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canManageClass,
  calculateTaskProgress,
  toggleTaskMemberCompletion,
  generateBalancedGroups,
  formatTelegramTaskReminder,
  formatTelegramBroadcastMessage,
  getMemberAvatarUrl,
} from './class-logic';
import type {ClassMember, WeeklyTask} from './types';

const sampleMembers: ClassMember[] = [
  {
    id: 'm1',
    nim: '211011400001',
    name: 'Anes Hutagaol',
    role: 'pengurus',
    jabatan: 'Ketua Kelas',
    telegramUsername: '@aneshutagaol',
    email: 'anes@kampus.ac.id',
    phone: '081234567801',
    avatarInitials: 'AH',
  },
  {
    id: 'm2',
    nim: '211011400002',
    name: 'Nadia Putri',
    role: 'pengurus',
    jabatan: 'Pengurus Kelas',
    telegramUsername: '@nadiaputri',
    email: 'nadia@kampus.ac.id',
    phone: '081234567802',
    avatarInitials: 'NP',
  },
  {
    id: 'm3',
    nim: '211011400003',
    name: 'Rizky Pratama',
    role: 'anggota',
    jabatan: 'Anggota Kelas',
    telegramUsername: '@rizkypratama',
    email: 'rizky@kampus.ac.id',
    phone: '081234567803',
    avatarInitials: 'RP',
  },
  {
    id: 'm4',
    nim: '211011400004',
    name: 'Siti Rahmawati',
    role: 'anggota',
    jabatan: 'Anggota Kelas',
    telegramUsername: '@sitirahma',
    email: 'siti@kampus.ac.id',
    phone: '081234567804',
    avatarInitials: 'SR',
  },
];

const sampleTask: WeeklyTask = {
  id: 't1',
  weekNumber: 6,
  courseId: 'c1',
  courseName: 'Pemrograman Web 2',
  lecturerName: 'Dosen Pengampu',
  title: 'Implementasi CRUD REST API & Autentikasi Session',
  description: 'Buat endpoint CRUD dan integrasikan dengan frontend.',
  dueDate: '2026-12-10 23:59',
  priority: 'penting',
  createdBy: 'm1',
  completions: [{memberId: 'm1', completedAt: '2026-12-03T04:00:00Z'}],
};

test('RBAC permission checks restrict management to pengurus only', () => {
  assert.equal(canManageClass('pengurus'), true);
  assert.equal(canManageClass('anggota'), false);
});

test('calculateTaskProgress computes accurate completion counts and percentages', () => {
  const progress = calculateTaskProgress(sampleTask, sampleMembers.length);
  assert.equal(progress.completedCount, 1);
  assert.equal(progress.pendingCount, 3);
  assert.equal(progress.percentage, 25);
});

test('toggleTaskMemberCompletion adds and removes completion entries cleanly', () => {
  const {updatedTask: afterAdd, isNowCompleted: state1} =
    toggleTaskMemberCompletion(sampleTask, 'm3', {
      note: 'Sudah push ke repo GitHub',
      referenceUrl: 'https://github.com/rizky/web2-tugas6',
    });

  assert.equal(state1, true);
  assert.equal(afterAdd.completions.length, 2);
  const m3Entry = afterAdd.completions.find((c) => c.memberId === 'm3');
  assert.equal(m3Entry?.note, 'Sudah push ke repo GitHub');

  const {updatedTask: afterRemove, isNowCompleted: state2} =
    toggleTaskMemberCompletion(afterAdd, 'm3');
  assert.equal(state2, false);
  assert.equal(afterRemove.completions.length, 1);
});

test('generateBalancedGroups distributes all class members evenly without duplicates', () => {
  const groups = generateBalancedGroups(sampleMembers, 2, 'Kelompok', 42);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].members.length, 2);
  assert.equal(groups[1].members.length, 2);

  const allAssignedIds = groups.flatMap((g) => g.members.map((m) => m.id)).sort();
  assert.deepEqual(allAssignedIds, ['m1', 'm2', 'm3', 'm4']);
});

test('formatTelegramTaskReminder generates informative message with peer progress and link', () => {
  const msg = formatTelegramTaskReminder(
    sampleTask,
    sampleMembers,
    '07TPLP017',
    'https://kelas.example.com'
  );
  assert.ok(msg.includes('07TPLP017'));
  assert.ok(msg.includes('Pemrograman Web 2'));
  assert.ok(msg.includes('1/4 selesai (25%)'));
  assert.ok(msg.includes('Anes Hutagaol'));
  assert.ok(msg.includes('https://kelas.example.com'));
});

test('formatTelegramBroadcastMessage sends short notification with web link', () => {
  const msg = formatTelegramBroadcastMessage({
    title: 'Perubahan Jadwal Kuliah',
    categoryLabel: 'Perubahan Jadwal',
    senderName: 'Anes Hutagaol',
    senderJabatan: 'Ketua Kelas',
    className: '07TPLP017',
    webUrl: 'https://kelas.example.com',
  });
  assert.ok(msg.includes('07TPLP017'));
  assert.ok(msg.includes('Perubahan Jadwal Kuliah'));
  assert.ok(msg.includes('https://kelas.example.com'));
});

test('getMemberAvatarUrl maps member IDs deterministically to avatars', () => {
  assert.equal(getMemberAvatarUrl('m1'), '/assets/aistudio/avatar-1_2c5064ae.jpg');
  assert.equal(getMemberAvatarUrl('m2'), '/assets/aistudio/avatar-2_d986a42b.jpg');
  assert.ok(getMemberAvatarUrl('Anes Hutagaol').startsWith('/assets/aistudio/avatar-'));
});
