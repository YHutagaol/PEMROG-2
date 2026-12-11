export type RoleType = 'pengurus' | 'anggota';

export interface ClassMember {
  id: string;
  nim: string;
  name: string;
  role: RoleType;
  jabatan: string;
  telegramUsername: string;
  telegramChatId?: string;
  email: string;
  phone: string;
  avatarInitials: string;
  avatarUrl?: string;
  passwordHash?: string;
}

export interface Lecturer {
  id: string;
  nidn: string;
  name: string;
  courses: string[];
  email: string;
  phone: string;
  officeRoom: string;
  consultationHours: string;
}

export interface CourseSchedule {
  id: string;
  courseCode: string;
  courseName: string;
  lecturerId: string;
  dayOfWeek: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  startTime: string;
  endTime: string;
  room: string;
  sks: number;
  semester: number;
}

export interface TaskCompletionEntry {
  memberId: string;
  completedAt: string;
  note?: string;
  referenceUrl?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentDataUrl?: string;
}

export type TaskPriority = 'normal' | 'penting' | 'mendesak';

export interface WeeklyTask {
  id: string;
  weekNumber: number;
  courseId: string;
  courseName: string;
  lecturerName: string;
  title: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  createdBy: string;
  attachmentUrl?: string;
  completions: TaskCompletionEntry[];
  lastTelegramReminderAt?: string;
}

export interface ForumReply {
  id: string;
  authorId: string;
  authorName: string;
  authorNim: string;
  authorRole: RoleType;
  content: string;
  createdAt: string;
}

export type ForumCategory = 'share_tugas' | 'diskusi' | 'referensi';

export interface ForumAttachment {
  id: string;
  name: string;
  mimeType: 'image/png' | 'image/jpeg' | 'application/pdf';
  size: number;
  dataUrl: string;
}

export interface ForumPost {
  id: string;
  taskId: string;
  taskTitle: string;
  courseName: string;
  authorId: string;
  authorName: string;
  authorNim: string;
  authorRole: RoleType;
  category: ForumCategory;
  title: string;
  content: string;
  referenceUrl?: string;
  codeSnippet?: string;
  attachments?: ForumAttachment[];
  upvotedByIds: string[];
  createdAt: string;
  replies: ForumReply[];
}

export type BroadcastCategory =
  | 'info_penting'
  | 'perubahan_jadwal'
  | 'pengingat_tugas'
  | 'info_ujian';

export interface BroadcastMessage {
  id: string;
  title: string;
  content: string;
  category: BroadcastCategory;
  senderId: string;
  senderName: string;
  senderRole: RoleType;
  sentToTelegram: boolean;
  telegramStatusText: string;
  createdAt: string;
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alfa';

export interface AttendanceRecord {
  memberId: string;
  status: AttendanceStatus;
  timestamp: string;
  note?: string;
}

export interface AttendanceSession {
  id: string;
  courseId: string;
  courseName: string;
  meetingNumber: number;
  date: string;
  topic: string;
  isOpen: boolean;
  records: AttendanceRecord[];
}

export interface GeneratedGroup {
  groupNumber: number;
  groupName: string;
  members: ClassMember[];
}

export interface SavedGroupAllocation {
  id: string;
  courseName: string;
  title: string;
  createdAt: string;
  groups: GeneratedGroup[];
}

export interface TelegramSimulatedLog {
  id: string;
  type: 'broadcast' | 'task_reminder' | 'group_share';
  senderTitle: string;
  text: string;
  timestamp: string;
  deliveredViaRealApi: boolean;
  chatTarget: string;
}

export interface TaskReminderSetting {
  enabled: boolean;
  time: string;
  timesPerDay: number;
  lastSentDate?: string;
  sentCountToday?: number;
  hMinus2Sent?: boolean;
}

export interface TelegramConfig {
  botName: string;
  botUsername: string;
  chatId: string;
  botToken?: string;
  hasCustomToken: boolean;
  autoRemindHMinus1: boolean;
  connectedGroupTitle: string;
  webAppUrl: string;
  memberTaskReminders?: Record<string, Record<string, TaskReminderSetting>>;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
  read: boolean;
}

export interface ClassStateData {
  className: string;
  semesterLabel: string;
  universityName: string;
  programStudy: string;
  members: ClassMember[];
  lecturers: Lecturer[];
  schedules: CourseSchedule[];
  tasks: WeeklyTask[];
  forumPosts: ForumPost[];
  broadcasts: BroadcastMessage[];
  attendanceSessions: AttendanceSession[];
  savedGroups: SavedGroupAllocation[];
  telegramLogs: TelegramSimulatedLog[];
  telegramConfig: TelegramConfig;
  directMessages: DirectMessage[];
}
