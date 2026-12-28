import { NextRequest, NextResponse } from 'next/server';
import {
  isValidEmployeeId,
  subscribeSharedLeaveStream,
} from '@/lib/firestore-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const empId = request.nextUrl.searchParams.get('emp_id')?.trim() ?? '';
  if (!isValidEmployeeId(empId)) {
    return NextResponse.json(
      { error: 'กรุณาเข้าสู่ระบบด้วยรหัสพนักงาน 8 หลักก่อน' },
      { status: 401 }
    );
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const cleanup = () => {
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
  };

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const sendEvent = (eventName: string, payload: unknown) => {
        try {
          const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
          controller.enqueue(encoder.encode(msg));
        } catch {
          cleanup();
        }
      };

      const unsub = subscribeSharedLeaveStream(
        (leaveData) => {
          sendEvent('sync', { leaveData });
        },
        (message) => {
          sendEvent('error', { message });
        }
      );

      if (!unsub) {
        sendEvent('error', { message: 'Too many concurrent listeners' });
        try {
          controller.close();
        } catch {
          // Ignore
        }
        return;
      }

      unsubscribe = unsub;

      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': heartbeat\n\n'));
        } catch {
          cleanup();
        }
      }, 25000);

      request.signal.addEventListener('abort', () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
