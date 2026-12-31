'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  LeaveDataMap,
  LeaveDuration,
  LeaveRecord,
  LeaveType,
  MobileCalendarMode,
  RealtimeStatus,
  TabMode,
  TeamFilter,
  ToastMessage,
} from '@/types/leave';
import {
  APP_VERSION,
  AUTH_STORAGE_KEY,
  BOT_HOLIDAYS_2027,
  EMPLOYEES,
  getTeamLeadForMember,
  MAX_REMARK_LENGTH,
  THEME_STORAGE_KEY,
  YEAR,
} from '@/constants/leaveConfig';
import {
  computeMonthKpi,
  getDefaultMonthIndex,
  getFilteredEmployees,
  getHolidayName,
  isBlockLeaveRemark,
  isWeekend,
} from '@/lib/leave-utils';
import {
  buildLeaveDocId,
  deleteSingleLeaveEntry,
  getFirebaseDb,
  isFirebaseConfigured,
  saveBatchLeaveEntries,
  saveSingleLeaveEntry,
  subscribeLeaveEntries2027,
} from '@/lib/firebase';
import { exportLeaveRecordToExcel } from '@/lib/excel-export';
import { LoginOverlay } from '@/components/LoginOverlay';
import { Header } from '@/components/Header';
import { KpiStrip } from '@/components/KpiStrip';
import { MobilePersonalCalendar } from '@/components/MobilePersonalCalendar';
import { TeamMatrixTable } from '@/components/TeamMatrixTable';
import { AnnualSummaryView } from '@/components/AnnualSummaryView';
import { LeavePopover, type PopoverTarget } from '@/components/LeavePopover';
import { QuickRangeModal } from '@/components/QuickRangeModal';
import { CalendarSyncModal } from '@/components/CalendarSyncModal';
import { ChangelogModal } from '@/components/ChangelogModal';
import { ToastContainer } from '@/components/ToastContainer';

export function LeaveApp() {
  const [leaveData, setLeaveData] = useState<LeaveDataMap>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [loadingData, setLoadingData] = useState(isFirebaseConfigured);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>(
    isFirebaseConfigured ? 'connecting' : 'unconfigured'
  );

  // Navigation & Filters
  const [currentMonth, setCurrentMonth] = useState<number>(0); // 0 = Jan 2027
  const [currentTab, setCurrentTab] = useState<TabMode>('calendar');
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('ALL');
  const [mobileCalendarMode, setMobileCalendarMode] =
    useState<MobileCalendarMode>('grid');

  // Popover, Modal, Toasts
  const [popoverTarget, setPopoverTarget] = useState<PopoverTarget | null>(null);
  const [rangeModalOpen, setRangeModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(0);

  const showToast = useCallback(
    (message: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `toast-${++toastSeq.current}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  // Sync dark mode state with document class initialized in RootLayout
  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  // Restore logged-in 8-digit Employee ID session & set initial real-time month
  useEffect(() => {
    setCurrentMonth(getDefaultMonthIndex());
    try {
      const savedId = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (savedId && EMPLOYEES.some((e) => e.id === savedId)) {
        setCurrentUserId(savedId);
      }
    } catch {
      // Ignore storage read errors
    }
    setAuthReady(true);
  }, []);

  // Track browser online/offline transitions
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const handleOffline = () => {
      setRealtimeStatus('offline');
      showToast('ขาดการเชื่อมต่ออินเทอร์เน็ต กำลังทำงานในโหมดออฟไลน์', 'error');
    };
    const handleOnline = () => {
      setRealtimeStatus('connecting');
      showToast('กลับมาออนไลน์แล้ว กำลังซิงค์ข้อมูลล่าสุด...', 'info');
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [showToast]);

  // Subscribe once to Firestore `leave_entries_2027` via onSnapshot()
  useEffect(() => {
    const db = getFirebaseDb();
    if (!db) {
      setLoadingData(false);
      setRealtimeStatus('unconfigured');
      return;
    }

    setRealtimeStatus('connecting');

    const unsubscribe = subscribeLeaveEntries2027(
      db,
      (nextMap, meta) => {
        setLeaveData(nextMap);
        setLoadingData(false);
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setRealtimeStatus('offline');
        } else {
          setRealtimeStatus(meta.fromCache ? 'connecting' : 'live');
        }
      },
      (err) => {
        setLoadingData(false);
        setRealtimeStatus('offline');
        showToast(`ไม่สามารถซิงค์ข้อมูลได้: ${err.message}`, 'error');
      }
    );

    return () => {
      unsubscribe();
    };
  }, [showToast]);

  const currentUser = useMemo(
    () => EMPLOYEES.find((e) => e.id === currentUserId) ?? null,
    [currentUserId]
  );

  const filteredEmployees = useMemo(
    () => getFilteredEmployees(EMPLOYEES, teamFilter),
    [teamFilter]
  );

  const kpiStats = useMemo(
    () =>
      computeMonthKpi(
        filteredEmployees,
        currentMonth,
        leaveData,
        BOT_HOLIDAYS_2027
      ),
    [filteredEmployees, currentMonth, leaveData]
  );

  // ---------- AUTH HANDLERS ----------
  const handleLogin = useCallback(
    async (empId: string): Promise<{ ok: boolean; error?: string }> => {
      const found = EMPLOYEES.find((e) => e.id === empId);
      if (!found) {
        return {
          ok: false,
          error: 'ไม่พบรหัสพนักงานนี้ในระบบ กรุณาตรวจสอบอีกครั้ง',
        };
      }

      setCurrentUserId(found.id);
      try {
        window.localStorage.setItem(AUTH_STORAGE_KEY, found.id);
      } catch {
        // Ignore storage write errors
      }
      showToast(
        `เข้าสู่ระบบด้วยรหัส ${found.id} (${found.name} · ${found.team})`,
        'success'
      );
      return { ok: true };
    },
    [showToast]
  );

  const handleLogout = useCallback(() => {
    setCurrentUserId(null);
    setPopoverTarget(null);
    setRangeModalOpen(false);
    setSyncModalOpen(false);
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  // ---------- NAVIGATION HANDLERS ----------
  const handleSwitchTab = useCallback((tab: TabMode) => {
    setCurrentTab(tab);
    setPopoverTarget(null);
  }, []);

  const handleChangeMonth = useCallback((delta: number) => {
    setCurrentMonth((prev) => (prev + delta + 12) % 12);
    setPopoverTarget(null);
  }, []);

  const handleSelectMonth = useCallback((monthIdx: number) => {
    setCurrentMonth(monthIdx);
    setPopoverTarget(null);
  }, []);

  const handleTeamFilterChange = useCallback((team: TeamFilter) => {
    setTeamFilter(team);
    setPopoverTarget(null);
  }, []);

  // ---------- CELL CLICK & POPOVER HANDLERS ----------
  const handleCellClick = useCallback(
    (empId: string, dateStr: string, anchorRect: DOMRect) => {
      if (!currentUserId || empId !== currentUserId) {
        showToast(
          'คุณสามารถแก้ไขวันลาได้เฉพาะบรรทัดรหัสพนักงานของตนเองเท่านั้น',
          'error'
        );
        return;
      }

      const [, mStr, dStr] = dateStr.split('-');
      const mIdx = parseInt(mStr, 10) - 1;
      const dNum = parseInt(dStr, 10);
      if (
        !dateStr.startsWith(`${YEAR}-`) ||
        isWeekend(YEAR, mIdx, dNum) ||
        getHolidayName(BOT_HOLIDAYS_2027, dateStr)
      ) {
        return;
      }

      const existing = leaveData[empId]?.[dateStr] ?? null;
      setPopoverTarget({ empId, dateStr, anchorRect, existing });
    },
    [currentUserId, leaveData, showToast]
  );

  const handleSaveEntry = useCallback(
    async (
      targetEmpId: string,
      dateStr: string,
      type: LeaveType,
      duration: LeaveDuration,
      remark: string
    ) => {
      // Strict permission guard before every setDoc
      if (!currentUserId || targetEmpId !== currentUserId) {
        showToast(
          'คุณสามารถแก้ไขวันลาได้เฉพาะบรรทัดรหัสพนักงานของตนเองเท่านั้น',
          'error'
        );
        return;
      }

      const cleanRemark = remark.trim().slice(0, MAX_REMARK_LENGTH);
      const effectiveType: LeaveType = isBlockLeaveRemark(cleanRemark)
        ? 'V'
        : type;
      const displayCode = isBlockLeaveRemark(cleanRemark) ? 'VB' : effectiveType;
      const previousEntry: LeaveRecord | undefined =
        leaveData[targetEmpId]?.[dateStr];
      const optimisticRecord: LeaveRecord = {
        id: buildLeaveDocId(targetEmpId, dateStr),
        type: effectiveType,
        duration,
        remark: cleanRemark,
      };

      // Optimistic UI update
      setLeaveData((prev) => ({
        ...prev,
        [targetEmpId]: {
          ...(prev[targetEmpId] ?? {}),
          [dateStr]: optimisticRecord,
        },
      }));
      setPopoverTarget(null);

      const db = getFirebaseDb();
      if (!db) {
        showToast(
          'ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase (กรุณาใส่ Environment Variables)',
          'error'
        );
        return;
      }

      try {
        await saveSingleLeaveEntry(
          db,
          currentUserId,
          targetEmpId,
          dateStr,
          effectiveType,
          duration,
          cleanRemark
        );
        showToast(
          `บันทึกวันลา ${displayCode}${duration !== 'FULL' ? ' (0.5)' : ''} เรียบร้อยแล้ว`,
          'success'
        );
        if (getTeamLeadForMember(targetEmpId)) {
          void fetch('/api/notifications/instant', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              empId: targetEmpId,
              action: 'upsert',
              affectedDates: [dateStr],
            }),
          }).catch(() => {});
        }
      } catch (err) {
        // Roll back optimistic state on write failure
        setLeaveData((prev) => {
          const empMap = { ...(prev[targetEmpId] ?? {}) };
          if (previousEntry) {
            empMap[dateStr] = previousEntry;
          } else {
            delete empMap[dateStr];
          }
          return { ...prev, [targetEmpId]: empMap };
        });
        const msg =
          err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ';
        showToast(`ไม่สามารถบันทึกวันลาได้: ${msg}`, 'error');
      }
    },
    [currentUserId, leaveData, showToast]
  );

  const handleDeleteEntry = useCallback(
    async (targetEmpId: string, dateStr: string) => {
      // Strict permission guard before every deleteDoc
      if (!currentUserId || targetEmpId !== currentUserId) {
        showToast(
          'คุณสามารถลบวันลาได้เฉพาะบรรทัดรหัสพนักงานของตนเองเท่านั้น',
          'error'
        );
        return;
      }

      const previousEntry: LeaveRecord | undefined =
        leaveData[targetEmpId]?.[dateStr];
      if (!previousEntry) {
        setPopoverTarget(null);
        return;
      }

      // Optimistic delete
      setLeaveData((prev) => {
        const empMap = { ...(prev[targetEmpId] ?? {}) };
        delete empMap[dateStr];
        return { ...prev, [targetEmpId]: empMap };
      });
      setPopoverTarget(null);

      const db = getFirebaseDb();
      if (!db) {
        showToast(
          'ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase (กรุณาใส่ Environment Variables)',
          'error'
        );
        return;
      }

      try {
        await deleteSingleLeaveEntry(db, currentUserId, targetEmpId, dateStr);
        showToast('ลบรายการวันลาเรียบร้อยแล้ว', 'info');
        if (getTeamLeadForMember(targetEmpId)) {
          void fetch('/api/notifications/instant', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              empId: targetEmpId,
              action: 'delete',
              affectedDates: [dateStr],
              deletedEntries: [
                {
                  leaveDate: dateStr,
                  type: previousEntry.type,
                  duration: previousEntry.duration,
                  remark: previousEntry.remark,
                },
              ],
            }),
          }).catch(() => {});
        }
      } catch (err) {
        // Roll back optimistic delete
        setLeaveData((prev) => ({
          ...prev,
          [targetEmpId]: {
            ...(prev[targetEmpId] ?? {}),
            [dateStr]: previousEntry,
          },
        }));
        const msg = err instanceof Error ? err.message : 'ลบข้อมูลไม่สำเร็จ';
        showToast(`ไม่สามารถลบวันลาได้: ${msg}`, 'error');
      }
    },
    [currentUserId, leaveData, showToast]
  );

  // ---------- QUICK RANGE HANDLER (ATOMIC writeBatch) ----------
  const handleSubmitRange = useCallback(
    async (
      dates: string[],
      type: LeaveType,
      duration: LeaveDuration,
      remark: string
    ) => {
      // Strict permission guard before writeBatch
      if (!currentUserId || dates.length === 0) return;

      const targetEmpId = currentUserId;
      const cleanRemark = remark.trim().slice(0, MAX_REMARK_LENGTH);
      const effectiveType: LeaveType = isBlockLeaveRemark(cleanRemark)
        ? 'V'
        : type;
      const validDates = dates.filter((dStr) => {
        if (!dStr.startsWith(`${YEAR}-`)) return false;
        const [, mStr, dayStr] = dStr.split('-');
        const mIdx = parseInt(mStr, 10) - 1;
        const dNum = parseInt(dayStr, 10);
        return (
          !isWeekend(YEAR, mIdx, dNum) &&
          !getHolidayName(BOT_HOLIDAYS_2027, dStr)
        );
      });

      if (validDates.length === 0) {
        showToast('ไม่พบวันทำงานในช่วงวันที่ที่เลือก', 'error');
        return;
      }

      const previousSnapshot: Record<string, LeaveRecord | undefined> = {};
      for (const dStr of validDates) {
        previousSnapshot[dStr] = leaveData[targetEmpId]?.[dStr];
      }

      // Optimistic batch update
      setLeaveData((prev) => {
        const empMap = { ...(prev[targetEmpId] ?? {}) };
        for (const dStr of validDates) {
          empMap[dStr] = {
            id: buildLeaveDocId(targetEmpId, dStr),
            type: effectiveType,
            duration,
            remark: cleanRemark,
          };
        }
        return { ...prev, [targetEmpId]: empMap };
      });
      setRangeModalOpen(false);

      const db = getFirebaseDb();
      if (!db) {
        showToast(
          'ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase (กรุณาใส่ Environment Variables)',
          'error'
        );
        return;
      }

      try {
        await saveBatchLeaveEntries(
          db,
          currentUserId,
          targetEmpId,
          validDates,
          effectiveType,
          duration,
          cleanRemark
        );
        showToast(
          `ลงวันหยุด${isBlockLeaveRemark(cleanRemark) ? ' (VB)' : ''} ${validDates.length} วันทำงาน เรียบร้อยแล้ว`,
          'success'
        );
        if (getTeamLeadForMember(targetEmpId)) {
          void fetch('/api/notifications/instant', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              empId: targetEmpId,
              action: 'upsert',
              affectedDates: validDates,
            }),
          }).catch(() => {});
        }
      } catch (err) {
        // Roll back all dates in this batch on failure
        setLeaveData((prev) => {
          const empMap = { ...(prev[targetEmpId] ?? {}) };
          for (const dStr of validDates) {
            const oldVal = previousSnapshot[dStr];
            if (oldVal) {
              empMap[dStr] = oldVal;
            } else {
              delete empMap[dStr];
            }
          }
          return { ...prev, [targetEmpId]: empMap };
        });
        const msg =
          err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ';
        showToast(`ไม่สามารถลงวันหยุดต่อเนื่องได้: ${msg}`, 'error');
      }
    },
    [currentUserId, leaveData, showToast]
  );

  // ---------- EXCEL EXPORT ----------
  const handleExportExcel = useCallback(() => {
    try {
      exportLeaveRecordToExcel(EMPLOYEES, leaveData, BOT_HOLIDAYS_2027);
      showToast('ส่งออกไฟล์ Excel เรียบร้อยแล้ว', 'success');
    } catch {
      showToast('ไม่สามารถส่งออกไฟล์ Excel ได้ กรุณาลองอีกครั้ง', 'error');
    }
  }, [leaveData, showToast]);

  return (
    <>
      <LoginOverlay
        isOpen={authReady && !currentUserId}
        onLogin={handleLogin}
      />

      <Header
        employees={EMPLOYEES}
        currentUser={currentUser}
        currentTab={currentTab}
        currentMonth={currentMonth}
        teamFilter={teamFilter}
        realtimeStatus={realtimeStatus}
        isDarkMode={isDarkMode}
        onToggleTheme={handleToggleTheme}
        onLogout={handleLogout}
        onOpenRangeModal={() => {
          if (!currentUserId) return;
          setPopoverTarget(null);
          setRangeModalOpen(true);
        }}
        onOpenSyncModal={() => {
          if (!currentUserId) return;
          setPopoverTarget(null);
          setSyncModalOpen(true);
        }}
        onExportExcel={handleExportExcel}
        onSwitchTab={handleSwitchTab}
        onChangeMonth={handleChangeMonth}
        onSelectMonth={handleSelectMonth}
        onTeamFilterChange={handleTeamFilterChange}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 py-3.5 sm:py-5 space-y-3.5 sm:space-y-4">
        {loadingData && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300 flex items-center gap-2.5 shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-ping shrink-0" />
            <span>กำลังซิงค์ข้อมูลวันลาประจำปี 2027...</span>
          </div>
        )}

        {/* Quick KPI Summary Strip */}
        <KpiStrip
          kpi={kpiStats}
          currentMonth={currentMonth}
          teamFilter={teamFilter}
          canQuickAdd={Boolean(currentUserId)}
          onSelectZeroLeaveDate={(dateStr, anchorRect) => {
            if (!currentUserId) return;
            handleCellClick(currentUserId, dateStr, anchorRect);
          }}
        />

        {/* CALENDAR VIEW */}
        {currentTab === 'calendar' && (
          <section
            id="calendarView"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden"
          >
            <div className="px-3 sm:px-4 py-2.5 bg-slate-50/80 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs leading-normal text-slate-600 dark:text-slate-300">
              {/* Mobile View Switcher (< md) */}
              <div className="flex md:hidden items-center justify-between w-full gap-2">
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 w-full">
                  <button
                    id="mobModeGridBtn"
                    type="button"
                    onClick={() => {
                      setMobileCalendarMode('grid');
                      setPopoverTarget(null);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold leading-normal transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 ${
                      mobileCalendarMode === 'grid'
                        ? 'bg-white dark:bg-slate-900 text-brand-800 dark:text-brand-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    ปฏิทินของฉัน
                  </button>
                  <button
                    id="mobModeMatrixBtn"
                    type="button"
                    onClick={() => {
                      setMobileCalendarMode('matrix');
                      setPopoverTarget(null);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold leading-normal transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 ${
                      mobileCalendarMode === 'matrix'
                        ? 'bg-white dark:bg-slate-900 text-brand-800 dark:text-brand-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    ตารางทั้งทีม
                  </button>
                </div>
              </div>

              {/* Desktop Badge (md+) */}
              <div className="hidden md:flex items-center gap-2.5">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold leading-normal bg-brand-100 dark:bg-brand-400/15 text-brand-800 dark:text-brand-300">
                  ตารางวันลารายเดือน 2027
                </span>
              </div>

              <span className="hidden md:inline-flex items-center gap-1.5 text-xs leading-normal text-slate-500 dark:text-slate-400">
                <span
                  className={`w-2 h-2 rounded-full ${
                    realtimeStatus === 'live'
                      ? 'bg-emerald-500'
                      : realtimeStatus === 'connecting'
                        ? 'bg-amber-400 animate-pulse'
                        : realtimeStatus === 'offline'
                          ? 'bg-rose-400'
                          : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                />
                {realtimeStatus === 'live'
                  ? 'อัปเดตข้อมูลทีมแบบเรียลไทม์'
                  : realtimeStatus === 'connecting'
                    ? 'กำลังเชื่อมต่อข้อมูลทีม...'
                    : realtimeStatus === 'offline'
                      ? 'การเชื่อมต่อขาดช่วง'
                      : 'รอตั้งค่าการเชื่อมต่อฐานข้อมูล'}
              </span>
            </div>

            {/* MOBILE PERSONAL CALENDAR VIEW (< md when grid mode active) */}
            {mobileCalendarMode === 'grid' && (
              <MobilePersonalCalendar
                allEmployees={EMPLOYEES}
                filteredEmployees={filteredEmployees}
                currentMonth={currentMonth}
                currentUserId={currentUserId}
                teamFilter={teamFilter}
                leaveData={leaveData}
                holidays={BOT_HOLIDAYS_2027}
                onCellClick={handleCellClick}
              />
            )}

            {/* TEAM MATRIX TABLE (Always visible on md+, toggleable on mobile) */}
            <div
              id="matrixTableWrapper"
              className={`${
                mobileCalendarMode === 'grid' ? 'hidden md:block' : 'block'
              } table-scroll overflow-auto max-h-[calc(100vh-240px)] min-h-[380px] relative`}
            >
              <TeamMatrixTable
                employees={filteredEmployees}
                currentMonth={currentMonth}
                currentUserId={currentUserId}
                leaveData={leaveData}
                holidays={BOT_HOLIDAYS_2027}
                onCellClick={handleCellClick}
              />
            </div>
          </section>
        )}

        {/* ANNUAL SUMMARY TAB */}
        {currentTab === 'summary' && (
          <AnnualSummaryView
            employees={filteredEmployees}
            currentUserId={currentUserId}
            leaveData={leaveData}
            holidays={BOT_HOLIDAYS_2027}
          />
        )}
      </main>

      <footer className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 pb-3 pt-0.5 flex justify-end">
        <button
          id="appVersionLabel"
          type="button"
          onClick={() => setChangelogOpen(true)}
          title="ดูประวัติการอัปเดต (Changelog)"
          className="text-[11px] font-mono tabular-nums text-slate-400/80 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors px-1.5 py-0.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/50 leading-normal"
        >
          v{APP_VERSION}
        </button>
      </footer>

      <LeavePopover
        target={popoverTarget}
        onClose={() => setPopoverTarget(null)}
        onSave={handleSaveEntry}
        onDelete={handleDeleteEntry}
      />

      <QuickRangeModal
        isOpen={rangeModalOpen}
        currentMonth={currentMonth}
        currentUser={currentUser}
        leaveData={leaveData}
        holidays={BOT_HOLIDAYS_2027}
        onClose={() => setRangeModalOpen(false)}
        onSubmit={handleSubmitRange}
      />

      <CalendarSyncModal
        isOpen={syncModalOpen}
        currentUser={currentUser}
        leaveRecords={currentUserId ? leaveData[currentUserId] : undefined}
        onClose={() => setSyncModalOpen(false)}
        onNotify={showToast}
      />

      <ChangelogModal
        isOpen={changelogOpen}
        onClose={() => setChangelogOpen(false)}
      />

      <ToastContainer toasts={toasts} />
    </>
  );
}
