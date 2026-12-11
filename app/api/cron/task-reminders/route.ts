import {NextRequest, NextResponse} from 'next/server';
import {getClassStore, saveClassStore} from '@/lib/server-store';
import {processSmartTaskReminders} from '@/lib/task-reminders';

export async function GET(req: NextRequest) {
  try {
    const store = await getClassStore();
    const webUrl =
      (store.telegramConfig.webAppUrl || '').trim() ||
      (process.env.APP_URL || '').trim() ||
      req.nextUrl.origin;

    const result = await processSmartTaskReminders(store, webUrl);
    if (result.updated) {
      await saveClassStore(store);
    }

    return NextResponse.json({
      ok: true,
      sentCount: result.sentCount,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal memproses pengingat tugas.',
      },
      {status: 500}
    );
  }
}
