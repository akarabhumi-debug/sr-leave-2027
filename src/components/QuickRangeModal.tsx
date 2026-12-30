'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type {
  BotHolidayMap,
  Employee,
  LeaveDataMap,
  LeaveDuration,
  LeaveType,
} from '@/types/leave';
import {
  LEAVE_TYPE_LIST,
  LEAVE_TYPES,
  MAX_REMARK_LENGTH,
  YEAR,
} from '@/constants/leaveConfig';
import {
  applyBlockLeaveToggleToRemark,
  durationWeight,
  formatDayCount,
  getEmpStats,
  getWorkingDatesInRange,
  isBlockLeaveRemark,
  toDateStr,
} from '@/lib/leave-utils';

interface QuickRangeModalProps {
  isOpen: boolean;
  currentMonth: number;
  currentUser: Employee | null;
  leaveData: LeaveDataMap;
  holidays: BotHolidayMap;
  onClose: () => void;
  onSubmit: (
    dates: string[],
    type: LeaveType,
    duration: LeaveDuration,
    remark: string
  ) => void;
}

export function QuickRangeModal({
  isOpen,
  currentMonth,
  currentUser,
  leaveData,
  holidays,
  onClose,
  onSubmit,
}: QuickRangeModalProps) {
  const [startDate, setStartDate] = useState(`${YEAR}-01-01`);
  const [endDate, setEndDate] = useState(`${YEAR}-01-01`);
  const [type, setType] = useState<LeaveType>('V');
  const [duration, setDuration] = useState<LeaveDuration>('FULL');
  const [remark, setRemark] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultStart = toDateStr(YEAR, currentMonth, 1);
      setStartDate(defaultStart);
      setEndDate(defaultStart);
      setType('V');
      setDuration('FULL');
      setRemark('');
    }
  }, [isOpen, currentMonth]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const workingDates = useMemo(
    () => getWorkingDatesInRange(startDate, endDate, holidays),
    [startDate, endDate, holidays]
  );

  const preview = useMemo(() => {
    const totalDays = workingDates.length * durationWeight(duration);
    if (!currentUser) {
      return { totalDays, projectedRest: null, eligible: 0 };
    }
    const stats = getEmpStats(currentUser, leaveData, holidays);
    if (type !== 'V') {
      return { totalDays, projectedRest: null, eligible: stats.eligible };
    }
    let existingV = 0;
    const userRecs = leaveData[currentUser.id] ?? {};
    for (const dStr of workingDates) {
      const ex = userRecs[dStr];
      if (ex && ex.type === 'V') {
        existingV += durationWeight(ex.duration);
      }
    }
    const projectedRest = stats.restV - (totalDays - existingV);
    return { totalDays, projectedRest, eligible: stats.eligible };
  }, [workingDates, duration, type, currentUser, leaveData, holidays]);

  if (!isOpen || !currentUser) return null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (workingDates.length === 0) return;
    onSubmit(workingDates, type, duration, remark.trim());
  };

  return (
    <div
      id="rangeModal"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rangeModalTitle"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md max-h-[92vh] overflow-y-auto animate-pop"
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h3
              id="rangeModalTitle"
              className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug"
            >
              ลงวันหยุดต่อเนื่อง (Quick Range)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
              ระบบจะข้ามวันเสาร์-อาทิตย์ และวันหยุด BOT ให้อัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 shrink-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
          {/* Employee (Locked to logged-in user) */}
          <div>
            <label
              htmlFor="rangeEmp"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 leading-normal mb-1.5"
            >
              รหัสพนักงาน (ล็อกตามผู้ใช้งานที่ล็อกอิน)
            </label>
            <select
              id="rangeEmp"
              value={currentUser.id}
              disabled
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-xs sm:text-sm leading-normal rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-mono font-semibold cursor-not-allowed"
            >
              <option value={currentUser.id}>
                {currentUser.id} · {currentUser.name} — {currentUser.team} (สิทธิ์{' '}
                {currentUser.quota_2027} วัน)
              </option>
            </select>
          </div>

          {/* Leave Type & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-[1.45fr_1fr] gap-3">
            <div>
              <label
                htmlFor="rangeType"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 leading-normal mb-1.5"
              >
                ประเภทการลา
              </label>
              <select
                id="rangeType"
                value={type}
                onChange={(e) => {
                  const nextType = e.target.value as LeaveType;
                  setType(nextType);
                  if (nextType !== 'V' && isBlockLeaveRemark(remark)) {
                    setRemark((prev) =>
                      applyBlockLeaveToggleToRemark(prev, false)
                    );
                  }
                }}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-xs sm:text-sm leading-normal rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
              >
                {LEAVE_TYPE_LIST.map((code) => (
                  <option key={code} value={code}>
                    {LEAVE_TYPES[code].optionLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="rangeDuration"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 leading-normal mb-1.5"
              >
                ระยะเวลาต่อวัน
              </label>
              <select
                id="rangeDuration"
                value={duration}
                onChange={(e) => setDuration(e.target.value as LeaveDuration)}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-xs sm:text-sm leading-normal rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
              >
                <option value="FULL">เต็มวัน (1.0 วัน)</option>
                <option value="AM">ครึ่งเช้า (0.5 วัน)</option>
                <option value="PM">ครึ่งบ่าย (0.5 วัน)</option>
              </select>
            </div>
          </div>

          {/* Block Leave (VB) Toggle */}
          <div
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
              isBlockLeaveRemark(remark)
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/50'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-emerald-200 dark:bg-emerald-900/90 text-emerald-900 dark:text-emerald-200 border border-emerald-400 dark:border-emerald-600/80 text-[11px] font-bold leading-none">
                  VB
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-normal">
                  ตั้งเป็น Block Leave (VB)
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                เปิดเพื่อแสดงเป็น VB อัตโนมัติ (หักสิทธิ์พักร้อน V) ไม่ต้องพิมพ์คำว่า Block Leave เอง
              </div>
            </div>
            <button
              id="rangeVbToggle"
              type="button"
              role="switch"
              aria-checked={isBlockLeaveRemark(remark)}
              aria-label="เปิดหรือปิดโหมด Block Leave (VB)"
              onClick={() => {
                const nextEnable = !isBlockLeaveRemark(remark);
                if (nextEnable) setType('V');
                setRemark((prev) =>
                  applyBlockLeaveToggleToRemark(prev, nextEnable)
                );
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${
                isBlockLeaveRemark(remark) ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                  isBlockLeaveRemark(remark) ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="rangeStart"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 leading-normal mb-1.5"
              >
                ตั้งแต่วันที่
              </label>
              <input
                id="rangeStart"
                type="date"
                min={`${YEAR}-01-01`}
                max={`${YEAR}-12-31`}
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setStartDate(val);
                  if (val && endDate && val > endDate) {
                    setEndDate(val);
                  }
                }}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
                required
              />
            </div>
            <div>
              <label
                htmlFor="rangeEnd"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 leading-normal mb-1.5"
              >
                ถึงวันที่
              </label>
              <input
                id="rangeEnd"
                type="date"
                min={`${YEAR}-01-01`}
                max={`${YEAR}-12-31`}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
                required
              />
            </div>
          </div>

          {/* Remark */}
          <div>
            <label
              htmlFor="rangeRemark"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 leading-normal mb-1.5"
            >
              Remark (หมายเหตุ)
            </label>
            <input
              id="rangeRemark"
              type="text"
              maxLength={MAX_REMARK_LENGTH}
              value={remark}
              onChange={(e) => {
                const nextRemark = e.target.value;
                setRemark(nextRemark);
                if (isBlockLeaveRemark(nextRemark) && type !== 'V') {
                  setType('V');
                }
              }}
              placeholder="ระบุเหตุผลเพิ่มเติม (ถ้าเปิด VB ไม่ต้องพิมพ์เอง)"
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-xs sm:text-sm leading-normal rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
            />
          </div>

          {/* Live Calculation Preview */}
          <div
            id="rangePreviewBox"
            className="rounded-xl bg-brand-50 dark:bg-brand-400/10 border border-brand-200 dark:border-brand-400/30 p-3.5 text-xs leading-relaxed text-brand-950 dark:text-brand-100 space-y-1"
          >
            {workingDates.length === 0 ? (
              <div className="text-rose-600 dark:text-rose-400 font-medium">
                ไม่มีวันทำงานในช่วงวันที่ที่เลือก (อาจตรงกับเสาร์-อาทิตย์ หรือวันหยุด
                BOT)
              </div>
            ) : (
              <>
                <div>
                  จำนวนวันทำงานที่นับจริง:{' '}
                  <strong className="tabular-nums">
                    {type === 'T'
                      ? `${workingDates.length} วัน (อบรม — ไม่นับรวมยอดวันลา)`
                      : `${workingDates.length} วัน (${formatDayCount(preview.totalDays)} วันลา)`}
                  </strong>
                </div>
                {preview.projectedRest !== null && (
                  <div>
                    พักร้อนคงเหลือหลังลงรายการ:{' '}
                    <strong
                      className={`tabular-nums ${
                        preview.projectedRest < 0
                          ? 'font-extrabold text-red-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {formatDayCount(preview.projectedRest)} /{' '}
                      {preview.eligible} วัน
                    </strong>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium leading-normal text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50"
            >
              ยกเลิก
            </button>
            <button
              id="rangeSubmitBtn"
              type="submit"
              disabled={workingDates.length === 0}
              className="min-h-[44px] sm:min-h-[40px] px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold leading-normal text-brand-950 bg-brand-400 hover:bg-brand-500 active:scale-[0.98] shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ยืนยันลงวันหยุด
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
