import {
  BOT_HOLIDAYS_2027,
  DAYS_SHORT_TH,
  EMPLOYEE_ID_SET,
  LEAVE_COLLECTION_NAME,
  LEAVE_TYPES,
  MONTHS_SHORT_TH,
  NOTIFIABLE_TEAMS,
  TEAM_LEAD_BY_TEAM,
  YEAR,
  type NotifiableTeamName,
} from '@/constants/leaveConfig';
import { durationWeight, formatDayCount } from '@/lib/leave-utils';
import type { LeaveDuration, LeaveType } from '@/types/leave';

export interface NotificationLeaveEntry {
  empId: string;
  leaveDate: string; // YYYY-MM-DD
  type: LeaveType;
  duration: LeaveDuration;
  remark: string;
}

export interface ConsecutiveLeaveSpan {
  empId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  workingDayCount: number;
  totalLeaveDays: number;
  entries: NotificationLeaveEntry[];
}

export interface BangkokNow {
  dateStr: string; // YYYY-MM-DD
  hour: number;
  minute: number;
}

const VALID_LEAVE_TYPES = new Set<string>(['V', 'S', 'G', 'T']);
const VALID_DURATIONS = new Set<string>(['FULL', 'AM', 'PM']);

const APP_PUBLIC_URL = 'https://sr-leave-2027.vercel.app';

const LEAVE_TITLE_TH: Record<LeaveType, string> = {
  V: 'พักร้อน',
  S: 'ลาป่วย',
  G: 'ลากิจ',
  T: 'อบรม',
};

const DURATION_SHORT_TH: Record<LeaveDuration, string> = {
  FULL: 'เต็มวัน',
  AM: 'ครึ่งเช้า (08:30–12:00)',
  PM: 'ครึ่งบ่าย (13:00–17:30)',
};

const TEAM_WEBHOOK_ENV_KEY: Record<NotifiableTeamName, string> = {
  'Team 1': 'TEAMS_WEBHOOK_TEAM_1',
  'Team 2': 'TEAMS_WEBHOOK_TEAM_2',
  'Team 3': 'TEAMS_WEBHOOK_TEAM_3',
  'Team 4': 'TEAMS_WEBHOOK_TEAM_4',
};

export function getTeamsWebhookEnvKey(team: NotifiableTeamName): string {
  return TEAM_WEBHOOK_ENV_KEY[team];
}

export function getTeamsWebhookUrlForTeam(
  team: NotifiableTeamName
): string | null {
  const key = TEAM_WEBHOOK_ENV_KEY[team];
  const raw = process.env[key]?.trim() ?? '';
  if (!raw || !/^https:\/\/.+/i.test(raw)) {
    return null;
  }
  return raw;
}

/**
 * Current date/time in Asia/Bangkok (UTC+7), independent of server timezone.
 */
export function getBangkokNow(now: Date = new Date()): BangkokNow {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const hourNum = parseInt(get('hour'), 10);
  return {
    dateStr: `${get('year')}-${get('month')}-${get('day')}`,
    hour: hourNum === 24 ? 0 : hourNum,
    minute: parseInt(get('minute'), 10),
  };
}

function parseDateParts(dateStr: string): [number, number, number] {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  return [y, m, d];
}

function addCalendarDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = parseDateParts(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function isWorkingDay(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = parseDateParts(dateStr);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (dow === 0 || dow === 6) return false;
  if (BOT_HOLIDAYS_2027[dateStr]) return false;
  return true;
}

/**
 * Next working day strictly within YEAR (2027), skipping weekends and all 18 BOT holidays.
 * Also supports Dec 2026 dates (e.g. 2026-12-30 -> 2027-01-04).
 */
export function getNextWorkingDay2027(fromDateStr: string): string | null {
  let cursor = fromDateStr;
  for (let i = 0; i < 20; i += 1) {
    cursor = addCalendarDays(cursor, 1);
    const year = parseInt(cursor.slice(0, 4), 10);
    if (year > YEAR) return null;
    if (year === YEAR && isWorkingDay(cursor)) {
      return cursor;
    }
  }
  return null;
}

/**
 * Format YYYY-MM-DD in concise Thai, e.g. "จ. 18 ม.ค. 2027".
 */
export function formatThaiDateShort(
  dateStr: string,
  includeYear = true
): string {
  const [y, m, d] = parseDateParts(dateStr);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const base = `${DAYS_SHORT_TH[dow]} ${d} ${MONTHS_SHORT_TH[m - 1]}`;
  return includeYear ? `${base} ${y}` : base;
}

/**
 * Group a single employee's 2027 leave entries into consecutive working-day spans.
 * Weekends and BOT 2027 holidays between two leave days are bridged automatically,
 * so multi-day leave across a weekend or holiday is reported as ONE single event.
 */
export function groupConsecutiveLeaves(
  entries: NotificationLeaveEntry[]
): ConsecutiveLeaveSpan[] {
  const sorted = [...entries]
    .filter((e) => e.leaveDate.startsWith(`${YEAR}-`))
    .sort((a, b) => a.leaveDate.localeCompare(b.leaveDate));

  if (sorted.length === 0) return [];

  const spans: ConsecutiveLeaveSpan[] = [];
  let bucket: NotificationLeaveEntry[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = bucket[bucket.length - 1];
    const curr = sorted[i];

    // Deduplicate identical date just in case
    if (curr.leaveDate === prev.leaveDate) {
      bucket[bucket.length - 1] = curr;
      continue;
    }

    const expectedNext = getNextWorkingDay2027(prev.leaveDate);
    if (expectedNext === curr.leaveDate) {
      bucket.push(curr);
    } else {
      spans.push(finalizeSpan(bucket));
      bucket = [curr];
    }
  }

  spans.push(finalizeSpan(bucket));
  return spans;
}

function finalizeSpan(entries: NotificationLeaveEntry[]): ConsecutiveLeaveSpan {
  const totalLeaveDays = entries.reduce(
    (sum, e) => sum + durationWeight(e.duration),
    0
  );
  return {
    empId: entries[0].empId,
    startDate: entries[0].leaveDate,
    endDate: entries[entries.length - 1].leaveDate,
    workingDayCount: entries.length,
    totalLeaveDays,
    entries,
  };
}

/**
 * Format a ConsecutiveLeaveSpan into readable Thai lines for MS Teams Adaptive Cards.
 */
export function formatSpanSummary(span: ConsecutiveLeaveSpan): {
  typeBadge: string;
  dateLine: string;
  detailLine: string | null;
  remarkLine: string | null;
} {
  const uniqueTypes = Array.from(new Set(span.entries.map((e) => e.type)));
  const typeBadge = uniqueTypes
    .map((code) => `[${code} ${LEAVE_TITLE_TH[code]}]`)
    .join(' / ');

  const allFull = span.entries.every((e) => e.duration === 'FULL');
  const isSingle = span.entries.length === 1;

  let dateLine: string;
  let detailLine: string | null = null;

  if (isSingle) {
    const only = span.entries[0];
    dateLine = `${formatThaiDateShort(only.leaveDate)} (${DURATION_SHORT_TH[only.duration]})`;
  } else {
    const sameMonth =
      span.startDate.slice(0, 7) === span.endDate.slice(0, 7);
    const startLabel = formatThaiDateShort(span.startDate, false);
    const endLabel = formatThaiDateShort(span.endDate, true);
    const rangeStr = sameMonth
      ? `${startLabel} – ${endLabel}`
      : `${startLabel} – ${endLabel}`;

    dateLine = `${rangeStr} (${span.workingDayCount} วันทำงาน / รวม ${formatDayCount(span.totalLeaveDays)} วันลา)`;

    if (!allFull || uniqueTypes.length > 1) {
      const breakdown = span.entries
        .map((e) => {
          const [, m, d] = parseDateParts(e.leaveDate);
          const dur =
            e.duration === 'FULL'
              ? 'เต็มวัน'
              : e.duration === 'AM'
                ? 'ครึ่งเช้า'
                : 'ครึ่งบ่าย';
          return `${d} ${MONTHS_SHORT_TH[m - 1]}: ${e.type} ${dur}`;
        })
        .join(', ');
      detailLine = `รายละเอียด: ${breakdown}`;
    }
  }

  const remarks = Array.from(
    new Set(span.entries.map((e) => e.remark.trim()).filter(Boolean))
  );
  const remarkLine =
    remarks.length > 0 ? `หมายเหตุ: ${remarks.join(' / ')}` : null;

  return { typeBadge, dateLine, detailLine, remarkLine };
}

/**
 * Determine whether a leave mutation is "last-minute" (urgent) relative to Bangkok time:
 * - Any affected date is today (same-day leave/change), OR
 * - Any affected date is the next working day AND current Bangkok time is >= 08:30
 *   (after today's daily 08:30 reminder window has passed).
 */
export function filterUrgentDates(
  affectedDates: string[],
  bkkNow: BangkokNow
): { urgentDates: string[]; isSameDay: boolean; nextWorkingDay: string | null } {
  const nextWorkingDay = getNextWorkingDay2027(bkkNow.dateStr);
  const afterDailyCutoff =
    bkkNow.hour > 8 || (bkkNow.hour === 8 && bkkNow.minute >= 30);

  const urgentSet = new Set<string>();
  let isSameDay = false;

  for (const d of affectedDates) {
    if (!d.startsWith(`${YEAR}-`)) continue;
    if (d === bkkNow.dateStr) {
      urgentSet.add(d);
      isSameDay = true;
    } else if (nextWorkingDay && d === nextWorkingDay && afterDailyCutoff) {
      urgentSet.add(d);
    }
  }

  return {
    urgentDates: Array.from(urgentSet).sort(),
    isSameDay,
    nextWorkingDay,
  };
}

// ============================================================================
// Firestore REST Readers (Server-side, zero extra SDK dependencies)
// ============================================================================

interface FirestoreDocFields {
  emp_id?: { stringValue?: string };
  leave_date?: { stringValue?: string };
  leave_type?: { stringValue?: string };
  duration?: { stringValue?: string };
  remark?: { stringValue?: string };
}

function parseFirestoreDoc(
  fields?: FirestoreDocFields
): NotificationLeaveEntry | null {
  if (!fields) return null;
  const empId = fields.emp_id?.stringValue ?? '';
  const leaveDate = (fields.leave_date?.stringValue ?? '').slice(0, 10);
  const leaveType = fields.leave_type?.stringValue ?? '';
  const duration = fields.duration?.stringValue ?? '';
  const remark = fields.remark?.stringValue ?? '';

  if (
    !EMPLOYEE_ID_SET.has(empId) ||
    !leaveDate.startsWith(`${YEAR}-`) ||
    !VALID_LEAVE_TYPES.has(leaveType) ||
    !VALID_DURATIONS.has(duration)
  ) {
    return null;
  }

  return {
    empId,
    leaveDate,
    type: leaveType as LeaveType,
    duration: duration as LeaveDuration,
    remark,
  };
}

function getFirestoreRestBase(): { baseUrl: string; apiKey: string } | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? '';
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? '';
  const databaseId =
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID?.trim() || '(default)';

  if (!projectId || !apiKey) return null;

  return {
    baseUrl: `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents`,
    apiKey,
  };
}

export async function fetchAllLeaves2027FromFirestore(): Promise<
  NotificationLeaveEntry[]
> {
  const cfg = getFirestoreRestBase();
  if (!cfg) return [];

  const entries: NotificationLeaveEntry[] = [];
  let pageToken = '';

  for (let page = 0; page < 20; page += 1) {
    const qs = new URLSearchParams({
      key: cfg.apiKey,
      pageSize: '300',
    });
    if (pageToken) qs.set('pageToken', pageToken);

    const url = `${cfg.baseUrl}/${LEAVE_COLLECTION_NAME}?${qs.toString()}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Firestore list failed (${res.status})`);
    }

    const data = (await res.json()) as {
      documents?: Array<{ fields?: FirestoreDocFields }>;
      nextPageToken?: string;
    };

    for (const doc of data.documents ?? []) {
      const parsed = parseFirestoreDoc(doc.fields);
      if (parsed) entries.push(parsed);
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return entries;
}

export async function fetchEmployeeLeaves2027FromFirestore(
  empId: string
): Promise<NotificationLeaveEntry[]> {
  const cfg = getFirestoreRestBase();
  if (!cfg) return [];

  const endpoint = `${cfg.baseUrl}:runQuery?key=${encodeURIComponent(cfg.apiKey)}`;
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
    throw new Error(`Firestore runQuery failed (${res.status})`);
  }

  const rows = (await res.json()) as Array<{
    document?: { fields?: FirestoreDocFields };
  }>;

  const entries: NotificationLeaveEntry[] = [];
  for (const row of rows) {
    const parsed = parseFirestoreDoc(row.document?.fields);
    if (parsed && parsed.empId === empId) {
      entries.push(parsed);
    }
  }
  return entries;
}

// ============================================================================
// Microsoft Teams Workflows Adaptive Card v1.4 Builders & Sender
// ============================================================================

export interface TeamsAdaptiveCardPayload {
  type: 'message';
  attachments: Array<{
    contentType: 'application/vnd.microsoft.card.adaptive';
    contentUrl: null;
    content: Record<string, unknown>;
  }>;
}

function buildSpanCardItems(spans: ConsecutiveLeaveSpan[]): Record<string, unknown>[] {
  return spans.map((span) => {
    const formatted = formatSpanSummary(span);
    const items: Record<string, unknown>[] = [
      {
        type: 'TextBlock',
        text: `• **${span.empId}**  ${formatted.typeBadge}`,
        wrap: true,
        weight: 'Bolder',
        spacing: 'Small',
      },
      {
        type: 'TextBlock',
        text: formatted.dateLine,
        wrap: true,
        spacing: 'None',
        isSubtle: false,
      },
    ];

    if (formatted.detailLine) {
      items.push({
        type: 'TextBlock',
        text: formatted.detailLine,
        wrap: true,
        spacing: 'None',
        size: 'Small',
        isSubtle: true,
      });
    }

    if (formatted.remarkLine) {
      items.push({
        type: 'TextBlock',
        text: formatted.remarkLine,
        wrap: true,
        spacing: 'None',
        size: 'Small',
        isSubtle: true,
      });
    }

    return {
      type: 'Container',
      style: 'emphasis',
      spacing: 'Small',
      items,
    };
  });
}

function wrapAdaptiveCard(
  headerTitle: string,
  subtitle: string,
  accentStyle: 'warning' | 'attention' | 'good',
  spans: ConsecutiveLeaveSpan[],
  footerNote: string
): TeamsAdaptiveCardPayload {
  return {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        contentUrl: null,
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body: [
            {
              type: 'Container',
              style: accentStyle,
              bleed: true,
              items: [
                {
                  type: 'TextBlock',
                  text: headerTitle,
                  weight: 'Bolder',
                  size: 'Medium',
                  wrap: true,
                },
                {
                  type: 'TextBlock',
                  text: subtitle,
                  spacing: 'None',
                  size: 'Small',
                  isSubtle: true,
                  wrap: true,
                },
              ],
            },
            ...buildSpanCardItems(spans),
            {
              type: 'TextBlock',
              text: footerNote,
              size: 'Small',
              isSubtle: true,
              wrap: true,
              spacing: 'Medium',
            },
          ],
          actions: [
            {
              type: 'Action.OpenUrl',
              title: 'เปิดตารางวันลา 2027',
              url: APP_PUBLIC_URL,
            },
          ],
        },
      },
    ],
  };
}

export function buildDailyReminderCard(
  team: NotifiableTeamName,
  nextWorkingDay: string,
  spans: ConsecutiveLeaveSpan[]
): TeamsAdaptiveCardPayload {
  const leadId = TEAM_LEAD_BY_TEAM[team];
  return wrapAdaptiveCard(
    `📅 แจ้งเตือนวันลาลูกทีมล่วงหน้า — ${team}`,
    `เริ่มลาวันทำงานถัดไป: ${formatThaiDateShort(nextWorkingDay)} (${spans.length} คน) · Team Lead: ${leadId}`,
    'warning',
    spans,
    'หากลูกทีมลาต่อเนื่องหลายวัน ระบบรวมแสดงเป็น 1 รายการ (ข้ามวันหยุดเสาร์–อาทิตย์และวันหยุด BOT ให้อัตโนมัติ)'
  );
}

export function buildInstantAlertCard(
  team: NotifiableTeamName,
  action: 'upsert' | 'delete',
  spans: ConsecutiveLeaveSpan[]
): TeamsAdaptiveCardPayload {
  const leadId = TEAM_LEAD_BY_TEAM[team];
  const isDelete = action === 'delete';
  return wrapAdaptiveCard(
    isDelete
      ? `↩️ ยกเลิกวันลากระชั้นชิด — ${team}`
      : `⚡ แจ้งเตือนวันลากระชั้นชิด — ${team}`,
    isDelete
      ? `ลูกทีมยกเลิกวันลาที่มีผลวันนี้/วันทำงานถัดไป · Team Lead: ${leadId}`
      : `ลูกทีมลงหรือแก้ไขวันลาที่มีผลวันนี้/วันทำงานถัดไป · Team Lead: ${leadId}`,
    isDelete ? 'good' : 'attention',
    spans,
    'แจ้งเตือนทันทีเฉพาะรายการวันลาที่มีผลวันนี้ หรือวันทำงานถัดไปหลังเวลา 08:30 น.'
  );
}

export function buildTestTeamsCard(
  team: NotifiableTeamName
): TeamsAdaptiveCardPayload {
  const leadId = TEAM_LEAD_BY_TEAM[team];
  const sampleSpan: ConsecutiveLeaveSpan = {
    empId: '11284338',
    startDate: '2027-01-12',
    endDate: '2027-01-14',
    workingDayCount: 3,
    totalLeaveDays: 3,
    entries: [
      {
        empId: '11284338',
        leaveDate: '2027-01-12',
        type: 'V',
        duration: 'FULL',
        remark: 'ข้อความทดสอบระบบแจ้งเตือน MS Teams (ไม่ใช่รายการลาจริง)',
      },
      {
        empId: '11284338',
        leaveDate: '2027-01-13',
        type: 'V',
        duration: 'FULL',
        remark: 'ข้อความทดสอบระบบแจ้งเตือน MS Teams (ไม่ใช่รายการลาจริง)',
      },
      {
        empId: '11284338',
        leaveDate: '2027-01-14',
        type: 'V',
        duration: 'FULL',
        remark: 'ข้อความทดสอบระบบแจ้งเตือน MS Teams (ไม่ใช่รายการลาจริง)',
      },
    ],
  };

  return wrapAdaptiveCard(
    `🧪 ทดสอบระบบแจ้งเตือนวันลา — ${team}`,
    `เชื่อมต่อ Microsoft Teams สำเร็จ · Team Lead: ${leadId}`,
    'warning',
    [sampleSpan],
    `ตัวอย่างการรวมวันลาต่อเนื่อง 3 วันเป็น 1 Event (แสดงเฉพาะรหัส 8 หลัก ตามนโยบายความเป็นส่วนตัว · ${LEAVE_TYPES.V.shortTh})`
  );
}

export async function sendTeamsAdaptiveCard(
  webhookUrl: string,
  payload: TeamsAdaptiveCardPayload
): Promise<{ ok: boolean; status: number; detail?: string }> {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return {
      ok: false,
      status: res.status,
      detail: text.slice(0, 300),
    };
  }

  return { ok: true, status: res.status };
}

export function isNotifiableTeam(value: string): value is NotifiableTeamName {
  return (NOTIFIABLE_TEAMS as string[]).includes(value);
}
