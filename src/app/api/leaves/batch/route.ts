import { NextRequest, NextResponse } from 'next/server';
import {
  isValid2027WorkingDate,
  isValidDuration,
  isValidEmployeeId,
  isValidLeaveType,
  sanitizeRemark,
  upsertBatchLeavesOnServer,
} from '@/lib/firestore-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BATCH_DATES = 260;

export async function POST(request: NextRequest) {
  try {
    const callerId = request.headers.get('x-employee-id')?.trim() ?? '';
    const body = (await request.json()) as Record<string, unknown>;
    const empId = body.emp_id;
    const leaveDates = body.leave_dates;
    const leaveType = body.leave_type;
    const duration = body.duration;
    const remark = sanitizeRemark(body.remark);

    if (!isValidEmployeeId(callerId) || !isValidEmployeeId(empId)) {
      return NextResponse.json(
        { error: 'ไม่พบรหัสพนักงานนี้ในระบบ' },
        { status: 400 }
      );
    }
    if (callerId !== empId) {
      return NextResponse.json(
        { error: 'สามารถลงวันหยุดได้เฉพาะรหัสพนักงานของตนเองเท่านั้น' },
        { status: 403 }
      );
    }
    if (!Array.isArray(leaveDates) || leaveDates.length === 0) {
      return NextResponse.json(
        { error: 'กรุณาเลือกอย่างน้อย 1 วันทำงาน' },
        { status: 400 }
      );
    }
    // Bound raw input array length before iterating/deduplicating
    if (leaveDates.length > MAX_BATCH_DATES) {
      return NextResponse.json(
        { error: 'จำนวนวันเกินขอบเขตที่กำหนด' },
        { status: 400 }
      );
    }

    const validDates = Array.from(
      new Set(
        leaveDates.filter(
          (d): d is string => typeof d === 'string' && isValid2027WorkingDate(d)
        )
      )
    );

    if (validDates.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบวันทำงานปี 2027 ในช่วงวันที่ที่เลือก' },
        { status: 400 }
      );
    }
    if (!isValidLeaveType(leaveType) || !isValidDuration(duration)) {
      return NextResponse.json(
        { error: 'ประเภทการลาหรือระยะเวลาไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    await upsertBatchLeavesOnServer(
      empId,
      validDates,
      leaveType,
      duration,
      remark
    );

    return NextResponse.json({ ok: true, count: validDates.length });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Failed to save batch leaves';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
