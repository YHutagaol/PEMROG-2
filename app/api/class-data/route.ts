import crypto from 'node:crypto';
import {NextRequest, NextResponse} from 'next/server';
import {getClassStore, saveClassStore} from '@/lib/server-store';
import {
  SESSION_COOKIE_NAME,
  createPasswordOtpToken,
  createPasswordResetToken,
  createSessionToken,
  createTelegramVerifyCode,
  hashPassword,
  sanitizeClassState,
  verifyPassword,
  verifyPasswordOtpToken,
  verifyPasswordResetToken,
  verifySessionToken,
  verifyTelegramVerifyCode,
} from '@/lib/auth';
import {
  canManageClass,
  toggleTaskMemberCompletion,
  formatTelegramTaskReminder,
  formatTelegramBroadcastMessage,
  resolvePengurusJabatan,
} from '@/lib/class-logic';
import {processSmartTaskReminders} from '@/lib/task-reminders';
import type {
  AttendanceStatus,
  BroadcastCategory,
  ClassMember,
  CourseSchedule,
  ForumAttachment,
  ForumCategory,
  Lecturer,
  RoleType,
  TaskPriority,
  WeeklyTask,
} from '@/lib/types';

function formatNowWib(): string {
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
  return `${formatted.replace('.', ':')} WIB`;
}

function resolveWebUrl(req: NextRequest, configuredUrl?: string): string {
  const fromConfig = (configuredUrl || '').trim();
  if (fromConfig) return fromConfig;
  const fromEnv = (process.env.APP_URL || '').trim();
  if (fromEnv && fromEnv !== 'MY_APP_URL') return fromEnv;
  return req.nextUrl.origin;
}

async function dispatchTelegramNotifications(params: {
  text: string;
  botToken?: string;
  groupChatId?: string;
  memberChatIds?: string[];
  webUrl?: string;
}): Promise<{delivered: boolean; detail: string; targetLabel: string}> {
  const token = (params.botToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const rawTargets = [
    (params.groupChatId || process.env.TELEGRAM_CHAT_ID || '').trim(),
    ...(params.memberChatIds || []).map((id) => id.trim()),
  ].filter(Boolean);

  const uniqueTargets = Array.from(new Set(rawTargets));
  const targetLabel = uniqueTargets.join(', ') || 'Belum diatur';

  if (!token || uniqueTargets.length === 0) {
    return {
      delivered: false,
      detail:
        'Tersimpan di portal web (Token Bot / Chat ID Telegram belum dikonfigurasi)',
      targetLabel,
    };
  }

  let successCount = 0;
  let lastError = '';

  const replyMarkup =
    params.webUrl && params.webUrl.startsWith('https://')
      ? {
          inline_keyboard: [
            [{text: '🌐 Buka Portal Kelas 07TPLP017', url: params.webUrl}],
          ],
        }
      : undefined;

  for (const chatId of uniqueTargets) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            chat_id: chatId,
            text: params.text,
            disable_web_page_preview: false,
            ...(replyMarkup ? {reply_markup: replyMarkup} : {}),
          }),
        }
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        successCount += 1;
      } else {
        lastError = data.description || 'Gagal mengirim ke Telegram API';
      }
    } catch {
      lastError = 'Jaringan ke Telegram API tidak tersedia';
    }
  }

  if (successCount > 0) {
    return {
      delivered: true,
      detail: `Notifikasi terkirim ke Telegram (${successCount}/${uniqueTargets.length} target)`,
      targetLabel,
    };
  }

  return {
    delivered: false,
    detail: `Tersimpan di web (Telegram gagal: ${lastError || 'Periksa Token/Chat ID'})`,
    targetLabel,
  };
}

function getAuthenticatedMember(
  req: NextRequest,
  members: ClassMember[]
): ClassMember | null {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const memberId = verifySessionToken(token);
  if (!memberId) return null;
  return members.find((m) => m.id === memberId) || null;
}

function attachSessionCookie(res: NextResponse, memberId: string): NextResponse {
  const token = createSessionToken(memberId);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return res;
}

export async function GET(req: NextRequest) {
  try {
    const store = await getClassStore();
    const needsSetup = store.members.length === 0;
    const currentUser = getAuthenticatedMember(req, store.members);

    if (needsSetup || !currentUser) {
      return NextResponse.json({
        needsSetup,
        className: store.className,
        currentUser: null,
        data: null,
      });
    }

    // Jalankan pengecekan otomatis H-2 & pengingat harian saat portal dimuat
    const webUrl = resolveWebUrl(req, store.telegramConfig.webAppUrl);
    const reminderResult = await processSmartTaskReminders(store, webUrl);
    if (reminderResult.updated) {
      await saveClassStore(store);
    }

    const safeState = sanitizeClassState(store);
    const safeUser =
      safeState.members.find((m) => m.id === currentUser.id) || null;

    return NextResponse.json({
      needsSetup: false,
      className: store.className,
      currentUser: safeUser,
      data: safeState,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal memuat data kelas dari server database.',
      },
      {status: 500}
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {action} = body;
    const store = await getClassStore();

    // 1. First-time setup: create initial Ketua Kelas (pengurus)
    if (action === 'SETUP_FIRST_PENGURUS') {
      if (store.members.length > 0) {
        return NextResponse.json(
          {error: 'Akun pengurus pertama sudah dibuat. Silakan login.'},
          {status: 400}
        );
      }

      const {
        nim,
        name,
        password,
        jabatan,
        telegramUsername,
        telegramChatId,
        email,
        phone,
      } = body;

      if (!nim?.trim() || !name?.trim() || !password || String(password).length < 4) {
        return NextResponse.json(
          {error: 'NIM, Nama Lengkap, dan Password (minimal 4 karakter) wajib diisi.'},
          {status: 400}
        );
      }

      const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w: string) => w[0]?.toUpperCase() || '')
        .join('');

      const newKetua: ClassMember = {
        id: `m-${Date.now()}`,
        nim: nim.trim(),
        name: name.trim(),
        role: 'pengurus',
        jabatan: jabatan?.trim() || 'Ketua Kelas',
        telegramUsername: telegramUsername?.trim() || '-',
        telegramChatId: telegramChatId?.trim() || undefined,
        email: email?.trim() || `${nim.trim()}@mahasiswa.ac.id`,
        phone: phone?.trim() || '-',
        avatarInitials: initials || 'KK',
        passwordHash: hashPassword(String(password)),
      };

      store.members.push(newKetua);
      await saveClassStore(store);

      const safeState = sanitizeClassState(store);
      const safeUser = safeState.members[0];
      const res = NextResponse.json({
        needsSetup: false,
        currentUser: safeUser,
        data: safeState,
      });
      return attachSessionCookie(res, newKetua.id);
    }

    // 2. Login
    if (action === 'LOGIN') {
      const {nim, password} = body;
      if (!nim?.trim() || !password) {
        return NextResponse.json(
          {error: 'NIM dan Password wajib diisi.'},
          {status: 400}
        );
      }

      const member = store.members.find(
        (m) => m.nim.toLowerCase() === String(nim).trim().toLowerCase()
      );
      if (!member || !verifyPassword(String(password), member.passwordHash)) {
        return NextResponse.json(
          {error: 'NIM atau Password salah.'},
          {status: 401}
        );
      }

      const safeState = sanitizeClassState(store);
      const safeUser =
        safeState.members.find((m) => m.id === member.id) || null;
      const res = NextResponse.json({
        needsSetup: false,
        currentUser: safeUser,
        data: safeState,
      });
      return attachSessionCookie(res, member.id);
    }

    // 3. Logout
    if (action === 'LOGOUT') {
      const res = NextResponse.json({ok: true});
      res.cookies.delete(SESSION_COOKIE_NAME);
      return res;
    }

    // 4. Lupa Password via OTP Telegram (Step 1: Request OTP)
    if (action === 'REQUEST_PASSWORD_OTP') {
      const nimClean = String(body.nim || '').replace(/\D/g, '');
      if (!nimClean) {
        return NextResponse.json(
          {error: 'Masukkan NIM Anda terlebih dahulu.'},
          {status: 400}
        );
      }
      const member = store.members.find((m) => m.nim === nimClean);
      if (!member) {
        return NextResponse.json(
          {error: 'NIM tidak ditemukan di database kelas.'},
          {status: 404}
        );
      }
      if (!member.telegramChatId) {
        return NextResponse.json(
          {
            error:
              'Akun Anda belum terhubung ke Bot Telegram. Silakan hubungi Ketua Kelas / Pengurus untuk reset password.',
          },
          {status: 400}
        );
      }
      const botToken = (
        store.telegramConfig.botToken ||
        process.env.TELEGRAM_BOT_TOKEN ||
        ''
      ).trim();
      if (!botToken) {
        return NextResponse.json(
          {error: 'Bot Telegram belum dikonfigurasi oleh Pengurus.'},
          {status: 400}
        );
      }

      const otp = String(crypto.randomInt(100000, 999999));
      const challengeToken = createPasswordOtpToken(member.id, otp);

      const tgResult = await dispatchTelegramNotifications({
        text: `🔐 <b>Kode OTP Reset Password JalurKelas</b>\n\nHalo <b>${member.name}</b> (NIM: <code>${member.nim}</code>),\nKode OTP Anda adalah: <code>${otp}</code>\n\nBerlaku selama <b>5 menit</b>. Jangan bagikan kode ini kepada siapa pun.`,
        botToken,
        memberChatIds: [member.telegramChatId],
      });

      if (!tgResult.delivered) {
        return NextResponse.json(
          {error: 'Gagal mengirim kode OTP ke Telegram. Coba lagi.'},
          {status: 502}
        );
      }

      return NextResponse.json({
        ok: true,
        challengeToken,
        memberName: member.name,
      });
    }

    // 5. Lupa Password via OTP Telegram (Step 2: Verifikasi OTP)
    if (action === 'VERIFY_PASSWORD_OTP') {
      const challengeToken = String(body.challengeToken || '');
      const otpInput = String(body.otp || '').replace(/\D/g, '');
      if (!challengeToken || otpInput.length !== 6) {
        return NextResponse.json(
          {error: 'Masukkan 6 digit kode OTP dengan benar.'},
          {status: 400}
        );
      }
      const memberId = verifyPasswordOtpToken(challengeToken, otpInput);
      if (!memberId) {
        return NextResponse.json(
          {error: 'Kode OTP salah atau sudah kedaluwarsa.'},
          {status: 401}
        );
      }
      const resetToken = createPasswordResetToken(memberId);
      return NextResponse.json({verified: true, resetToken});
    }

    // 6. Lupa Password via OTP Telegram (Step 3: Simpan Password Baru)
    if (action === 'RESET_PASSWORD_WITH_OTP') {
      const resetToken = String(body.resetToken || '');
      const newPassword = String(body.newPassword || '');
      if (!resetToken || newPassword.length < 4) {
        return NextResponse.json(
          {error: 'Password baru minimal 4 karakter.'},
          {status: 400}
        );
      }
      const memberId = verifyPasswordResetToken(resetToken);
      if (!memberId) {
        return NextResponse.json(
          {error: 'Sesi reset password kedaluwarsa. Silakan ulangi verifikasi OTP.'},
          {status: 401}
        );
      }
      const member = store.members.find((m) => m.id === memberId);
      if (!member) {
        return NextResponse.json(
          {error: 'Akun tidak ditemukan.'},
          {status: 404}
        );
      }
      member.passwordHash = hashPassword(newPassword);
      await saveClassStore(store);
      return NextResponse.json({ok: true});
    }

    // All remaining actions require authentication
    const actor = getAuthenticatedMember(req, store.members);
    if (!actor) {
      return NextResponse.json(
        {error: 'Sesi login tidak valid atau telah berakhir. Silakan login kembali.'},
        {status: 401}
      );
    }

    const webUrl = resolveWebUrl(req, store.telegramConfig.webAppUrl);

    switch (action) {
      case 'SAVE_TASK_REMINDER': {
        const {taskId, enabled, time, timesPerDay} = body;
        const taskExists = store.tasks.some((t) => t.id === taskId);
        if (!taskExists) {
          return NextResponse.json(
            {error: 'Tugas tidak ditemukan.'},
            {status: 404}
          );
        }
        if (!store.telegramConfig.memberTaskReminders) {
          store.telegramConfig.memberTaskReminders = {};
        }
        if (!store.telegramConfig.memberTaskReminders[actor.id]) {
          store.telegramConfig.memberTaskReminders[actor.id] = {};
        }
        const prev = store.telegramConfig.memberTaskReminders[actor.id][taskId];
        store.telegramConfig.memberTaskReminders[actor.id][taskId] = {
          enabled: Boolean(enabled),
          time: String(time || prev?.time || '08:00').trim(),
          timesPerDay: Math.min(3, Math.max(1, Number(timesPerDay) || 1)),
          lastSentDate: prev?.lastSentDate,
          sentCountToday: prev?.sentCountToday,
          hMinus2Sent: prev?.hMinus2Sent,
        };
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'TOGGLE_TASK_COMPLETION': {
        const {taskId, note, referenceUrl, shareToForum} = body;
        const taskIndex = store.tasks.findIndex((t) => t.id === taskId);
        if (taskIndex === -1) {
          return NextResponse.json(
            {error: 'Tugas tidak ditemukan.'},
            {status: 404}
          );
        }

        const currentTask = store.tasks[taskIndex];
        const {updatedTask, isNowCompleted} = toggleTaskMemberCompletion(
          currentTask,
          actor.id,
          {
            note,
            referenceUrl,
            timestamp: formatNowWib(),
          }
        );

        store.tasks[taskIndex] = updatedTask;

        if (isNowCompleted && shareToForum && note && note.trim().length > 0) {
          store.forumPosts.unshift({
            id: `fp-${Date.now()}`,
            taskId: updatedTask.id,
            taskTitle: updatedTask.title,
            courseName: updatedTask.courseName,
            authorId: actor.id,
            authorName: actor.name,
            authorNim: actor.nim,
            authorRole: actor.role,
            category: 'share_tugas',
            title: `Share Penyelesaian: ${updatedTask.title}`,
            content: note.trim(),
            referenceUrl: referenceUrl?.trim() || undefined,
            upvotedByIds: [],
            createdAt: formatNowWib(),
            replies: [],
          });
        }

        await saveClassStore(store);
        return NextResponse.json({
          data: sanitizeClassState(store),
          meta: {isNowCompleted, taskTitle: updatedTask.title},
        });
      }

      case 'SAVE_TASK_SUBMISSION': {
        const {
          taskId,
          note,
          referenceUrl,
          attachmentName,
          attachmentMimeType,
          attachmentDataUrl,
          shareToForum,
        } = body;

        const task = store.tasks.find((t) => t.id === taskId);
        if (!task) {
          return NextResponse.json(
            {error: 'Tugas tidak ditemukan.'},
            {status: 404}
          );
        }

        const entry = task.completions.find((c) => c.memberId === actor.id);
        if (!entry) {
          return NextResponse.json(
            {error: 'Tandai tugas selesai terlebih dahulu sebelum mengumpulkan.'},
            {status: 400}
          );
        }

        if (attachmentDataUrl) {
          const dataStr = String(attachmentDataUrl);
          if (dataStr.length > 3 * 1024 * 1024) {
            return NextResponse.json(
              {error: 'Ukuran file lampiran maksimal 2 MB.'},
              {status: 400}
            );
          }
          entry.attachmentName = String(attachmentName || 'lampiran');
          entry.attachmentMimeType = String(attachmentMimeType || '');
          entry.attachmentDataUrl = dataStr;
        } else if (attachmentName === null) {
          entry.attachmentName = undefined;
          entry.attachmentMimeType = undefined;
          entry.attachmentDataUrl = undefined;
        }

        entry.note =
          note !== undefined ? String(note).trim() || undefined : entry.note;
        entry.referenceUrl =
          referenceUrl !== undefined
            ? String(referenceUrl).trim() || undefined
            : entry.referenceUrl;

        if (
          shareToForum &&
          (entry.note || entry.referenceUrl || entry.attachmentDataUrl)
        ) {
          const attachments: ForumAttachment[] = [];
          if (
            entry.attachmentDataUrl &&
            (entry.attachmentMimeType === 'application/pdf' ||
              entry.attachmentMimeType === 'image/jpeg' ||
              entry.attachmentMimeType === 'image/png')
          ) {
            attachments.push({
              id: `att-${Date.now()}`,
              name: entry.attachmentName || 'lampiran',
              mimeType: entry.attachmentMimeType,
              size: Math.round(entry.attachmentDataUrl.length * 0.75),
              dataUrl: entry.attachmentDataUrl,
            });
          }
          store.forumPosts.unshift({
            id: `fp-${Date.now()}`,
            taskId: task.id,
            taskTitle: task.title,
            courseName: task.courseName,
            authorId: actor.id,
            authorName: actor.name,
            authorNim: actor.nim,
            authorRole: actor.role,
            category: 'share_tugas',
            title: `Share Tugas: ${task.title}`,
            content:
              entry.note ||
              `Pengumpulan tugas ${task.title}${entry.referenceUrl ? '' : ' (terlampir file)'}.`,
            referenceUrl: entry.referenceUrl,
            attachments: attachments.length > 0 ? attachments : undefined,
            upvotedByIds: [],
            createdAt: formatNowWib(),
            replies: [],
          });
        }

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'CREATE_TASK': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menambah tugas mingguan.'},
            {status: 403}
          );
        }

        const {
          weekNumber,
          courseId,
          courseNameCustom,
          title,
          description,
          dueDate,
          priority,
          attachmentUrl,
          sendTelegramNow,
        } = body;

        if (!title?.trim() || !description?.trim() || !dueDate?.trim()) {
          return NextResponse.json(
            {error: 'Judul, deskripsi, dan tenggat waktu tugas wajib diisi.'},
            {status: 400}
          );
        }

        const course = store.schedules.find((s) => s.id === courseId);
        const lecturer = course
          ? store.lecturers.find((l) => l.id === course.lecturerId)
          : undefined;

        const newTask: WeeklyTask = {
          id: `t-${Date.now()}`,
          weekNumber: Number(weekNumber) || 1,
          courseId: course?.id || 'umum',
          courseName:
            course?.courseName || courseNameCustom?.trim() || 'Mata Kuliah Kelas',
          lecturerName: lecturer?.name || 'Dosen Pengampu',
          title: title.trim(),
          description: description.trim(),
          dueDate: dueDate.trim(),
          priority: (priority as TaskPriority) || 'normal',
          createdBy: actor.id,
          attachmentUrl: attachmentUrl?.trim() || undefined,
          completions: [],
          lastTelegramReminderAt: sendTelegramNow ? formatNowWib() : undefined,
        };

        store.tasks.unshift(newTask);

        if (sendTelegramNow) {
          const reminderText = formatTelegramTaskReminder(
            newTask,
            store.members,
            store.className,
            webUrl
          );
          const tgResult = await dispatchTelegramNotifications({
            text: reminderText,
            botToken: store.telegramConfig.botToken,
            groupChatId: store.telegramConfig.chatId,
            memberChatIds: store.members
              .map((m) => m.telegramChatId || '')
              .filter(Boolean),
          });

          store.telegramLogs.unshift({
            id: `tg-${Date.now()}`,
            type: 'task_reminder',
            senderTitle: `${actor.name} (${actor.jabatan})`,
            text: reminderText,
            timestamp: formatNowWib(),
            deliveredViaRealApi: tgResult.delivered,
            chatTarget: tgResult.targetLabel,
          });
        }

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'DELETE_TASK': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menghapus tugas.'},
            {status: 403}
          );
        }
        const {taskId} = body;
        store.tasks = store.tasks.filter((t) => t.id !== taskId);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'SEND_TASK_REMINDER_TELEGRAM': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengirim pengingat tugas.'},
            {status: 403}
          );
        }
        const {taskId} = body;
        const task = store.tasks.find((t) => t.id === taskId);
        if (!task) {
          return NextResponse.json(
            {error: 'Tugas tidak ditemukan.'},
            {status: 404}
          );
        }

        const nowLabel = formatNowWib();
        task.lastTelegramReminderAt = nowLabel;

        const reminderText = formatTelegramTaskReminder(
          task,
          store.members,
          store.className,
          webUrl
        );
        const tgResult = await dispatchTelegramNotifications({
          text: reminderText,
          botToken: store.telegramConfig.botToken,
          groupChatId: store.telegramConfig.chatId,
          memberChatIds: store.members
            .map((m) => m.telegramChatId || '')
            .filter(Boolean),
        });

        store.telegramLogs.unshift({
          id: `tg-${Date.now()}`,
          type: 'task_reminder',
          senderTitle: `${actor.name} (${actor.jabatan})`,
          text: reminderText,
          timestamp: nowLabel,
          deliveredViaRealApi: tgResult.delivered,
          chatTarget: tgResult.targetLabel,
        });

        await saveClassStore(store);
        return NextResponse.json({
          data: sanitizeClassState(store),
          meta: {telegramStatus: tgResult.detail},
        });
      }

      case 'CREATE_BROADCAST': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengirim Broadcast.'},
            {status: 403}
          );
        }

        const {
          title,
          content,
          category,
          sendToTelegram,
          customBotToken,
          customChatId,
        } = body;

        if (!title?.trim() || !content?.trim()) {
          return NextResponse.json(
            {error: 'Judul dan isi pesan broadcast wajib diisi.'},
            {status: 400}
          );
        }

        const nowLabel = formatNowWib();
        const categoryMap: Record<BroadcastCategory, string> = {
          info_penting: 'Info Penting Kelas',
          perubahan_jadwal: 'Perubahan Jadwal Kuliah',
          pengingat_tugas: 'Pengingat Tugas',
          info_ujian: 'Informasi Kuis & Ujian',
        };
        const catKey: BroadcastCategory = category || 'info_penting';

        let telegramStatusText = 'Hanya dipublikasikan di halaman Broadcast web';

        if (sendToTelegram !== false) {
          const formattedText = formatTelegramBroadcastMessage({
            title: title.trim(),
            categoryLabel: categoryMap[catKey] || 'Info Penting Kelas',
            senderName: actor.name,
            senderJabatan: actor.jabatan,
            className: store.className,
            webUrl,
          });

          const tgResult = await dispatchTelegramNotifications({
            text: formattedText,
            botToken: customBotToken?.trim() || store.telegramConfig.botToken,
            groupChatId: customChatId?.trim() || store.telegramConfig.chatId,
            memberChatIds: store.members
              .map((m) => m.telegramChatId || '')
              .filter(Boolean),
            webUrl,
          });
          telegramStatusText = tgResult.detail;

          store.telegramLogs.unshift({
            id: `tg-${Date.now()}`,
            type: 'broadcast',
            senderTitle: `${actor.name} (${actor.jabatan})`,
            text: formattedText,
            timestamp: nowLabel,
            deliveredViaRealApi: tgResult.delivered,
            chatTarget: tgResult.targetLabel,
          });
        }

        store.broadcasts.unshift({
          id: `b-${Date.now()}`,
          title: title.trim(),
          content: content.trim(),
          category: catKey,
          senderId: actor.id,
          senderName: actor.name,
          senderRole: actor.role,
          sentToTelegram: sendToTelegram !== false,
          telegramStatusText,
          createdAt: nowLabel,
        });

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'CREATE_FORUM_POST': {
        const {
          taskId,
          category,
          title,
          content,
          referenceUrl,
          codeSnippet,
          attachments,
        } = body;

        const allowedMimePrefixes: Record<
          ForumAttachment['mimeType'],
          string
        > = {
          'image/png': 'data:image/png;base64,',
          'image/jpeg': 'data:image/jpeg;base64,',
          'application/pdf': 'data:application/pdf;base64,',
        };
        const maxAttachmentBytes = 2 * 1024 * 1024;
        const maxAttachmentsCount = 3;
        const validatedAttachments: ForumAttachment[] = [];

        if (Array.isArray(attachments)) {
          if (attachments.length > maxAttachmentsCount) {
            return NextResponse.json(
              {error: `Maksimal ${maxAttachmentsCount} lampiran file per postingan.`},
              {status: 400}
            );
          }

          for (const rawAtt of attachments) {
            if (!rawAtt || typeof rawAtt !== 'object') {
              return NextResponse.json(
                {error: 'Format lampiran file tidak valid.'},
                {status: 400}
              );
            }
            const attName =
              typeof rawAtt.name === 'string' ? rawAtt.name.trim() : '';
            const attMime = rawAtt.mimeType as ForumAttachment['mimeType'];
            const attDataUrl =
              typeof rawAtt.dataUrl === 'string' ? rawAtt.dataUrl : '';
            const attSize =
              typeof rawAtt.size === 'number' ? rawAtt.size : 0;

            const expectedPrefix = allowedMimePrefixes[attMime];
            if (
              !attName ||
              !expectedPrefix ||
              !attDataUrl.startsWith(expectedPrefix)
            ) {
              return NextResponse.json(
                {error: 'Lampiran hanya mendukung file PNG, JPG, atau PDF.'},
                {status: 400}
              );
            }
            if (
              attSize <= 0 ||
              attSize > maxAttachmentBytes ||
              attDataUrl.length > 3 * 1024 * 1024
            ) {
              return NextResponse.json(
                {error: 'Ukuran setiap file lampiran maksimal 2 MB.'},
                {status: 400}
              );
            }

            validatedAttachments.push({
              id:
                typeof rawAtt.id === 'string' && rawAtt.id.trim()
                  ? rawAtt.id.trim()
                  : `att-${Date.now()}-${validatedAttachments.length}`,
              name: attName,
              mimeType: attMime,
              size: attSize,
              dataUrl: attDataUrl,
            });
          }
        }

        const trimmedContent = typeof content === 'string' ? content.trim() : '';
        if (!trimmedContent && validatedAttachments.length === 0) {
          return NextResponse.json(
            {error: 'Isi pembahasan atau lampiran file wajib diisi.'},
            {status: 400}
          );
        }

        const task = store.tasks.find((t) => t.id === taskId);

        store.forumPosts.unshift({
          id: `fp-${Date.now()}`,
          taskId: task?.id || 'umum',
          taskTitle: task?.title || 'Diskusi Umum Kelas',
          courseName: task?.courseName || store.className,
          authorId: actor.id,
          authorName: actor.name,
          authorNim: actor.nim,
          authorRole: actor.role,
          category: (category as ForumCategory) || 'share_tugas',
          title:
            typeof title === 'string' && title.trim()
              ? title.trim()
              : task?.title || actor.name,
          content: trimmedContent,
          referenceUrl: referenceUrl?.trim() || undefined,
          codeSnippet: codeSnippet?.trim() || undefined,
          attachments:
            validatedAttachments.length > 0 ? validatedAttachments : undefined,
          upvotedByIds: [],
          createdAt: formatNowWib(),
          replies: [],
        });

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'ADD_FORUM_REPLY': {
        const {postId, content} = body;
        if (!content?.trim()) {
          return NextResponse.json(
            {error: 'Komentar balasan tidak boleh kosong.'},
            {status: 400}
          );
        }

        const post = store.forumPosts.find((p) => p.id === postId);
        if (!post) {
          return NextResponse.json(
            {error: 'Topik forum tidak ditemukan.'},
            {status: 404}
          );
        }

        post.replies.push({
          id: `fr-${Date.now()}`,
          authorId: actor.id,
          authorName: actor.name,
          authorNim: actor.nim,
          authorRole: actor.role,
          content: content.trim(),
          createdAt: formatNowWib(),
        });

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'TOGGLE_FORUM_UPVOTE': {
        const {postId} = body;
        const post = store.forumPosts.find((p) => p.id === postId);
        if (!post) {
          return NextResponse.json(
            {error: 'Topik forum tidak ditemukan.'},
            {status: 404}
          );
        }

        const hasUpvoted = post.upvotedByIds.includes(actor.id);
        if (hasUpvoted) {
          post.upvotedByIds = post.upvotedByIds.filter((id) => id !== actor.id);
        } else {
          post.upvotedByIds.push(actor.id);
        }

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'DELETE_FORUM_POST': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menghapus postingan forum.'},
            {status: 403}
          );
        }
        const {postId} = body;
        store.forumPosts = store.forumPosts.filter((p) => p.id !== postId);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'DELETE_BROADCAST': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menghapus riwayat broadcast.'},
            {status: 403}
          );
        }
        const {broadcastId} = body;
        store.broadcasts = store.broadcasts.filter(
          (b) => b.id !== broadcastId
        );
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'DELETE_TELEGRAM_LOG': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menghapus riwayat notifikasi.'},
            {status: 403}
          );
        }
        const {logId, clearAll} = body;
        if (clearAll) {
          store.telegramLogs = [];
        } else {
          store.telegramLogs = store.telegramLogs.filter(
            (l) => l.id !== logId
          );
        }
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'ADD_MEMBER': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menambahkan anggota kelas.'},
            {status: 403}
          );
        }

        const {
          nim,
          name,
          password,
          role,
          jabatan,
          telegramUsername,
          telegramChatId,
          email,
          phone,
        } = body;

        if (!nim?.trim() || !name?.trim() || !password || String(password).length < 4) {
          return NextResponse.json(
            {error: 'NIM, Nama Lengkap, dan Password (minimal 4 karakter) wajib diisi.'},
            {status: 400}
          );
        }

        if (
          store.members.some(
            (m) => m.nim.toLowerCase() === nim.trim().toLowerCase()
          )
        ) {
          return NextResponse.json(
            {error: `Mahasiswa dengan NIM ${nim.trim()} sudah terdaftar.`},
            {status: 400}
          );
        }

        const initials = name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w: string) => w[0]?.toUpperCase() || '')
          .join('');

        const memberRole: RoleType = role === 'pengurus' ? 'pengurus' : 'anggota';
        let resolvedJabatan = 'Anggota Kelas';
        if (memberRole === 'pengurus') {
          const check = resolvePengurusJabatan(store.members, jabatan);
          if (check.error || !check.jabatan) {
            return NextResponse.json(
              {error: check.error || 'Kuota jabatan pengurus sudah penuh.'},
              {status: 400}
            );
          }
          resolvedJabatan = check.jabatan;
        }

        const newMember: ClassMember = {
          id: `m-${Date.now()}`,
          nim: nim.trim(),
          name: name.trim(),
          role: memberRole,
          jabatan: resolvedJabatan,
          telegramUsername: telegramUsername?.trim() || '-',
          telegramChatId: telegramChatId?.trim() || undefined,
          email: email?.trim() || `${nim.trim()}@mahasiswa.ac.id`,
          phone: phone?.trim() || '-',
          avatarInitials: initials || 'MH',
          passwordHash: hashPassword(String(password)),
        };

        store.members.push(newMember);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'UPDATE_MEMBER_ROLE': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengubah role anggota.'},
            {status: 403}
          );
        }
        const {memberId, role, jabatan} = body;
        const target = store.members.find((m) => m.id === memberId);
        if (!target) {
          return NextResponse.json(
            {error: 'Anggota tidak ditemukan.'},
            {status: 404}
          );
        }
        if (target.id === actor.id && role !== 'pengurus') {
          return NextResponse.json(
            {error: 'Anda tidak dapat menurunkan role akun Anda sendiri.'},
            {status: 400}
          );
        }
        const nextRole: RoleType = role === 'pengurus' ? 'pengurus' : 'anggota';
        let nextJabatan = 'Anggota Kelas';
        if (nextRole === 'pengurus') {
          const check = resolvePengurusJabatan(
            store.members,
            jabatan,
            target.id
          );
          if (check.error || !check.jabatan) {
            return NextResponse.json(
              {error: check.error || 'Kuota jabatan pengurus sudah penuh.'},
              {status: 400}
            );
          }
          nextJabatan = check.jabatan;
        }
        target.role = nextRole;
        target.jabatan = nextJabatan;

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'DELETE_MEMBER': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menghapus anggota.'},
            {status: 403}
          );
        }
        const {memberId} = body;
        if (memberId === actor.id) {
          return NextResponse.json(
            {error: 'Tidak dapat menghapus akun yang sedang login.'},
            {status: 400}
          );
        }
        store.members = store.members.filter((m) => m.id !== memberId);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'ADD_LECTURER': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menambah data dosen pengampu.'},
            {status: 403}
          );
        }

        const {nidn, name, courses, email, phone, officeRoom, consultationHours} =
          body;
        if (!nidn?.trim() || !name?.trim()) {
          return NextResponse.json(
            {error: 'NIDN dan Nama Dosen wajib diisi.'},
            {status: 400}
          );
        }

        const newLecturer: Lecturer = {
          id: `l-${Date.now()}`,
          nidn: nidn.trim(),
          name: name.trim(),
          courses: Array.isArray(courses)
            ? courses
            : String(courses || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
          email: email?.trim() || '-',
          phone: phone?.trim() || '-',
          officeRoom: officeRoom?.trim() || '-',
          consultationHours: consultationHours?.trim() || '-',
        };

        store.lecturers.push(newLecturer);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'UPDATE_LECTURER': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengubah data dosen.'},
            {status: 403}
          );
        }
        const {lecturerId, nidn, name, courses, officeRoom} = body;
        const target = store.lecturers.find((l) => l.id === lecturerId);
        if (!target) {
          return NextResponse.json(
            {error: 'Data dosen tidak ditemukan.'},
            {status: 404}
          );
        }
        if (!nidn?.trim() || !name?.trim()) {
          return NextResponse.json(
            {error: 'NIDN dan Nama Dosen wajib diisi.'},
            {status: 400}
          );
        }
        target.nidn = String(nidn).trim();
        target.name = String(name).trim();
        target.courses = String(courses || '')
          .split(',')
          .map((c: string) => c.trim())
          .filter(Boolean);
        target.officeRoom = String(officeRoom || '').trim() || '-';

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'DELETE_LECTURER': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menghapus data dosen.'},
            {status: 403}
          );
        }
        const {lecturerId} = body;
        store.lecturers = store.lecturers.filter((l) => l.id !== lecturerId);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'ADD_SCHEDULE': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menambah jadwal kuliah.'},
            {status: 403}
          );
        }

        const {
          courseCode,
          courseName,
          lecturerId,
          dayOfWeek,
          startTime,
          endTime,
          room,
          sks,
        } = body;

        if (!courseName?.trim() || !room?.trim()) {
          return NextResponse.json(
            {error: 'Nama Mata Kuliah dan Ruangan wajib diisi.'},
            {status: 400}
          );
        }

        const newSchedule: CourseSchedule = {
          id: `c-${Date.now()}`,
          courseCode: courseCode.trim(),
          courseName: courseName.trim(),
          lecturerId: lecturerId || store.lecturers[0]?.id || '',
          dayOfWeek: dayOfWeek || 'Senin',
          startTime: startTime || '08:00',
          endTime: endTime || '10:30',
          room: room.trim(),
          sks: Number(sks) || 3,
          semester: 7,
        };

        store.schedules.push(newSchedule);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'UPDATE_SCHEDULE': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengubah jadwal kuliah.'},
            {status: 403}
          );
        }
        const {
          scheduleId,
          courseName,
          lecturerId,
          dayOfWeek,
          startTime,
          endTime,
          room,
          sks,
        } = body;

        const target = store.schedules.find((s) => s.id === scheduleId);
        if (!target) {
          return NextResponse.json(
            {error: 'Jadwal kuliah tidak ditemukan.'},
            {status: 404}
          );
        }
        if (!courseName?.trim() || !room?.trim()) {
          return NextResponse.json(
            {error: 'Nama Mata Kuliah dan Ruangan wajib diisi.'},
            {status: 400}
          );
        }

        target.courseName = String(courseName).trim();
        target.lecturerId = String(lecturerId ?? target.lecturerId);
        target.dayOfWeek =
          (dayOfWeek as CourseSchedule['dayOfWeek']) || target.dayOfWeek;
        target.startTime = String(startTime || target.startTime);
        target.endTime = String(endTime || target.endTime);
        target.room = String(room).trim();
        target.sks = Number(sks) || target.sks;

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'DELETE_SCHEDULE': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menghapus jadwal.'},
            {status: 403}
          );
        }
        const {scheduleId} = body;
        store.schedules = store.schedules.filter((s) => s.id !== scheduleId);
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'CREATE_ATTENDANCE_SESSION': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat membuka sesi absensi.'},
            {status: 403}
          );
        }
        const {courseId, courseName, meetingNumber, date, topic} = body;
        if (!topic?.trim()) {
          return NextResponse.json(
            {error: 'Topik pertemuan absensi wajib diisi.'},
            {status: 400}
          );
        }
        const course = store.schedules.find((s) => s.id === courseId);
        store.attendanceSessions.unshift({
          id: `att-${Date.now()}`,
          courseId: course?.id || courseId || 'umum',
          courseName:
            course?.courseName || courseName?.trim() || 'Pertemuan Kelas',
          meetingNumber: Number(meetingNumber) || 1,
          date:
            date?.trim() ||
            new Intl.DateTimeFormat('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              timeZone: 'Asia/Jakarta',
            }).format(new Date()),
          topic: topic.trim(),
          isOpen: true,
          records: [],
        });

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'TOGGLE_ATTENDANCE_SESSION': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menutup/membuka sesi absensi.'},
            {status: 403}
          );
        }
        const {sessionId} = body;
        const session = store.attendanceSessions.find((s) => s.id === sessionId);
        if (!session) {
          return NextResponse.json(
            {error: 'Sesi absensi tidak ditemukan.'},
            {status: 404}
          );
        }
        session.isOpen = !session.isOpen;
        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'SUBMIT_ATTENDANCE': {
        const {sessionId, status, note} = body;
        const session = store.attendanceSessions.find(
          (s) => s.id === sessionId
        );
        if (!session) {
          return NextResponse.json(
            {error: 'Sesi absensi tidak ditemukan.'},
            {status: 404}
          );
        }
        if (!session.isOpen) {
          return NextResponse.json(
            {error: 'Sesi absensi sudah ditutup.'},
            {status: 400}
          );
        }

        const timeStr = new Intl.DateTimeFormat('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: 'Asia/Jakarta',
        }).format(new Date()).replace('.', ':') + ' WIB';

        const existingIdx = session.records.findIndex(
          (r) => r.memberId === actor.id
        );
        const nextRecord = {
          memberId: actor.id,
          status: (status as AttendanceStatus) || 'Hadir',
          timestamp: timeStr,
          note: note?.trim() || undefined,
        };

        if (existingIdx >= 0) {
          session.records[existingIdx] = nextRecord;
        } else {
          session.records.push(nextRecord);
        }

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'SAVE_GENERATED_GROUPS': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menyimpan & membagikan kelompok.'},
            {status: 403}
          );
        }
        const {courseName, title, groups, shareToTelegram} = body;

        const savedItem = {
          id: `sg-${Date.now()}`,
          courseName: courseName || 'Mata Kuliah Kelas',
          title: title || 'Pembagian Kelompok Tugas',
          createdAt: formatNowWib(),
          groups,
        };

        store.savedGroups.unshift(savedItem);

        if (shareToTelegram && Array.isArray(groups)) {
          const tgText = [
            `👥 PEMBAGIAN KELOMPOK — Kelas ${store.className}`,
            `📚 ${savedItem.courseName} — ${savedItem.title}`,
            `🔗 Cek daftar kelompok lengkap di web kelas: ${webUrl}`,
          ].join('\n');

          const tgResult = await dispatchTelegramNotifications({
            text: tgText,
            botToken: store.telegramConfig.botToken,
            groupChatId: store.telegramConfig.chatId,
            memberChatIds: store.members
              .map((m) => m.telegramChatId || '')
              .filter(Boolean),
          });

          store.telegramLogs.unshift({
            id: `tg-${Date.now()}`,
            type: 'group_share',
            senderTitle: `${actor.name} (${actor.jabatan})`,
            text: tgText,
            timestamp: formatNowWib(),
            deliveredViaRealApi: tgResult.delivered,
            chatTarget: tgResult.targetLabel,
          });
        }

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'UPDATE_TELEGRAM_CONFIG': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengubah pengaturan notifikasi Telegram.'},
            {status: 403}
          );
        }
        const {
          botName,
          botUsername,
          chatId,
          botToken,
          connectedGroupTitle,
          autoRemindHMinus1,
          webAppUrl,
        } = body;

        const nextToken =
          botToken && String(botToken).trim()
            ? String(botToken).trim()
            : store.telegramConfig.botToken;

        let resolvedBotName = botName?.trim() || store.telegramConfig.botName;
        let resolvedBotUsername =
          botUsername !== undefined
            ? String(botUsername).trim()
            : store.telegramConfig.botUsername;

        if (botToken && String(botToken).trim()) {
          try {
            const meRes = await fetch(
              `https://api.telegram.org/bot${String(botToken).trim()}/getMe`
            );
            const meJson = await meRes.json();
            if (meRes.ok && meJson?.ok && meJson?.result?.username) {
              resolvedBotUsername = `@${meJson.result.username}`;
              if (meJson.result.first_name) {
                resolvedBotName = String(meJson.result.first_name);
              }
            }
          } catch {
            // Keep existing botName/botUsername if getMe fails
          }
        }

        store.telegramConfig = {
          ...store.telegramConfig,
          botName: resolvedBotName,
          botUsername: resolvedBotUsername,
          chatId:
            chatId !== undefined
              ? String(chatId).trim()
              : store.telegramConfig.chatId,
          botToken: nextToken,
          hasCustomToken: Boolean(
            nextToken || process.env.TELEGRAM_BOT_TOKEN
          ),
          connectedGroupTitle:
            connectedGroupTitle?.trim() ||
            store.telegramConfig.connectedGroupTitle,
          webAppUrl:
            webAppUrl !== undefined
              ? String(webAppUrl).trim()
              : store.telegramConfig.webAppUrl,
          autoRemindHMinus1:
            typeof autoRemindHMinus1 === 'boolean'
              ? autoRemindHMinus1
              : store.telegramConfig.autoRemindHMinus1,
        };

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'SEND_DIRECT_MESSAGE': {
        const {receiverId, content} = body;
        if (!receiverId || !content?.trim()) {
          return NextResponse.json(
            {error: 'Penerima dan isi pesan wajib diisi.'},
            {status: 400}
          );
        }
        const receiver = store.members.find((m) => m.id === receiverId);
        if (!receiver) {
          return NextResponse.json(
            {error: 'Penerima tidak ditemukan.'},
            {status: 404}
          );
        }
        if (!Array.isArray(store.directMessages)) {
          store.directMessages = [];
        }
        store.directMessages.push({
          id: `dm-${Date.now()}`,
          senderId: actor.id,
          receiverId: receiver.id,
          content: content.trim(),
          createdAt: formatNowWib(),
          read: false,
        });
        await saveClassStore(store);

        const dmToken = (
          store.telegramConfig.botToken ||
          process.env.TELEGRAM_BOT_TOKEN ||
          ''
        ).trim();
        if (dmToken && receiver.telegramChatId) {
          const preview =
            content.trim().length > 180
              ? `${content.trim().slice(0, 177)}...`
              : content.trim();
          await dispatchTelegramNotifications({
            text: `💬 <b>Pesan Baru di JalurKelas (${store.className})</b>\nDari: <b>${actor.name}</b>\n\n"${preview}"`,
            botToken: dmToken,
            memberChatIds: [receiver.telegramChatId],
            webUrl,
          });
        }

        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'MARK_DM_READ': {
        const {peerId} = body;
        if (!Array.isArray(store.directMessages)) {
          store.directMessages = [];
        }
        let changed = false;
        for (const msg of store.directMessages) {
          if (
            msg.senderId === peerId &&
            msg.receiverId === actor.id &&
            !msg.read
          ) {
            msg.read = true;
            changed = true;
          }
        }
        if (changed) {
          await saveClassStore(store);
        }
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'UPDATE_OWN_PROFILE': {
        const {
          name,
          avatarUrl,
          newPassword,
          nim,
          telegramChatId,
          telegramUsername,
          jabatan,
        } = body;

        if (!name?.trim()) {
          return NextResponse.json(
            {error: 'Nama lengkap tidak boleh kosong.'},
            {status: 400}
          );
        }

        if (newPassword && String(newPassword).length < 4) {
          return NextResponse.json(
            {error: 'Password baru minimal 4 karakter.'},
            {status: 400}
          );
        }

        actor.name = name.trim();
        actor.avatarInitials =
          actor.name
            .split(/\s+/)
            .slice(0, 2)
            .map((w: string) => w[0]?.toUpperCase() || '')
            .join('') || actor.avatarInitials;

        if (avatarUrl !== undefined) {
          actor.avatarUrl = String(avatarUrl).trim() || undefined;
        }

        if (newPassword && String(newPassword).length >= 4) {
          actor.passwordHash = hashPassword(String(newPassword));
        }

        // Only Pengurus can edit NIM, Telegram Chat ID, Telegram Username, and Jabatan
        if (canManageClass(actor.role)) {
          if (nim && String(nim).trim()) {
            const nextNim = String(nim).trim();
            const duplicate = store.members.some(
              (m) =>
                m.id !== actor.id &&
                m.nim.toLowerCase() === nextNim.toLowerCase()
            );
            if (duplicate) {
              return NextResponse.json(
                {error: `NIM ${nextNim} sudah digunakan anggota lain.`},
                {status: 400}
              );
            }
            actor.nim = nextNim;
          }
          if (telegramChatId !== undefined) {
            actor.telegramChatId = String(telegramChatId).trim() || undefined;
          }
          if (telegramUsername !== undefined) {
            actor.telegramUsername = String(telegramUsername).trim() || '-';
          }
          if (jabatan && String(jabatan).trim()) {
            actor.jabatan = String(jabatan).trim();
          }
        }

        await saveClassStore(store);
        const safeState = sanitizeClassState(store);
        const safeUser =
          safeState.members.find((m) => m.id === actor.id) || null;
        return NextResponse.json({
          data: safeState,
          currentUser: safeUser,
        });
      }

      case 'UPDATE_MEMBER_BY_PENGURUS': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengubah data anggota.'},
            {status: 403}
          );
        }
        const {
          memberId,
          nim,
          name,
          role,
          jabatan,
          telegramUsername,
          telegramChatId,
          newPassword,
        } = body;

        const target = store.members.find((m) => m.id === memberId);
        if (!target) {
          return NextResponse.json(
            {error: 'Anggota tidak ditemukan.'},
            {status: 404}
          );
        }
        if (!nim?.trim() || !name?.trim()) {
          return NextResponse.json(
            {error: 'NIM dan Nama Lengkap wajib diisi.'},
            {status: 400}
          );
        }

        const nextNim = String(nim).trim();
        if (
          store.members.some(
            (m) =>
              m.id !== target.id &&
              m.nim.toLowerCase() === nextNim.toLowerCase()
          )
        ) {
          return NextResponse.json(
            {error: `NIM ${nextNim} sudah terdaftar.`},
            {status: 400}
          );
        }

        if (newPassword && String(newPassword).length < 4) {
          return NextResponse.json(
            {error: 'Password baru minimal 4 karakter.'},
            {status: 400}
          );
        }

        target.nim = nextNim;
        target.name = name.trim();
        target.avatarInitials =
          target.name
            .split(/\s+/)
            .slice(0, 2)
            .map((w: string) => w[0]?.toUpperCase() || '')
            .join('') || target.avatarInitials;

        const nextRole =
          target.id !== actor.id
            ? role === 'pengurus'
              ? 'pengurus'
              : 'anggota'
            : target.role;

        let nextJabatan = 'Anggota Kelas';
        if (nextRole === 'pengurus') {
          const check = resolvePengurusJabatan(
            store.members,
            jabatan,
            target.id
          );
          if (check.error || !check.jabatan) {
            return NextResponse.json(
              {error: check.error || 'Kuota jabatan pengurus sudah penuh.'},
              {status: 400}
            );
          }
          nextJabatan = check.jabatan;
        }

        target.role = nextRole;
        target.jabatan = nextJabatan;
        if (telegramUsername !== undefined) {
          target.telegramUsername = String(telegramUsername).trim() || '-';
        }
        if (telegramChatId !== undefined) {
          target.telegramChatId = String(telegramChatId).trim() || undefined;
        }
        if (newPassword && String(newPassword).length >= 4) {
          target.passwordHash = hashPassword(String(newPassword));
        }

        await saveClassStore(store);
        return NextResponse.json({data: sanitizeClassState(store)});
      }

      case 'SYNC_TELEGRAM_CHATS': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat menyinkronkan Chat ID Telegram.'},
            {status: 403}
          );
        }
        const token = (
          body.customBotToken ||
          store.telegramConfig.botToken ||
          process.env.TELEGRAM_BOT_TOKEN ||
          ''
        ).trim();

        if (!token) {
          return NextResponse.json(
            {error: 'Bot Token Telegram belum diisi.'},
            {status: 400}
          );
        }

        try {
          const tgRes = await fetch(
            `https://api.telegram.org/bot${token}/getUpdates`
          );
          const tgJson = await tgRes.json();
          if (!tgRes.ok || !tgJson.ok || !Array.isArray(tgJson.result)) {
            return NextResponse.json(
              {
                error:
                  tgJson.description ||
                  'Gagal mengambil data dari Telegram API.',
              },
              {status: 400}
            );
          }

          let linkedCount = 0;
          for (const upd of tgJson.result) {
            const msg = upd.message || upd.my_chat_member;
            const chat = msg?.chat;
            const from = msg?.from;
            if (!chat?.id) continue;

            const chatIdStr = String(chat.id);
            const textStr = String(msg?.text || '').trim();
            const tgUsername = String(from?.username || '')
              .toLowerCase()
              .replace(/^@/, '');

            // Match /start verify_<token>, /start <NIM>, or matching @username for private chats
            if (chat.type === 'private') {
              const startMatch = textStr.match(/^\/start\s+(\S+)/i);
              const startParam = startMatch ? startMatch[1] : '';
              const verifiedMemberId = startParam
                ? verifyTelegramVerifyCode(startParam)
                : null;
              const targetNim =
                startParam && !verifiedMemberId ? startParam.toLowerCase() : '';

              for (const m of store.members) {
                const mNim = m.nim.toLowerCase();
                const mUser = (m.telegramUsername || '')
                  .toLowerCase()
                  .replace(/^@/, '');
                if (
                  (verifiedMemberId && m.id === verifiedMemberId) ||
                  (targetNim && mNim === targetNim) ||
                  (tgUsername && mUser && mUser === tgUsername)
                ) {
                  if (m.telegramChatId !== chatIdStr) {
                    m.telegramChatId = chatIdStr;
                    linkedCount += 1;
                  }
                  if (
                    tgUsername &&
                    (!m.telegramUsername || m.telegramUsername === '-')
                  ) {
                    m.telegramUsername = `@${tgUsername}`;
                  }
                }
              }
            }
          }

          await saveClassStore(store);
          const connectedTotal = store.members.filter(
            (m) => Boolean(m.telegramChatId)
          ).length;

          return NextResponse.json({
            data: sanitizeClassState(store),
            meta: {
              linkedCount,
              connectedTotal,
              totalMembers: store.members.length,
            },
          });
        } catch {
          return NextResponse.json(
            {error: 'Gagal menghubungi api.telegram.org.'},
            {status: 502}
          );
        }
      }

      case 'GET_TELEGRAM_VERIFY_LINK': {
        const requestedId =
          canManageClass(actor.role) && body.memberId
            ? String(body.memberId)
            : actor.id;
        const target = store.members.find((m) => m.id === requestedId);
        if (!target) {
          return NextResponse.json(
            {error: 'Anggota tidak ditemukan.'},
            {status: 404}
          );
        }
        const botUsernameRaw = (store.telegramConfig.botUsername || '')
          .trim()
          .replace(/^@/, '');
        const code = createTelegramVerifyCode(target.id);
        const verifyUrl = botUsernameRaw
          ? `https://t.me/${botUsernameRaw}?start=${code}`
          : '';
        const hasBotToken = Boolean(
          (
            store.telegramConfig.botToken ||
            process.env.TELEGRAM_BOT_TOKEN ||
            ''
          ).trim()
        );
        return NextResponse.json({
          verifyUrl,
          botUsername: botUsernameRaw ? `@${botUsernameRaw}` : '',
          code,
          hasBotToken,
          isConnected: Boolean(target.telegramChatId),
          telegramChatId: target.telegramChatId || '',
        });
      }

      case 'VERIFY_MY_TELEGRAM': {
        const token = (
          store.telegramConfig.botToken ||
          process.env.TELEGRAM_BOT_TOKEN ||
          ''
        ).trim();
        if (!token) {
          return NextResponse.json(
            {
              error:
                'Bot Token Telegram belum diatur oleh Pengurus di menu Broadcast Telegram.',
            },
            {status: 400}
          );
        }

        // Reload fresh state in case webhook already updated it
        if (actor.telegramChatId) {
          return NextResponse.json({
            verified: true,
            telegramChatId: actor.telegramChatId,
            data: sanitizeClassState(store),
          });
        }

        try {
          const tgRes = await fetch(
            `https://api.telegram.org/bot${token}/getUpdates?limit=100`
          );
          const tgJson = await tgRes.json();
          if (!tgRes.ok || !tgJson.ok || !Array.isArray(tgJson.result)) {
            const desc = String(tgJson?.description || '');
            if (desc.toLowerCase().includes('webhook')) {
              return NextResponse.json(
                {
                  error:
                    'Mode Webhook aktif. Cukup klik Start di Telegram lalu refresh halaman ini.',
                },
                {status: 400}
              );
            }
            return NextResponse.json(
              {error: desc || 'Gagal memeriksa update dari Telegram API.'},
              {status: 400}
            );
          }

          let matchedChatId = '';
          let matchedUsername = '';
          const actorNim = actor.nim.toLowerCase();
          const actorUser = (actor.telegramUsername || '')
            .toLowerCase()
            .replace(/^@/, '');

          for (const upd of tgJson.result) {
            const msg = upd.message;
            const chat = msg?.chat;
            if (!chat?.id || chat.type !== 'private') continue;
            const textStr = String(msg?.text || '').trim();
            const startMatch = textStr.match(/^\/start\s+(\S+)/i);
            const startParam = startMatch ? startMatch[1] : '';
            const verifiedMemberId = startParam
              ? verifyTelegramVerifyCode(startParam)
              : null;
            const tgUser = String(msg?.from?.username || '')
              .toLowerCase()
              .replace(/^@/, '');

            if (
              verifiedMemberId === actor.id ||
              (startParam && startParam.toLowerCase() === actorNim) ||
              (tgUser && actorUser && tgUser === actorUser)
            ) {
              matchedChatId = String(chat.id);
              matchedUsername = tgUser ? `@${tgUser}` : '';
            }
          }

          if (!matchedChatId) {
            return NextResponse.json({
              verified: false,
              message:
                'Belum ditemukan klik Start dari akun Anda. Pastikan Anda sudah membuka link bot lalu tekan tombol Start di Telegram.',
            });
          }

          actor.telegramChatId = matchedChatId;
          if (
            matchedUsername &&
            (!actor.telegramUsername || actor.telegramUsername === '-')
          ) {
            actor.telegramUsername = matchedUsername;
          }
          await saveClassStore(store);

          await dispatchTelegramNotifications({
            text: `✅ <b>Verifikasi Berhasil!</b>\n\nHalo <b>${actor.name}</b> (NIM: <code>${actor.nim}</code>), akun JalurKelas Anda berhasil terhubung. Mulai sekarang notifikasi tugas & pengingat kelas akan dikirim ke chat ini.`,
            botToken: token,
            memberChatIds: [matchedChatId],
            webUrl,
          });

          return NextResponse.json({
            verified: true,
            telegramChatId: matchedChatId,
            data: sanitizeClassState(store),
          });
        } catch {
          return NextResponse.json(
            {error: 'Gagal menghubungi api.telegram.org.'},
            {status: 502}
          );
        }
      }

      case 'REGISTER_TELEGRAM_WEBHOOK': {
        if (!canManageClass(actor.role)) {
          return NextResponse.json(
            {error: 'Hanya Pengurus yang dapat mengatur Webhook Telegram.'},
            {status: 403}
          );
        }
        const token = (
          store.telegramConfig.botToken ||
          process.env.TELEGRAM_BOT_TOKEN ||
          ''
        ).trim();
        if (!token) {
          return NextResponse.json(
            {error: 'Bot Token Telegram belum dikonfigurasi.'},
            {status: 400}
          );
        }
        if (!webUrl.startsWith('https://')) {
          return NextResponse.json(
            {
              error:
                'Webhook Telegram wajib menggunakan domain HTTPS (saat sudah di-hosting di Vercel). Untuk localhost, gunakan tombol Cek Verifikasi.',
            },
            {status: 400}
          );
        }
        const webhookUrl = `${webUrl.replace(/\/+$/, '')}/api/telegram-webhook`;
        const tgRes = await fetch(
          `https://api.telegram.org/bot${token}/setWebhook`,
          {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({url: webhookUrl}),
          }
        );
        const tgJson = await tgRes.json();
        if (!tgRes.ok || !tgJson.ok) {
          return NextResponse.json(
            {error: tgJson?.description || 'Gagal mengaktifkan webhook Telegram.'},
            {status: 400}
          );
        }
        return NextResponse.json({ok: true, webhookUrl});
      }

      default:
        return NextResponse.json(
          {error: `Action tidak dikenali: ${action}`},
          {status: 400}
        );
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan pada server JalurKelas',
      },
      {status: 500}
    );
  }
}
