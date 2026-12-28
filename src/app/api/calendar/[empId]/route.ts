import { NextRequest, NextResponse } from 'next/server';
import {
  EMPLOYEE_ID_SET,
  LEAVE_COLLECTION_NAME,
  YEAR,
} from '@/constants/leaveConfig';
import {
  buildPersonalLeaveIcs,
  type CalendarLeaveEventInput,
} from '@/lib/calendarIcs';
import type { LeaveDuration, LeaveType } from '@/types/leave';

export const dynamic = 'force-dynamic';

const VALID_LEAVE_TYPES = new Set<string>(['V', 'S', 'G', 'T']);
const VALID_DURATIONS = new Set<string>(['FULL', 'AM', 'PM']);

interface FirestoreRunQueryRow {
  document?: {
    fields?: {
      emp_id?: { stringValue?: string };
      leave_date?: { stringValue?: string };
      leave_type?: { stringValue?: string };
      duration?: { stringValue?: string };
      remark?: { stringValue?: string };
    };
    updateTime?: string;
  };
}

/**
 * Fetch leave entries strictly for a single validated 8-digit Employee ID
 * from Firestore via the REST v1 runQuery endpoint.
 */
async function fetchPersonalLeavesFromFirestore(
  empId: string
): Promise<CalendarLeaveEventInput[]> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? '';
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? '';
  const databaseId =
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID?.trim() || '(default)';

  if (!projectId || !apiKey) {
    return [];
  }

  const endpoint =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/${encodeURIComponent(databaseId)}/documents:runQuery` +
    `?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: LEAVE_COLLECTION_NAME }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'emp_id' },
            op: 'EQUAL',
            value: { stringValue: empId },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Firestore REST query failed (${res.status})`);
  }

  const rows = (await res.json()) as FirestoreRunQueryRow[];
  const events: CalendarLeaveEventInput[] = [];

  for (const row of rows) {
    const fields = row.document?.fields;
    if (!fields) continue;

    const docEmpId = fields.emp_id?.stringValue ?? '';
    const leaveDate = (fields.leave_date?.stringValue ?? '').slice(0, 10);
    const leaveType = fields.leave_type?.stringValue ?? '';
    const duration = fields.duration?.stringValue ?? '';
    const remark = fields.remark?.stringValue ?? '';

    if (
      docEmpId !== empId ||
      !leaveDate.startsWith(`${YEAR}-`) ||
      !VALID_LEAVE_TYPES.has(leaveType) ||
      !VALID_DURATIONS.has(duration)
    ) {
      continue;
    }

    events.push({
      leaveDate,
      type: leaveType as LeaveType,
      duration: duration as LeaveDuration,
      remark,
      updatedAt: row.document?.updateTime,
    });
  }

  return events;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ empId: string }> }
) {
  const { empId: rawParam } = await context.params;
  const cleanedEmpId = rawParam.replace(/\.ics$/i, '').trim();

  // Strictly allow only the 17 valid 8-digit Employee IDs (personal-only feed)
  if (!/^[0-9]{8}$/.test(cleanedEmpId) || !EMPLOYEE_ID_SET.has(cleanedEmpId)) {
    return NextResponse.json(
      { error: 'Employee ID not found' },
      { status: 404 }
    );
  }

  try {
    const events = await fetchPersonalLeavesFromFirestore(cleanedEmpId);
    const icsBody = buildPersonalLeaveIcs(cleanedEmpId, events);
    const isDownload = request.nextUrl.searchParams.get('download') === '1';
    const disposition = isDownload ? 'attachment' : 'inline';

    return new NextResponse(icsBody, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `${disposition}; filename="Leave_${YEAR}_${cleanedEmpId}.ics"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('[calendar-ics] Failed to generate personal feed:', err);
    return NextResponse.json(
      { error: 'Unable to load leave records right now' },
      { status: 500 }
    );
  }
}
