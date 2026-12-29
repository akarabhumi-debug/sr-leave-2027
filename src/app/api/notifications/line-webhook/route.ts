import { NextRequest, NextResponse } from 'next/server';
import {
  getLineChannelAccessToken,
  getLineChannelSecret,
  isLineNotificationsPaused,
  sendLineReplyText,
  verifyLineSignature,
} from '@/lib/leave-notifications';

export const dynamic = 'force-dynamic';

interface LineWebhookEvent {
  type?: string;
  replyToken?: string;
  source?: {
    type?: 'user' | 'group' | 'room';
    userId?: string;
    groupId?: string;
    roomId?: string;
  };
  message?: {
    type?: string;
    text?: string;
  };
}

interface LineWebhookPayload {
  events?: LineWebhookEvent[];
}

/**
 * LINE Messaging API Webhook endpoint.
 * - Verifies HMAC-SHA256 signature (`X-Line-Signature`) using `LINE_CHANNEL_SECRET`.
 * - Passes LINE Developers Console "Verify" check cleanly (empty `events: []`).
 * - Replies FREE (Reply API, zero Push quota used) with the chat's exact
 *   `userId` (U...) or `groupId` (C...) whenever someone sends `/id` or `id`.
 */
export async function POST(request: NextRequest) {
  const channelSecret = getLineChannelSecret();
  if (!channelSecret) {
    return NextResponse.json(
      { error: 'LINE_CHANNEL_SECRET is not configured on server' },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-line-signature') ?? '';

  if (!verifyLineSignature(rawBody, signature, channelSecret)) {
    return NextResponse.json(
      { error: 'Invalid X-Line-Signature' },
      { status: 401 }
    );
  }

  if (isLineNotificationsPaused()) {
    return NextResponse.json({ ok: true, paused: true });
  }

  let payload: LineWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as LineWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const events = payload.events ?? [];
  const accessToken = getLineChannelAccessToken();

  if (accessToken && events.length > 0) {
    for (const ev of events) {
      if (
        ev.type !== 'message' ||
        ev.message?.type !== 'text' ||
        !ev.replyToken
      ) {
        continue;
      }

      const cmd = (ev.message.text ?? '').trim().toLowerCase();
      if (cmd !== '/id' && cmd !== 'id') {
        continue;
      }

      const src = ev.source;
      const targetId =
        src?.type === 'group'
          ? src.groupId
          : src?.type === 'room'
            ? src.roomId
            : src?.userId;

      const label =
        src?.type === 'group'
          ? 'Group ID (กลุ่ม)'
          : src?.type === 'room'
            ? 'Room ID'
            : 'User ID (แชตส่วนตัว)';

      if (targetId) {
        const replyMsg =
          `🔑 ${label} ของแชตนี้:\n` +
          `${targetId}\n\n` +
          `นำรหัสนี้ไปใส่ใน Vercel Environment Variables:\n` +
          `• Team 1 (Lead 11210754) → LINE_TARGET_TEAM_1\n` +
          `• Team 2 (Lead 30003468) → LINE_TARGET_TEAM_2\n` +
          `• Team 3 (Lead 30001015) → LINE_TARGET_TEAM_3\n` +
          `• Team 4 (Lead 11121464) → LINE_TARGET_TEAM_4`;

        await sendLineReplyText(accessToken, ev.replyToken, replyMsg).catch(
          () => {}
        );
      }
    }
  }

  return NextResponse.json({ ok: true });
}
