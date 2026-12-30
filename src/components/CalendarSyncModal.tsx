'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { YEAR } from '@/constants/leaveConfig';
import { downloadPersonalIcsFile } from '@/lib/calendarIcs';
import {
  durationWeight,
  formatDayCount,
  isCountableLeave,
} from '@/lib/leave-utils';
import type { Employee, LeaveRecord, ToastMessage } from '@/types/leave';

interface CalendarSyncModalProps {
  isOpen: boolean;
  currentUser: Employee | null;
  leaveRecords: Record<string, LeaveRecord> | undefined;
  onClose: () => void;
  onNotify: (msg: string, variant?: ToastMessage['variant']) => void;
}

const DEFAULT_PROD_ORIGIN = 'https://sr-leave-2027.vercel.app';

export function CalendarSyncModal({
  isOpen,
  currentUser,
  leaveRecords,
  onClose,
  onNotify,
}: CalendarSyncModalProps) {
  const [origin, setOrigin] = useState<string>(DEFAULT_PROD_ORIGIN);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const stats = useMemo(() => {
    const entries = Object.values(leaveRecords ?? {});
    const totalDays = entries.reduce(
      (sum, rec) =>
        sum + (isCountableLeave(rec) ? durationWeight(rec.duration) : 0),
      0
    );
    return {
      count: entries.length,
      totalDays,
    };
  }, [leaveRecords]);

  if (!isOpen || !currentUser) return null;

  const httpsUrl = `${origin}/api/calendar/${currentUser.id}.ics`;
  const webcalUrl = httpsUrl.replace(/^https?:\/\//i, 'webcal://');

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(httpsUrl);
      setCopied(true);
      onNotify(`คัดลอกลิงก์ปฏิทินส่วนตัว (${currentUser.id}) เรียบร้อย`, 'success');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      onNotify('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาแตะค้างที่ช่องลิงก์เพื่อคัดลอก', 'info');
    }
  };

  const handleDownloadIcs = () => {
    const count = downloadPersonalIcsFile(currentUser.id, leaveRecords);
    onNotify(
      count > 0
        ? `ดาวน์โหลดไฟล์ .ics ส่วนตัว (${count} รายการ) เรียบร้อย`
        : 'ดาวน์โหลดไฟล์ .ics เรียบร้อย (ยังไม่มีรายการวันลาในปี 2027)',
      'success'
    );
  };

  return (
    <div
      id="calendarSyncModal"
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendarSyncModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-pop">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-400 text-brand-950 flex items-center justify-center shadow-sm shrink-0">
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
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <h3
                id="calendarSyncModalTitle"
                className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug"
              >
                Sync ปฏิทินมือถือ (ส่วนตัว)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                ซิงค์เฉพาะวันลาปี {YEAR} ของรหัสพนักงานคุณเท่านั้น
              </p>
            </div>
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

        <div className="p-5 space-y-4">
          {/* Personal-Only Scope Banner */}
          <div className="rounded-xl bg-brand-50 dark:bg-brand-400/10 border border-brand-200 dark:border-brand-400/30 p-3.5 text-xs leading-relaxed text-brand-950 dark:text-brand-100 space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 font-bold">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 text-brand-700 dark:text-brand-400 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <span>
                  รหัสพนักงาน:{' '}
                  <span className="font-mono tabular-nums">
                    {currentUser.id}
                  </span>{' '}
                  ({currentUser.team})
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-400/20 text-brand-800 dark:text-brand-200 text-[11px] font-semibold leading-normal tabular-nums">
                {stats.count} รายการ ({formatDayCount(stats.totalDays)} วันลา)
              </span>
            </div>
            <p className="text-[11px] text-brand-800 dark:text-brand-300 leading-relaxed">
              ลิงก์นี้จำกัดเฉพาะวันลาของรหัสคุณเท่านั้น ไม่แสดงวันลาของเพื่อนร่วมทีม และไม่แสดงชื่อจริง
            </p>
          </div>

          {/* Section 1: iOS / Apple Calendar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                iPhone / iPad / Mac (Apple Calendar)
              </h4>
              <span className="px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-400/20 text-brand-800 dark:text-brand-200 text-[11px] font-semibold leading-normal shrink-0">
                Auto-Sync
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              แตะปุ่มด้านล่างแล้วกด <strong className="text-slate-800 dark:text-slate-200">สมัครรับ (Subscribe)</strong>{' '}
              ปฏิทินจะอัปเดตวันลาตามเว็บให้อัตโนมัติตลอดปี {YEAR}
            </p>
            <a
              id="syncAppleCalendarLink"
              href={webcalUrl}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold leading-normal bg-brand-400 text-brand-950 hover:bg-brand-500 active:scale-[0.99] transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>เพิ่มเข้า Apple Calendar (iOS / Mac)</span>
            </a>
          </div>

          {/* Section 2: Android / Google Calendar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                Android / Google Calendar
              </h4>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold leading-normal shrink-0">
                2 วิธี
              </span>
            </div>

            {/* Option A: Subscription URL */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-normal">
                วิธีที่ 1: คัดลอกลิงก์เพื่อ Auto-Sync (ทำครั้งเดียว)
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  id="personalCalendarUrlInput"
                  type="text"
                  readOnly
                  value={httpsUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="ลิงก์ปฏิทินส่วนตัว .ics"
                  className="flex-1 min-w-0 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-500"
                />
                <button
                  id="copyCalendarUrlBtn"
                  type="button"
                  onClick={handleCopyUrl}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold leading-normal bg-slate-900 dark:bg-brand-400 text-white dark:text-brand-950 hover:bg-slate-800 dark:hover:bg-brand-500 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 shrink-0"
                >
                  {copied ? 'คัดลอกแล้ว ✓' : 'คัดลอกลิงก์'}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                เปิด <strong className="text-slate-700 dark:text-slate-200">calendar.google.com</strong>{' '}
                → เมนูซ้าย <strong className="text-slate-700 dark:text-slate-200">ปฏิทินอื่นๆ (+)</strong> → เลือก{' '}
                <strong className="text-slate-700 dark:text-slate-200">จาก URL</strong> → วางลิงก์แล้วกดเพิ่ม
              </p>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-normal">
                วิธีที่ 2: ดาวน์โหลดไฟล์ .ics เข้ามือถือทันที (ไม่ต้องเปิดคอม)
              </div>
              <button
                id="downloadPersonalIcsBtn"
                type="button"
                onClick={handleDownloadIcs}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold leading-normal bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 hover:border-slate-400 dark:hover:border-slate-600 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 text-brand-700 dark:text-brand-400 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                <span>ดาวน์โหลดไฟล์ .ics ของฉัน (Leave_{YEAR}_{currentUser.id}.ics)</span>
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                แตะเปิดไฟล์ที่โหลดเพื่อเพิ่มวันลาทั้งหมดเข้าปฏิทินทันที (หากแก้ไขวันลาในเว็บภายหลัง ให้โหลดใหม่อีกครั้ง)
              </p>
            </div>
          </div>

          {/* Time Mapping Footer Note */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-slate-800 dark:text-slate-200">รูปแบบเวลา:</strong> เต็มวัน = ทั้งวัน · ครึ่งเช้า = 08:30–12:00 · ครึ่งบ่าย = 13:00–17:30
            </span>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium leading-normal text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
