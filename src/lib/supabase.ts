import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  BotHoliday,
  BotHolidayMap,
  Employee,
  LeaveDataMap,
  LeaveDuration,
  LeaveEntryRow,
  LeaveType,
  TeamName,
} from '@/types/leave';
import { YEAR } from '@/lib/constants';
import { rowsToLeaveDataMap } from '@/lib/leave-utils';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured: boolean =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseAnonKey.includes('your-supabase-anon-key');

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return clientInstance;
}

export interface InitialSupabasePayload {
  employees: Employee[];
  holidays: BotHolidayMap;
  leaveData: LeaveDataMap;
}

export async function fetchInitialSupabaseData(
  client: SupabaseClient
): Promise<InitialSupabasePayload> {
  const [empRes, holRes, leaveRes] = await Promise.all([
    client
      .from('employees')
      .select('id, team, team_order, sort_order, quota_2027')
      .order('team_order', { ascending: true })
      .order('sort_order', { ascending: true }),
    client
      .from('bot_holidays')
      .select('holiday_date, name_th')
      .gte('holiday_date', `${YEAR}-01-01`)
      .lte('holiday_date', `${YEAR}-12-31`)
      .order('holiday_date', { ascending: true }),
    client
      .from('leave_entries')
      .select('id, emp_id, leave_date, leave_type, duration, remark, updated_at')
      .gte('leave_date', `${YEAR}-01-01`)
      .lte('leave_date', `${YEAR}-12-31`),
  ]);

  if (empRes.error) {
    throw new Error(`โหลดข้อมูลพนักงานไม่สำเร็จ: ${empRes.error.message}`);
  }
  if (holRes.error) {
    throw new Error(`โหลดวันหยุด BOT ไม่สำเร็จ: ${holRes.error.message}`);
  }
  if (leaveRes.error) {
    throw new Error(`โหลดรายการวันลาไม่สำเร็จ: ${leaveRes.error.message}`);
  }

  const employees: Employee[] = (empRes.data ?? []).map((row) => ({
    id: String(row.id),
    team: row.team as TeamName,
    team_order: Number(row.team_order),
    sort_order: Number(row.sort_order),
    quota_2027: Number(row.quota_2027),
  }));

  const holidays: BotHolidayMap = {};
  for (const row of (holRes.data ?? []) as BotHoliday[]) {
    holidays[String(row.holiday_date).slice(0, 10)] = row.name_th;
  }

  const leaveData = rowsToLeaveDataMap((leaveRes.data ?? []) as LeaveEntryRow[]);

  return { employees, holidays, leaveData };
}

export async function verifyEmployeeInSupabase(
  client: SupabaseClient,
  empId: string
): Promise<Employee | null> {
  const { data, error } = await client
    .from('employees')
    .select('id, team, team_order, sort_order, quota_2027')
    .eq('id', empId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) return null;

  return {
    id: String(data.id),
    team: data.team as TeamName,
    team_order: Number(data.team_order),
    sort_order: Number(data.sort_order),
    quota_2027: Number(data.quota_2027),
  };
}

export interface UpsertLeaveInput {
  emp_id: string;
  leave_date: string;
  leave_type: LeaveType;
  duration: LeaveDuration;
  remark: string;
}

export async function upsertLeaveEntriesInSupabase(
  client: SupabaseClient,
  entries: UpsertLeaveInput[]
): Promise<LeaveEntryRow[]> {
  const payload = entries.map((item) => ({
    emp_id: item.emp_id,
    leave_date: item.leave_date,
    leave_type: item.leave_type,
    duration: item.duration,
    remark: item.remark,
    updated_at: new Date().toISOString(),
  }));

  const { data, error } = await client
    .from('leave_entries')
    .upsert(payload, { onConflict: 'emp_id,leave_date' })
    .select('id, emp_id, leave_date, leave_type, duration, remark, updated_at');

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as LeaveEntryRow[];
}

export async function deleteLeaveEntryInSupabase(
  client: SupabaseClient,
  empId: string,
  leaveDate: string
): Promise<void> {
  const { error } = await client
    .from('leave_entries')
    .delete()
    .eq('emp_id', empId)
    .eq('leave_date', leaveDate);

  if (error) {
    throw new Error(error.message);
  }
}
