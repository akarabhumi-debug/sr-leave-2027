import { NextRequest, NextResponse } from 'next/server';
import {
  getTeamLeadForMember,
  MAX_REMARK_LENGTH,
  YEAR,
} from '@/constants/leaveConfig';
import {
  buildInstantAlertFlex,
  fetchEmployeeLeaves2027FromFirestore,
  filterUrgentDates,
  getBangkokNow,
  getLineChannelAccessToken,
  getLineTargetForTeam,
  groupConsecutiveLeaves,
  isLineNotificationsPaused,
  sendLinePushMessage,
  type ConsecutiveLeaveSpan,
  type NotificationLeaveEntry,
} from '@/lib/leave-notifications';
import type { LeaveDuration, LeaveType } from '@/types/leave';

export const dynamic = 'force-dynamic';

const VALID_TYPES = new Set<string>(['V', 'S', 'G', 'T']);
const VALID_DURATIONS = new Set<string>(['FULL', 'AM', 'PM']);

interface InstantRequestBody {
  empId?: string;
  action?: 'upsert' | 'delete';
  affectedDates?: string[];
  deletedEntries?: Array<{
    leaveDate?: string;
    type?: string;
    duration?: string;
    remark?: string;
  }>;
}

export async function POST(request: NextRequest) {
  if (isLineNotificationsPaused()) {
    return NextResponse.json({
      sent: false,
      paused: true,
      reason: 'LINE notifications are paused',
    });
  }
  let body: InstantRequestBody;
  try {
    body = (await request.json()) as InstantRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const empId = typeof body.empId === 'string' ? body.empId.trim() : '';
  const action = body.action === 'delete' ? 'delete' : 'upsert';
  const affectedDates = Array.isArray(body.affectedDates)
    ? body.affectedDates.filter(
        (d): d is string =>
          typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
      )
    : [];

  // Only notify for direct reports in Team 1-4 (never Overall Lead 11148780 or Team Leads)
  const leadInfo = getTeamLeadForMember(empId);
  if (!leadInfo) {
    return NextResponse.json({
      sent: false,
      reason: 'Employee is not a notifiable team member',
    });
  }

  if (affectedDates.length === 0) {
    return NextResponse.json({
      sent: false,
      reason: 'No valid dates provided',
    });
  }

  // Server-side Bangkok urgency check (same-day OR next working day after 08:30 BKK)
  const bkkNow = getBangkokNow();
  const { urgentDates, nextWorkingDay } = filterUrgentDates(
    affectedDates,
    bkkNow
  );

  if (urgentDates.length === 0) {
    return NextResponse.json({
      sent: false,
      reason: 'Not last-minute; will be covered by 08:30 daily reminder',
      bkkDate: bkkNow.dateStr,
      nextWorkingDay,
    });
  }

  const lineToken = getLineChannelAccessToken();
  const targetId = getLineTargetForTeam(leadInfo.team);
  if (!lineToken || !targetId) {
    return NextResponse.json({
      sent: false,
      reason: 'LINE credentials or team target not configured yet',
      team: leadInfo.team,
    });
  }

  try {
    const urgentSet = new Set(urgentDates);
    let targetSpans: ConsecutiveLeaveSpan[] = [];

    if (action === 'upsert') {
      // Read live Firestore records so consecutive multi-day leave is merged into 1 single event
      const liveEntries = await fetchEmployeeLeaves2027FromFirestore(empId);
      const allSpans = groupConsecutiveLeaves(liveEntries);
      targetSpans = allSpans.filter((span) =>
        span.entries.some((e) => urgentSet.has(e.leaveDate))
      );
    } else {
      const sanitizedDeleted: NotificationLeaveEntry[] = (
        body.deletedEntries ?? []
      )
        .filter(
          (item) =>
            typeof item.leaveDate === 'string' &&
            item.leaveDate.startsWith(`${YEAR}-`) &&
            typeof item.type === 'string' &&
            VALID_TYPES.has(item.type) &&
            typeof item.duration === 'string' &&
            VALID_DURATIONS.has(item.duration)
        )
        .map((item) => ({
          empId,
          leaveDate: item.leaveDate!.slice(0, 10),
          type: item.type as LeaveType,
          duration: item.duration as LeaveDuration,
          remark:
            typeof item.remark === 'string'
              ? item.remark.trim().slice(0, MAX_REMARK_LENGTH)
              : '',
        }));

      const spans = groupConsecutiveLeaves(sanitizedDeleted);
      targetSpans = spans.filter((span) =>
        span.entries.some((e) => urgentSet.has(e.leaveDate))
      );
    }

    if (targetSpans.length === 0) {
      return NextResponse.json({
        sent: false,
        reason: 'No matching urgent leave span found',
      });
    }

    const flexMessage = buildInstantAlertFlex(
      leadInfo.team,
      action,
      targetSpans
    );
    const delivery = await sendLinePushMessage(lineToken, targetId, flexMessage);

    return NextResponse.json({
      sent: delivery.ok,
      channel: 'line',
      team: leadInfo.team,
      leadId: leadInfo.leadId,
      httpStatus: delivery.status,
      ...(delivery.detail ? { detail: delivery.detail } : {}),
    });
  } catch (err) {
    console.error('[instant-alert] Error:', err);
    return NextResponse.json(
      { sent: false, error: 'Failed to deliver instant LINE alert' },
      { status: 500 }
    );
  }
}
