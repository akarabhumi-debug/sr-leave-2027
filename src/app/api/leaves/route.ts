import { NextRequest, NextResponse } from 'next/server';
import {
  deleteSingleLeaveOnServer,
  fetchAllLeavesFromServer,
  isValid2027WorkingDate,
  isValidDuration,
  isValidEmployeeId,
  isValidLeaveType,
  sanitizeRemark,
  upsertSingleLeaveOnServer,
} from '@/lib/firestore-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const callerId = request.headers.get('x-employee-id')?.trim() ?? '';
    if (!isValidEmployeeId(callerId)) {
      return NextResponse.json(
        { error: 'กรุณาเข้าสู่ระบบด้วยรหัสพนักงาน 8 หลักก่อน' },
        { status: 401 }
      );
    }

    const leaveData = await fetchAllLeavesFromServer();
    return NextResponse.json({ leaveData });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load leaves';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const callerId = request.headers.get('x-employee-id')?.trim() ?? '';
    const body = (await request.json()) as Record<string, unknown>;
    const empId = body.emp_id;
    const leaveDate = body.leave_date;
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
        { error: 'สามารถแก้ไขวันลาได้เฉพาะรหัสพนักงานของตนเองเท่านั้น' },
        { status: 403 }
      );
    }
    if (typeof leaveDate !== 'string' || !isValid2027WorkingDate(leaveDate)) {
      return NextResponse.json(
        { error: 'วันที่ไม่อยู่ในวันทำงานปี 2027 หรือตรงกับวันหยุด BOT' },
        { status: 400 }
      );
    }
    if (!isValidLeaveType(leaveType) || !isValidDuration(duration)) {
      return NextResponse.json(
        { error: 'ประเภทการลาหรือระยะเวลาไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    await upsertSingleLeaveOnServer(
      empId,
      leaveDate,
      leaveType,
      duration,
      remark
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save leave';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const callerId = request.headers.get('x-employee-id')?.trim() ?? '';
    const body = (await request.json()) as Record<string, unknown>;
    const empId = body.emp_id;
    const leaveDate = body.leave_date;

    if (!isValidEmployeeId(callerId) || !isValidEmployeeId(empId)) {
      return NextResponse.json(
        { error: 'ไม่พบรหัสพนักงานนี้ในระบบ' },
        { status: 400 }
      );
    }
    if (callerId !== empId) {
      return NextResponse.json(
        { error: 'สามารถลบวันลาได้เฉพาะรหัสพนักงานของตนเองเท่านั้น' },
        { status: 403 }
      );
    }
    if (typeof leaveDate !== 'string' || !isValid2027WorkingDate(leaveDate)) {
      return NextResponse.json(
        { error: 'วันที่ไม่อยู่ในวันทำงานปี 2027 หรือตรงกับวันหยุด BOT' },
        { status: 400 }
      );
    }

    await deleteSingleLeaveOnServer(empId, leaveDate);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to delete leave';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
