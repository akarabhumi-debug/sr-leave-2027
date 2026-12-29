import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  NOTIFIABLE_TEAMS,
  TEAM_LEAD_BY_TEAM,
  type NotifiableTeamName,
} from '@/constants/leaveConfig';
import {
  buildTestLineFlex,
  getLineChannelAccessToken,
  getLineTargetEnvKey,
  getLineTargetForTeam,
  isLineNotificationsPaused,
  isNotifiableTeam,
  sendLinePushMessage,
} from '@/lib/leave-notifications';

export const dynamic = 'force-dynamic';

function verifySecret(request: NextRequest): { ok: boolean; reason?: string } {
  const expected = process.env.CRON_SECRET?.trim() ?? '';
  if (!expected) {
    return { ok: false, reason: 'CRON_SECRET is not configured on server' };
  }
  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';
  if (!token) return { ok: false, reason: 'Missing Bearer token' };

  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: 'Invalid token' };
  }
  return { ok: true };
}

/**
 * Protected smoke-test endpoint to verify LINE Messaging API delivery
 * using only server-configured LINE_CHANNEL_ACCESS_TOKEN and LINE_TARGET_TEAM_1..4.
 */
export async function POST(request: NextRequest) {
  const auth = verifySecret(request);
  if (!auth.ok) {
    const status = auth.reason?.includes('not configured') ? 503 : 401;
    return NextResponse.json({ error: auth.reason }, { status });
  }

  if (isLineNotificationsPaused()) {
    return NextResponse.json({
      ok: true,
      paused: true,
      reason: 'LINE notifications are paused',
    });
  }

  const teamParam = request.nextUrl.searchParams.get('team')?.trim() ?? 'ALL';
  let teamsToTest: NotifiableTeamName[];

  if (teamParam === 'ALL') {
    teamsToTest = NOTIFIABLE_TEAMS;
  } else if (isNotifiableTeam(teamParam)) {
    teamsToTest = [teamParam];
  } else {
    return NextResponse.json(
      {
        error:
          'Invalid team parameter; use ALL, Team 1, Team 2, Team 3, or Team 4',
      },
      { status: 400 }
    );
  }

  const lineToken = getLineChannelAccessToken();
  if (!lineToken) {
    return NextResponse.json(
      {
        ok: false,
        error: 'LINE_CHANNEL_ACCESS_TOKEN is not configured in Vercel',
      },
      { status: 503 }
    );
  }

  const results: Array<Record<string, unknown>> = [];

  for (const team of teamsToTest) {
    const targetId = getLineTargetForTeam(team);
    if (!targetId) {
      results.push({
        team,
        leadId: TEAM_LEAD_BY_TEAM[team],
        status: 'target_unconfigured',
        missingEnvVar: getLineTargetEnvKey(team),
      });
      continue;
    }

    const flexMessage = buildTestLineFlex(team);
    const delivery = await sendLinePushMessage(lineToken, targetId, flexMessage);
    results.push({
      team,
      leadId: TEAM_LEAD_BY_TEAM[team],
      status: delivery.ok ? 'sent' : 'failed',
      httpStatus: delivery.status,
      ...(delivery.detail ? { detail: delivery.detail } : {}),
    });
  }

  const anyFailed = results.some((r) => r.status === 'failed');
  return NextResponse.json(
    { ok: !anyFailed, channel: 'line', results },
    { status: anyFailed ? 502 : 200 }
  );
}
