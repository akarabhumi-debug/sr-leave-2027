import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  BOT_HOLIDAYS_2027,
  getTeamLeadForMember,
  NOTIFIABLE_TEAMS,
  TEAM_LEAD_BY_TEAM,
  type NotifiableTeamName,
} from '@/constants/leaveConfig';
import {
  buildDailyReminderFlex,
  fetchAllLeaves2027FromFirestore,
  getBangkokNow,
  getLineChannelAccessToken,
  getLineTargetEnvKey,
  getLineTargetForTeam,
  getNextWorkingDay2027,
  groupConsecutiveLeaves,
  isLineNotificationsPaused,
  isNotifiableTeam,
  isWorkingDay,
  sendLinePushMessage,
  type ConsecutiveLeaveSpan,
  type NotificationLeaveEntry,
} from '@/lib/leave-notifications';

export const dynamic = 'force-dynamic';

function isAuthorizedCronRequest(request: NextRequest): {
  ok: boolean;
  reason?: string;
} {
  const expected = process.env.CRON_SECRET?.trim() ?? '';
  if (!expected) {
    return { ok: false, reason: 'CRON_SECRET is not configured on server' };
  }

  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';

  if (!token) {
    return { ok: false, reason: 'Missing Bearer token' };
  }

  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: 'Invalid token' };
  }

  return { ok: true };
}

async function handleDailyReminder(request: NextRequest) {
  const auth = isAuthorizedCronRequest(request);
  if (!auth.ok) {
    const status = auth.reason?.includes('not configured') ? 503 : 401;
    return NextResponse.json({ error: auth.reason }, { status });
  }

  if (isLineNotificationsPaused()) {
    return NextResponse.json({
      ok: true,
      paused: true,
      skipped: true,
      reason: 'LINE notifications are paused',
    });
  }

  const params = request.nextUrl.searchParams;
  const dryRun = params.get('dryRun') === '1' || params.get('dryRun') === 'true';
  const dateOverride = params.get('date')?.trim() ?? '';
  const teamParam = params.get('team')?.trim() ?? '';

  if (dateOverride && !/^\d{4}-\d{2}-\d{2}$/.test(dateOverride)) {
    return NextResponse.json(
      { error: 'Invalid date parameter; expected YYYY-MM-DD' },
      { status: 400 }
    );
  }

  if (teamParam && !isNotifiableTeam(teamParam)) {
    return NextResponse.json(
      { error: 'Invalid team parameter; expected Team 1, Team 2, Team 3, or Team 4' },
      { status: 400 }
    );
  }

  const bkkNow = getBangkokNow();
  const todayStr = dateOverride || bkkNow.dateStr;

  // Skip weekends & BOT 2027 holidays so we never re-send during long holidays
  if (!isWorkingDay(todayStr)) {
    return NextResponse.json({
      skipped: true,
      reason: BOT_HOLIDAYS_2027[todayStr]
        ? `Today (${todayStr}) is a BOT holiday: ${BOT_HOLIDAYS_2027[todayStr]}`
        : `Today (${todayStr}) is a weekend`,
      today: todayStr,
      dryRun,
    });
  }

  const nextWorkingDay = getNextWorkingDay2027(todayStr);
  if (!nextWorkingDay) {
    return NextResponse.json({
      skipped: true,
      reason: `No next working day within 2027 after ${todayStr}`,
      today: todayStr,
      dryRun,
    });
  }

  try {
    const allEntries = await fetchAllLeaves2027FromFirestore();

    // Group all 2027 leave entries per direct report (excluding Overall Lead 11148780 & 4 Team Leads)
    const entriesByEmp = new Map<string, NotificationLeaveEntry[]>();
    for (const entry of allEntries) {
      const leadInfo = getTeamLeadForMember(entry.empId);
      if (!leadInfo) continue;
      if (teamParam && leadInfo.team !== teamParam) continue;
      const list = entriesByEmp.get(entry.empId) ?? [];
      list.push(entry);
      entriesByEmp.set(entry.empId, list);
    }

    // Collect only consecutive spans that START on `nextWorkingDay`
    const spansByTeam = new Map<NotifiableTeamName, ConsecutiveLeaveSpan[]>();
    for (const t of NOTIFIABLE_TEAMS) {
      spansByTeam.set(t, []);
    }

    for (const [empId, empEntries] of entriesByEmp.entries()) {
      const leadInfo = getTeamLeadForMember(empId);
      if (!leadInfo) continue;

      const spans = groupConsecutiveLeaves(empEntries);
      const startingSpan = spans.find((s) => s.startDate === nextWorkingDay);
      if (startingSpan) {
        spansByTeam.get(leadInfo.team)?.push(startingSpan);
      }
    }

    const targetTeams: NotifiableTeamName[] = teamParam
      ? [teamParam as NotifiableTeamName]
      : NOTIFIABLE_TEAMS;

    const lineToken = getLineChannelAccessToken();
    const results: Array<Record<string, unknown>> = [];

    for (const team of targetTeams) {
      const spans = (spansByTeam.get(team) ?? []).sort((a, b) =>
        a.empId.localeCompare(b.empId)
      );
      if (spans.length === 0) {
        results.push({
          team,
          leadId: TEAM_LEAD_BY_TEAM[team],
          status: 'no_leaves',
          memberCount: 0,
        });
        continue;
      }

      const flexMessage = buildDailyReminderFlex(team, nextWorkingDay, spans);
      const targetId = getLineTargetForTeam(team);

      if (dryRun) {
        results.push({
          team,
          leadId: TEAM_LEAD_BY_TEAM[team],
          status: 'dry_run',
          lineTokenConfigured: Boolean(lineToken),
          lineTargetConfigured: Boolean(targetId),
          memberCount: spans.length,
          spans: spans.map((s) => ({
            empId: s.empId,
            startDate: s.startDate,
            endDate: s.endDate,
            workingDayCount: s.workingDayCount,
            totalLeaveDays: s.totalLeaveDays,
          })),
          flexMessage,
        });
        continue;
      }

      if (!lineToken) {
        results.push({
          team,
          leadId: TEAM_LEAD_BY_TEAM[team],
          status: 'token_unconfigured',
          missingEnvVar: 'LINE_CHANNEL_ACCESS_TOKEN',
          memberCount: spans.length,
        });
        continue;
      }

      if (!targetId) {
        results.push({
          team,
          leadId: TEAM_LEAD_BY_TEAM[team],
          status: 'target_unconfigured',
          missingEnvVar: getLineTargetEnvKey(team),
          memberCount: spans.length,
        });
        continue;
      }

      const delivery = await sendLinePushMessage(
        lineToken,
        targetId,
        flexMessage
      );
      results.push({
        team,
        leadId: TEAM_LEAD_BY_TEAM[team],
        status: delivery.ok ? 'sent' : 'failed',
        httpStatus: delivery.status,
        memberCount: spans.length,
        ...(delivery.detail ? { detail: delivery.detail } : {}),
      });
    }

    const anyFailed = results.some((r) => r.status === 'failed');
    return NextResponse.json(
      {
        ok: !anyFailed,
        channel: 'line',
        dryRun,
        today: todayStr,
        nextWorkingDay,
        results,
      },
      { status: anyFailed ? 502 : 200 }
    );
  } catch (err) {
    console.error('[daily-reminder] Error:', err);
    return NextResponse.json(
      { error: 'Failed to process daily leave reminders' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return handleDailyReminder(request);
}

export async function GET(request: NextRequest) {
  return handleDailyReminder(request);
}
