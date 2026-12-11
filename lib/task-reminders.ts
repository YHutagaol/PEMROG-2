import type {ClassStateData, TaskReminderSetting} from './types';

const ID_MONTHS: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  mar: 2,
  maret: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  agu: 7,
  agt: 7,
  agustus: 7,
  aug: 7,
  sep: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
  dec: 11,
};

export function parseTaskDueDate(dueDateStr: string): Date | null {
  const raw = (dueDateStr || '').trim();
  if (!raw) return null;

  // Format: "18 Des 2026, 23:59 WIB" or "18 Des 2026 23:59"
  const idMatch =
    /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2})[:.](\d{2}))?/.exec(
      raw
    );
  if (idMatch) {
    const day = Number(idMatch[1]);
    const monthKey = idMatch[2].toLowerCase();
    const year = Number(idMatch[3]);
    const hour = idMatch[4] ? Number(idMatch[4]) : 23;
    const minute = idMatch[5] ? Number(idMatch[5]) : 59;
    const month = ID_MONTHS[monthKey];
    if (month !== undefined) {
      // Interpret as WIB (UTC+7)
      const utcMs = Date.UTC(year, month, day, hour - 7, minute, 0);
      return new Date(utcMs);
    }
  }

  const fallback = new Date(raw);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function getWibNowParts(): {dateStr: string; minutesOfDay: number; nowMs: number} {
  const now = new Date();
  const wibDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(now)
    .split(':');

  const h = Number(timeParts[0]) || 0;
  const m = Number(timeParts[1]) || 0;
  return {
    dateStr: wibDate,
    minutesOfDay: h * 60 + m,
    nowMs: now.getTime(),
  };
}

function parseTimeToMinutes(timeStr: string): number {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec((timeStr || '').trim());
  if (!match) return 8 * 60;
  const h = Math.min(23, Math.max(0, Number(match[1]) || 0));
  const m = Math.min(59, Math.max(0, Number(match[2]) || 0));
  return h * 60 + m;
}

function getDailySlots(startMinutes: number, timesPerDay: number): number[] {
  const count = Math.min(3, Math.max(1, timesPerDay || 1));
  const step = count === 1 ? 0 : count === 2 ? 360 : 240; // +6h for 2x, +4h for 3x
  const slots: number[] = [];
  for (let i = 0; i < count; i++) {
    slots.push((startMinutes + i * step) % 1440);
  }
  return slots.sort((a, b) => a - b);
}

async function sendDirectTelegram(
  botToken: string,
  chatId: string,
  text: string
): Promise<boolean> {
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function processSmartTaskReminders(
  store: ClassStateData,
  webUrl?: string
): Promise<{sentCount: number; updated: boolean}> {
  const botToken = (
    store.telegramConfig.botToken ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ''
  ).trim();
  if (!botToken) return {sentCount: 0, updated: false};

  if (!store.telegramConfig.memberTaskReminders) {
    store.telegramConfig.memberTaskReminders = {};
  }

  const remindersMap = store.telegramConfig.memberTaskReminders;
  const {dateStr, minutesOfDay, nowMs} = getWibNowParts();
  let sentCount = 0;
  let updated = false;

  const linkLine = webUrl ? `\n🔗 Buka Portal: ${webUrl}` : '';

  for (const task of store.tasks) {
    const dueDate = parseTaskDueDate(task.dueDate);
    const hoursLeft = dueDate ? (dueDate.getTime() - nowMs) / 3600000 : null;
    const isWithinHMinus2 =
      hoursLeft !== null && hoursLeft > 0 && hoursLeft <= 48;

    for (const member of store.members) {
      if (!member.telegramChatId) continue;
      const isCompleted = task.completions.some(
        (c) => c.memberId === member.id
      );
      if (isCompleted) continue;

      if (!remindersMap[member.id]) {
        remindersMap[member.id] = {};
      }
      const currentSetting: TaskReminderSetting = remindersMap[member.id][
        task.id
      ] || {
        enabled: false,
        time: '08:00',
        timesPerDay: 1,
      };

      // 1. Smart Automatic H-2 Deadline Reminder
      if (isWithinHMinus2 && !currentSetting.hMinus2Sent) {
        const ok = await sendDirectTelegram(
          botToken,
          member.telegramChatId,
          `⏰ <b>Pengingat Otomatis H-2 Deadline!</b>\n\nHalo <b>${member.name}</b>, tugas berikut belum Anda selesaikan:\n📌 <b>${task.title}</b> (${task.courseName})\n📅 Tenggat: <b>${task.dueDate}</b>${linkLine}`
        );
        if (ok) {
          currentSetting.hMinus2Sent = true;
          remindersMap[member.id][task.id] = currentSetting;
          sentCount += 1;
          updated = true;
        }
      }

      // 2. Personal Daily Reminder
      if (currentSetting.enabled) {
        const countToday =
          currentSetting.lastSentDate === dateStr
            ? currentSetting.sentCountToday || 0
            : 0;
        const slots = getDailySlots(
          parseTimeToMinutes(currentSetting.time),
          currentSetting.timesPerDay
        );
        const passedSlots = slots.filter((s) => s <= minutesOfDay).length;

        if (countToday < passedSlots && countToday < slots.length) {
          const nextIndex = countToday + 1;
          const ok = await sendDirectTelegram(
            botToken,
            member.telegramChatId,
            `🔔 <b>Pengingat Harian Tugas (${nextIndex}/${slots.length})</b>\n\nHalo <b>${member.name}</b>, jangan lupa kerjakan tugas:\n📌 <b>${task.title}</b> (${task.courseName})\n📅 Tenggat: <b>${task.dueDate}</b>${linkLine}`
          );
          if (ok) {
            currentSetting.lastSentDate = dateStr;
            currentSetting.sentCountToday = nextIndex;
            remindersMap[member.id][task.id] = currentSetting;
            sentCount += 1;
            updated = true;
          }
        }
      }
    }
  }

  return {sentCount, updated};
}
