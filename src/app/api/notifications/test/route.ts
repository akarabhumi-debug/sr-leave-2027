import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  NOTIFIABLE_TEAMS,
  TEAM_LEAD_BY_TEAM,
  type NotifiableTeamName,
} from '@/constants/leaveConfig';
import {
  buildTestTeamsCard,
  getTeamsWebhookEnvKey,
  getTeamsWebhookUrlForTeam,
  isNotifiableTeam,
  sendTeamsAdaptiveCard,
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
 * Protected smoke-test endpoint to verify MS Teams Workflow webhook connectivity
 * using only server-configured TEAMS_WEBHOOK_TEAM_1..4 env vars (zero SSRF risk).
 *
 * Example:
 *   POST /api/notifications/test?team=Team%201
 *   Header: Authorization: Bearer <CRON_SECRET>
 */
export async function POST(request: NextRequest) {
  const auth = verifySecret(request);
  if (!auth.ok) {
    const status = auth.reason?.includes('not configured') ? 503 : 401;
    return NextResponse.json({ error: auth.reason }, { status });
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

  const results: Array<Record<string, unknown>> = [];

  for (const team of teamsToTest) {
    const webhookUrl = getTeamsWebhookUrlForTeam(team);
    if (!webhookUrl) {
      results.push({
        team,
        leadId: TEAM_LEAD_BY_TEAM[team],
        status: 'webhook_unconfigured',
        missingEnvVar: getTeamsWebhookEnvKey(team),
      });
      continue;
    }

    const card = buildTestTeamsCard(team);
    const delivery = await sendTeamsAdaptiveCard(webhookUrl, card);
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
    { ok: !anyFailed, results },
    { status: anyFailed ? 502 : 200 }
  );
}
