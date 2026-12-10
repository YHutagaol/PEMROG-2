import {NextRequest, NextResponse} from 'next/server';
import {verifyTelegramVerifyCode} from '@/lib/auth';
import {getClassStore, saveClassStore} from '@/lib/server-store';

async function sendTelegramReply(
  botToken: string,
  chatId: string | number,
  text: string
): Promise<void> {
  if (!botToken) return;
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
  } catch {
    // Ignore reply failure so webhook returns 200 OK
  }
}

export async function POST(req: NextRequest) {
  try {
    const update = await req.json();
    const message = update?.message;
    const text = typeof message?.text === 'string' ? message.text.trim() : '';
    const chatId = message?.chat?.id;
    const fromUsername =
      typeof message?.from?.username === 'string'
        ? `@${message.from.username}`
        : '';

    if (!chatId || !text) {
      return NextResponse.json({ok: true});
    }

    const store = await getClassStore();
    const botToken = (
      store.telegramConfig.botToken ||
      process.env.TELEGRAM_BOT_TOKEN ||
      ''
    ).trim();

    if (text.startsWith('/start')) {
      const parts = text.split(/\s+/);
      const startParam = parts[1] || '';

      if (!startParam) {
        await sendTelegramReply(
          botToken,
          chatId,
          `👋 Halo! Ini adalah bot resmi <b>JalurKelas (${store.className})</b>.\n\nUntuk menghubungkan akun Anda, silakan buka website JalurKelas → klik menu <b>Profil</b> di pojok kanan atas → klik <b>Hubungkan Telegram</b>.`
        );
        return NextResponse.json({ok: true});
      }

      const memberId = verifyTelegramVerifyCode(startParam);
      if (!memberId) {
        await sendTelegramReply(
          botToken,
          chatId,
          '⚠️ Kode verifikasi tidak valid atau sudah kedaluwarsa. Silakan buka kembali menu Profil di JalurKelas untuk mendapatkan tautan verifikasi baru.'
        );
        return NextResponse.json({ok: true});
      }

      const member = store.members.find((m) => m.id === memberId);
      if (!member) {
        await sendTelegramReply(
          botToken,
          chatId,
          '⚠️ Akun mahasiswa tidak ditemukan di database kelas.'
        );
        return NextResponse.json({ok: true});
      }

      member.telegramChatId = String(chatId);
      if (
        fromUsername &&
        (!member.telegramUsername || member.telegramUsername === '-')
      ) {
        member.telegramUsername = fromUsername;
      }
      await saveClassStore(store);

      await sendTelegramReply(
        botToken,
        chatId,
        `✅ <b>Verifikasi Berhasil!</b>\n\nHalo <b>${member.name}</b> (NIM: <code>${member.nim}</code>), akun JalurKelas Anda sudah terhubung.\n\nMulai sekarang, bot ini akan mengirim notifikasi tugas baru, pengingat deadline, dan info kelas langsung ke chat ini.`
      );
    }

    return NextResponse.json({ok: true});
  } catch {
    return NextResponse.json({ok: true});
  }
}
