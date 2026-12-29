import { createHmac, timingSafeEqual } from 'crypto';
import {
  BOT_HOLIDAYS_2027,
  DAYS_SHORT_TH,
  EMPLOYEE_ID_SET,
  LEAVE_COLLECTION_NAME,
  MONTHS_SHORT_TH,
  NOTIFIABLE_TEAMS,
  TEAM_LEAD_BY_TEAM,
  YEAR,
  type NotifiableTeamName,
} from '@/constants/leaveConfig';
import {
  durationWeight,
  formatDayCount,
  getLeaveDisplayCode,
  isBlockLeaveRemark,
  isCountableLeave,
} from '@/lib/leave-utils';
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
const LINE_PUSH_ENDPOINT = 'https://api.line.me/v2/bot/message/push';
const LINE_REPLY_ENDPOINT = 'https://api.line.me/v2/bot/message/reply';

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

const TEAM_LINE_TARGET_ENV_KEY: Record<NotifiableTeamName, string> = {
  'Team 1': 'LINE_TARGET_TEAM_1',
  'Team 2': 'LINE_TARGET_TEAM_2',
  'Team 3': 'LINE_TARGET_TEAM_3',
  'Team 4': 'LINE_TARGET_TEAM_4',
};

export function getLineTargetEnvKey(team: NotifiableTeamName): string {
  return TEAM_LINE_TARGET_ENV_KEY[team];
}

export function getLineChannelAccessToken(): string | null {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() ?? '';
  return token || null;
}

export function getLineChannelSecret(): string | null {
  const secret = process.env.LINE_CHANNEL_SECRET?.trim() ?? '';
  return secret || null;
}

export function isLineNotificationsPaused(): boolean {
  const flag = process.env.LINE_NOTIFICATIONS_PAUSED?.trim().toLowerCase() ?? '';
  return flag === 'true' || flag === '1';
}

/**
 * Valid LINE push target IDs:
 * - U... (1-on-1 userId)
 * - C... (groupId)
 * - R... (roomId)
 */
export function getLineTargetForTeam(team: NotifiableTeamName): string | null {
  const key = TEAM_LINE_TARGET_ENV_KEY[team];
  const raw = process.env[key]?.trim() ?? '';
  if (!raw || !/^[UCR][0-9a-fA-F]{16,}$/.test(raw)) {
    return null;
  }
  return raw;
}

/**
 * Verify LINE webhook X-Line-Signature header using HMAC-SHA256.
 */
export function verifyLineSignature(
  rawBody: string,
  signatureHeader: string,
  channelSecret: string
): boolean {
  if (!signatureHeader || !channelSecret) return false;
  const expected = createHmac('sha256', channelSecret)
    .update(rawBody)
    .digest('base64');
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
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
    (sum, e) => sum + (isCountableLeave(e) ? durationWeight(e.duration) : 0),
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
 * Format a ConsecutiveLeaveSpan into readable Thai lines for LINE Flex Messages.
 */
export function formatSpanSummary(span: ConsecutiveLeaveSpan): {
  typeBadge: string;
  dateLine: string;
  detailLine: string | null;
  remarkLine: string | null;
} {
  const uniqueDisplayBadges = Array.from(
    new Set(
      span.entries.map((e) =>
        isBlockLeaveRemark(e.remark)
          ? '[VB Block Leave]'
          : `[${e.type} ${LEAVE_TITLE_TH[e.type]}]`
      )
    )
  );
  const typeBadge = uniqueDisplayBadges.join(' / ');

  const allFull = span.entries.every((e) => e.duration === 'FULL');
  const isSingle = span.entries.length === 1;

  let dateLine: string;
  let detailLine: string | null = null;

  if (isSingle) {
    const only = span.entries[0];
    dateLine = `${formatThaiDateShort(only.leaveDate)} (${DURATION_SHORT_TH[only.duration]})`;
  } else {
    const startLabel = formatThaiDateShort(span.startDate, false);
    const endLabel = formatThaiDateShort(span.endDate, true);
    dateLine = `${startLabel} – ${endLabel} (${span.workingDayCount} วันทำงาน / รวม ${formatDayCount(span.totalLeaveDays)} วันลา)`;

    if (!allFull || uniqueDisplayBadges.length > 1) {
      const breakdown = span.entries
        .map((e) => {
          const [, m, d] = parseDateParts(e.leaveDate);
          const dur =
            e.duration === 'FULL'
              ? 'เต็มวัน'
              : e.duration === 'AM'
                ? 'ครึ่งเช้า'
                : 'ครึ่งบ่าย';
          const code = getLeaveDisplayCode(e.type, e.remark);
          return `${d} ${MONTHS_SHORT_TH[m - 1]}: ${code} ${dur}`;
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
// Firestore REST Readers (Server-side, Firestore Enterprise compatible)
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

  const endpoint = `${cfg.baseUrl}:runQuery?key=${encodeURIComponent(cfg.apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: LEAVE_COLLECTION_NAME }],
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Firestore runQuery (all) failed (${res.status}): ${errText.slice(0, 200)}`
    );
  }

  const rows = (await res.json()) as Array<{
    document?: { fields?: FirestoreDocFields };
  }>;

  const entries: NotificationLeaveEntry[] = [];
  for (const row of rows) {
    const parsed = parseFirestoreDoc(row.document?.fields);
    if (parsed) entries.push(parsed);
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
// LINE Messaging API Flex Message Builders & Senders
// ============================================================================

export interface LineFlexMessage {
  type: 'flex';
  altText: string;
  contents: Record<string, unknown>;
}

interface FlexThemeColors {
  headerBg: string;
  headerText: string;
  headerSubText: string;
}

const LINE_THEME: Record<'daily' | 'urgent' | 'cancel', FlexThemeColors> = {
  // Krungsri Yellow primary header for 08:30 daily reminder & tests
  daily: {
    headerBg: '#FFD400',
    headerText: '#2B2623',
    headerSubText: '#4A3300',
  },
  // Rose alert header for urgent same-day / post-08:30 leave
  urgent: {
    headerBg: '#DC2626',
    headerText: '#FFFFFF',
    headerSubText: '#FEE2E2',
  },
  // Emerald header for cancelled urgent leave
  cancel: {
    headerBg: '#059669',
    headerText: '#FFFFFF',
    headerSubText: '#D1FAE5',
  },
};

function buildSpanFlexBoxes(
  spans: ConsecutiveLeaveSpan[]
): Record<string, unknown>[] {
  return spans.map((span, idx) => {
    const formatted = formatSpanSummary(span);
    const contents: Record<string, unknown>[] = [
      {
        type: 'box',
        layout: 'baseline',
        spacing: 'sm',
        contents: [
          {
            type: 'text',
            text: span.empId,
            weight: 'bold',
            size: 'md',
            color: '#0F172A',
            flex: 0,
          },
          {
            type: 'text',
            text: formatted.typeBadge,
            weight: 'bold',
            size: 'sm',
            color: '#8C6000',
            wrap: true,
          },
        ],
      },
      {
        type: 'text',
        text: formatted.dateLine,
        size: 'sm',
        color: '#334155',
        wrap: true,
        margin: 'xs',
      },
    ];

    if (formatted.detailLine) {
      contents.push({
        type: 'text',
        text: formatted.detailLine,
        size: 'xs',
        color: '#64748B',
        wrap: true,
        margin: 'xs',
      });
    }

    if (formatted.remarkLine) {
      contents.push({
        type: 'text',
        text: formatted.remarkLine,
        size: 'xs',
        color: '#64748B',
        wrap: true,
        margin: 'xs',
      });
    }

    return {
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#FFFDF0',
      borderColor: '#FFEB85',
      borderWidth: '1px',
      cornerRadius: '10px',
      paddingAll: '12px',
      margin: idx === 0 ? 'none' : 'sm',
      contents,
    };
  });
}

function buildLineFlexBubble(
  altText: string,
  headerTitle: string,
  subtitle: string,
  variant: 'daily' | 'urgent' | 'cancel',
  spans: ConsecutiveLeaveSpan[],
  footerNote: string
): LineFlexMessage {
  const theme = LINE_THEME[variant];

  return {
    type: 'flex',
    // LINE altText max length is 400 chars
    altText: altText.slice(0, 400),
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: theme.headerBg,
        paddingAll: '16px',
        contents: [
          {
            type: 'text',
            text: headerTitle,
            weight: 'bold',
            size: 'md',
            color: theme.headerText,
            wrap: true,
          },
          {
            type: 'text',
            text: subtitle,
            size: 'xs',
            color: theme.headerSubText,
            wrap: true,
            margin: 'xs',
          },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '14px',
        contents: [
          ...buildSpanFlexBoxes(spans),
          {
            type: 'text',
            text: footerNote,
            size: 'xxs',
            color: '#64748B',
            wrap: true,
            margin: 'md',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '12px',
        paddingTop: '0px',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#2B2623',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'เปิดตารางวันลา 2027',
              uri: APP_PUBLIC_URL,
            },
          },
        ],
      },
    },
  };
}

export function buildDailyReminderFlex(
  team: NotifiableTeamName,
  nextWorkingDay: string,
  spans: ConsecutiveLeaveSpan[]
): LineFlexMessage {
  const leadId = TEAM_LEAD_BY_TEAM[team];
  const dateShort = formatThaiDateShort(nextWorkingDay);
  return buildLineFlexBubble(
    `📅 แจ้งเตือนวันลาลูกทีม ${team} (${dateShort} · ${spans.length} คน)`,
    `📅 แจ้งเตือนวันลาลูกทีมล่วงหน้า — ${team}`,
    `เริ่มลาวันทำงานถัดไป: ${dateShort} (${spans.length} คน) · Lead: ${leadId}`,
    'daily',
    spans,
    'หากลูกทีมลาต่อเนื่องหลายวัน ระบบรวมแสดงเป็น 1 รายการ (ข้าม ส.–อา. และวันหยุด BOT อัตโนมัติ)'
  );
}

export function buildInstantAlertFlex(
  team: NotifiableTeamName,
  action: 'upsert' | 'delete',
  spans: ConsecutiveLeaveSpan[]
): LineFlexMessage {
  const leadId = TEAM_LEAD_BY_TEAM[team];
  const isDelete = action === 'delete';
  const empIds = spans.map((s) => s.empId).join(', ');
  return buildLineFlexBubble(
    isDelete
      ? `↩️ ยกเลิกวันลากระชั้นชิด ${team} (${empIds})`
      : `⚡ แจ้งเตือนวันลากระชั้นชิด ${team} (${empIds})`,
    isDelete
      ? `↩️ ยกเลิกวันลากระชั้นชิด — ${team}`
      : `⚡ แจ้งเตือนวันลากระชั้นชิด — ${team}`,
    isDelete
      ? `ลูกทีมยกเลิกวันลาที่มีผลวันนี้/วันทำงานถัดไป · Lead: ${leadId}`
      : `ลูกทีมลงหรือแก้ไขวันลาที่มีผลวันนี้/วันทำงานถัดไป · Lead: ${leadId}`,
    isDelete ? 'cancel' : 'urgent',
    spans,
    'แจ้งเตือนทันทีเฉพาะรายการที่มีผลวันนี้ หรือวันทำงานถัดไปหลังเวลา 08:30 น.'
  );
}

export function buildTestLineFlex(team: NotifiableTeamName): LineFlexMessage {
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
        remark: 'ข้อความทดสอบระบบแจ้งเตือน LINE (ไม่ใช่รายการลาจริง)',
      },
      {
        empId: '11284338',
        leaveDate: '2027-01-13',
        type: 'V',
        duration: 'FULL',
        remark: 'ข้อความทดสอบระบบแจ้งเตือน LINE (ไม่ใช่รายการลาจริง)',
      },
      {
        empId: '11284338',
        leaveDate: '2027-01-14',
        type: 'V',
        duration: 'FULL',
        remark: 'ข้อความทดสอบระบบแจ้งเตือน LINE (ไม่ใช่รายการลาจริง)',
      },
    ],
  };

  return buildLineFlexBubble(
    `🧪 ทดสอบแจ้งเตือนวันลา LINE — ${team}`,
    `🧪 ทดสอบระบบแจ้งเตือนวันลา — ${team}`,
    `เชื่อมต่อ LINE Messaging API สำเร็จ · Team Lead: ${leadId}`,
    'daily',
    [sampleSpan],
    'ตัวอย่างการรวมวันลาต่อเนื่อง 3 วันเป็น 1 Event (แสดงเฉพาะรหัส 8 หลัก ตามนโยบายความเป็นส่วนตัว)'
  );
}

export async function sendLinePushMessage(
  channelAccessToken: string,
  toTargetId: string,
  message: LineFlexMessage
): Promise<{ ok: boolean; status: number; detail?: string }> {
  const res = await fetch(LINE_PUSH_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${channelAccessToken}`,
    },
    body: JSON.stringify({
      to: toTargetId,
      messages: [message],
    }),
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

export async function sendLineReplyText(
  channelAccessToken: string,
  replyToken: string,
  text: string
): Promise<{ ok: boolean; status: number }> {
  const res = await fetch(LINE_REPLY_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${channelAccessToken}`,
    },
    body: JSON.stringify({
      replyToken,
      messages: [{ type: 'text', text }],
    }),
  });
  return { ok: res.ok, status: res.status };
}

export function isNotifiableTeam(value: string): value is NotifiableTeamName {
  return (NOTIFIABLE_TEAMS as string[]).includes(value);
}
