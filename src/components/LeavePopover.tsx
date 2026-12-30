'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { LeaveDuration, LeaveRecord, LeaveType } from '@/types/leave';
import {
  DAYS_SHORT_TH,
  EMPLOYEE_NAME_BY_ID,
  LEAVE_TYPE_LIST,
  LEAVE_TYPES,
  MAX_REMARK_LENGTH,
  MONTHS_TH,
  YEAR,
} from '@/constants/leaveConfig';
import {
  applyBlockLeaveToggleToRemark,
  isBlockLeaveRemark,
} from '@/lib/leave-utils';

export interface PopoverTarget {
  empId: string;
  dateStr: string;
  anchorRect: DOMRect;
  existing: LeaveRecord | null;
}

interface LeavePopoverProps {
  target: PopoverTarget | null;
  onClose: () => void;
  onSave: (
    empId: string,
    dateStr: string,
    type: LeaveType,
    duration: LeaveDuration,
    remark: string
  ) => void;
  onDelete: (empId: string, dateStr: string) => void;
}

const DURATION_OPTIONS: { value: LeaveDuration; label: string }[] = [
  { value: 'FULL', label: 'เต็มวัน (1.0)' },
  { value: 'AM', label: 'เช้า (0.5)' },
  { value: 'PM', label: 'บ่าย (0.5)' },
];

export function LeavePopover({
  target,
  onClose,
  onSave,
  onDelete,
}: LeavePopoverProps) {
  const [type, setType] = useState<LeaveType>('V');
  const [duration, setDuration] = useState<LeaveDuration>('FULL');
  const [remark, setRemark] = useState('');
  const [desktopPos, setDesktopPos] = useState<{ left: number; top: number } | null>(
    null
  );
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!target) return;
    setType(target.existing?.type ?? 'V');
    setDuration(target.existing?.duration ?? 'FULL');
    setRemark(target.existing?.remark ?? '');

    if (typeof window !== 'undefined' && window.innerWidth >= 640) {
      const rect = target.anchorRect;
      const popW = 288;
      const popH = 380;
      let left = rect.left + rect.width / 2 - popW / 2;
      let top = rect.bottom + 8;

      if (left + popW > window.innerWidth - 12) {
        left = window.innerWidth - popW - 12;
      }
      if (left < 12) left = 12;
      if (top + popH > window.innerHeight - 12) {
        top = rect.top - popH - 8;
      }
      if (top < 12) top = 12;

      setDesktopPos({ left, top });
    } else {
      setDesktopPos(null);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [target, onClose]);

  if (!target) return null;

  const [, mStr, dStr] = target.dateStr.split('-');
  const mIdx = parseInt(mStr, 10) - 1;
  const dNum = parseInt(dStr, 10);
  const dow = new Date(YEAR, mIdx, dNum).getDay();
  const dateLabel = `${DAYS_SHORT_TH[dow]} ${dNum} ${MONTHS_TH[mIdx]} ${YEAR}`;

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        id="popoverBackdrop"
        onClick={onClose}
        className="sm:hidden fixed inset-0 z-40 bg-slate-900/45 dark:bg-black/70 backdrop-blur-[1px]"
      />

      {/* Mini Popover (desktop) / Bottom Sheet (mobile) */}
      <div
        id="miniPopover"
        ref={popoverRef}
        onClick={(e) => e.stopPropagation()}
        style={
          desktopPos
            ? { left: `${desktopPos.left}px`, top: `${desktopPos.top}px` }
            : undefined
        }
        className="fixed z-50 w-full sm:w-72 inset-x-0 bottom-0 sm:inset-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl sm:shadow-xl border-t sm:border border-slate-200 dark:border-slate-800 p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:p-4 animate-pop mobile-bottom-sheet"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3" />

        <div className="flex items-start justify-between gap-2 mb-3.5 sm:mb-3">
          <div>
            <div
              id="popEmpName"
              className="text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug flex items-baseline gap-1.5 flex-wrap"
            >
              <span className="font-mono tabular-nums">{target.empId}</span>
              {EMPLOYEE_NAME_BY_ID[target.empId] && (
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {EMPLOYEE_NAME_BY_ID[target.empId]}
                </span>
              )}
            </div>
            <div id="popDateLabel" className="text-xs text-slate-500 dark:text-slate-400 leading-normal mt-0.5">
              {dateLabel}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] -mt-1.5 -mr-1.5 sm:mt-0 sm:mr-0 flex items-center justify-center rounded-xl sm:rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 sm:w-4 sm:h-4"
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

        {/* Duration Toggle */}
        <div className="mb-3.5 sm:mb-3">
          <label className="block text-xs sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-normal mb-1.5">
            ระยะเวลา
          </label>
          <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {DURATION_OPTIONS.map((opt) => {
              const active = duration === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDuration(opt.value)}
                  className={`min-h-[40px] sm:min-h-[32px] py-1.5 rounded-lg text-xs sm:text-[11px] font-semibold leading-normal transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-brand-800 dark:text-brand-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Leave Type Grid */}
        <div className="mb-3.5 sm:mb-3">
          <label className="block text-xs sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-normal mb-1.5">
            ประเภทการลา
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {LEAVE_TYPE_LIST.map((code) => {
              const meta = LEAVE_TYPES[code];
              const active = type === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setType(code);
                    if (code !== 'V' && isBlockLeaveRemark(remark)) {
                      setRemark((prev) =>
                        applyBlockLeaveToggleToRemark(prev, false)
                      );
                    }
                  }}
                  className={`min-h-[52px] sm:min-h-[44px] py-2 rounded-xl border text-center transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 ${
                    active
                      ? `${meta.active} shadow-sm`
                      : `${meta.bg} ${meta.text} ${meta.border} hover:opacity-90`
                  }`}
                >
                  <div className="font-bold text-xs leading-snug">{meta.code}</div>
                  <div className="text-[11px] sm:text-[10px] leading-normal">
                    {meta.shortTh}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Block Leave (VB) Toggle */}
        <div
          className={`mb-3.5 sm:mb-3 rounded-xl border px-3 py-2.5 flex items-center justify-between gap-3 transition-colors ${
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
                Block Leave
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal mt-0.5">
              เปิดเพื่อแสดงเป็น VB (หักสิทธิ์พักร้อน V)
            </div>
          </div>
          <button
            id="popVbToggle"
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

        {/* Remark */}
        <div className="mb-4 sm:mb-3">
          <label
            htmlFor="popRemark"
            className="block text-xs sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-normal mb-1.5"
          >
            Remark (หมายเหตุ)
          </label>
          <input
            id="popRemark"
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
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSave(
                  target.empId,
                  target.dateStr,
                  isBlockLeaveRemark(remark) ? 'V' : type,
                  duration,
                  remark.trim()
                );
              }
            }}
            placeholder="เช่น ธุระส่วนตัว (ถ้าเปิด VB ไม่ต้องพิมพ์เอง)"
            className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-2 sm:px-2.5 sm:py-1.5 text-sm sm:text-xs leading-normal rounded-xl sm:rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500 transition-colors"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {target.existing && (
            <button
              id="popDeleteBtn"
              type="button"
              onClick={() => onDelete(target.empId, target.dateStr)}
              className="min-h-[44px] sm:min-h-[34px] px-3.5 sm:px-2.5 py-2 sm:py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold leading-normal text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 border border-rose-200 dark:border-rose-800/80 transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
            >
              ลบวันลา
            </button>
          )}
          <div className="flex items-center gap-2 sm:gap-1.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[34px] px-4 sm:px-3 py-2 sm:py-1.5 rounded-xl sm:rounded-lg text-xs font-medium leading-normal text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50"
            >
              ยกเลิก
            </button>
            <button
              id="popSaveBtn"
              type="button"
              onClick={() =>
                onSave(
                  target.empId,
                  target.dateStr,
                  isBlockLeaveRemark(remark) ? 'V' : type,
                  duration,
                  remark.trim()
                )
              }
              className="min-h-[44px] sm:min-h-[34px] px-5 sm:px-4 py-2 sm:py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold leading-normal text-brand-950 bg-brand-400 hover:bg-brand-500 active:scale-[0.98] shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900"
            >
              บันทึก
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
