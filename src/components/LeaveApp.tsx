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
  AUTH_STORAGE_KEY,
  BOT_HOLIDAYS_2027,
  EMPLOYEES,
  MAX_REMARK_LENGTH,
  YEAR,
} from '@/constants/leaveConfig';
import {
  computeMonthKpi,
  getFilteredEmployees,
  getHolidayName,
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
import { ToastContainer } from '@/components/ToastContainer';

export function LeaveApp() {
  const [leaveData, setLeaveData] = useState<LeaveDataMap>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>('connecting');

  // Navigation & Filters
  const [currentMonth, setCurrentMonth] = useState<number>(0); // 0 = Jan 2027
  const [currentTab, setCurrentTab] = useState<TabMode>('calendar');
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('ALL');
  const [mobileCalendarMode, setMobileCalendarMode] =
    useState<MobileCalendarMode>('grid');

  // Popover, Modal, Toasts
  const [popoverTarget, setPopoverTarget] = useState<PopoverTarget | null>(null);
  const [rangeModalOpen, setRangeModalOpen] = useState(false);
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

  // Restore logged-in 8-digit Employee ID session from localStorage
  useEffect(() => {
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

  // Real-time subscription gated on valid 8-digit Employee ID login:
  // 1) Client Firebase Firestore Web SDK when NEXT_PUBLIC_FIREBASE_* is configured (Vercel)
  // 2) Server-side Cloud Firestore SSE stream (/api/leaves/stream) on Cloud Run
  useEffect(() => {
    if (!currentUserId) {
      setLeaveData({});
      setLoadingData(false);
      setRealtimeStatus('unconfigured');
      return;
    }

    const db = getFirebaseDb();
    if (db) {
      setLoadingData(true);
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
    }

    // Cloud Run server-backed Firestore realtime stream (SSE)
    let closed = false;
    setLoadingData(true);
    setRealtimeStatus('connecting');

    const eventSource = new EventSource(
      `/api/leaves/stream?emp_id=${encodeURIComponent(currentUserId)}`
    );

    eventSource.addEventListener('sync', (evt: MessageEvent) => {
      if (closed) return;
      try {
        const parsed = JSON.parse(String(evt.data)) as {
          leaveData?: LeaveDataMap;
        };
        if (parsed.leaveData) {
          setLeaveData(parsed.leaveData);
        }
        setLoadingData(false);
        setRealtimeStatus('live');
      } catch {
        // Ignore malformed SSE payload
      }
    });

    eventSource.addEventListener('error', () => {
      if (closed) return;
      setLoadingData(false);
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setRealtimeStatus('offline');
      } else {
        setRealtimeStatus('connecting');
      }
    });

    // Fallback initial GET in case SSE takes a moment to flush
    fetch('/api/leaves', {
      cache: 'no-store',
      headers: {
        'x-employee-id': currentUserId,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { leaveData?: LeaveDataMap } | null) => {
        if (!closed && data?.leaveData) {
          setLeaveData(data.leaveData);
          setLoadingData(false);
        }
      })
      .catch(() => {
        if (!closed) setLoadingData(false);
      });

    return () => {
      closed = true;
      eventSource.close();
    };
  }, [currentUserId, showToast]);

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
      showToast(`เข้าสู่ระบบด้วยรหัส ${found.id} (${found.team})`, 'success');
      return { ok: true };
    },
    [showToast]
  );

  const handleLogout = useCallback(() => {
    setCurrentUserId(null);
    setPopoverTarget(null);
    setRangeModalOpen(false);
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
      // Strict permission guard before every write
      if (!currentUserId || targetEmpId !== currentUserId) {
        showToast(
          'คุณสามารถแก้ไขวันลาได้เฉพาะบรรทัดรหัสพนักงานของตนเองเท่านั้น',
          'error'
        );
        return;
      }

      const cleanRemark = remark.trim().slice(0, MAX_REMARK_LENGTH);
      const previousEntry: LeaveRecord | undefined =
        leaveData[targetEmpId]?.[dateStr];
      const optimisticRecord: LeaveRecord = {
        id: buildLeaveDocId(targetEmpId, dateStr),
        type,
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

      try {
        const db = isFirebaseConfigured ? getFirebaseDb() : null;
        if (db) {
          await saveSingleLeaveEntry(
            db,
            currentUserId,
            targetEmpId,
            dateStr,
            type,
            duration,
            cleanRemark
          );
        } else {
          const res = await fetch('/api/leaves', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'x-employee-id': currentUserId,
            },
            body: JSON.stringify({
              emp_id: targetEmpId,
              leave_date: dateStr,
              leave_type: type,
              duration,
              remark: cleanRemark,
            }),
          });
          if (!res.ok) {
            const errBody = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(errBody.error || `HTTP ${res.status}`);
          }
        }
        showToast(
          `บันทึกวันลา ${type}${duration !== 'FULL' ? ' (0.5)' : ''} เรียบร้อยแล้ว`,
          'success'
        );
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
      // Strict permission guard before every delete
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

      try {
        const db = isFirebaseConfigured ? getFirebaseDb() : null;
        if (db) {
          await deleteSingleLeaveEntry(db, currentUserId, targetEmpId, dateStr);
        } else {
          const res = await fetch('/api/leaves', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'x-employee-id': currentUserId,
            },
            body: JSON.stringify({
              emp_id: targetEmpId,
              leave_date: dateStr,
            }),
          });
          if (!res.ok) {
            const errBody = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(errBody.error || `HTTP ${res.status}`);
          }
        }
        showToast('ลบรายการวันลาเรียบร้อยแล้ว', 'info');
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

  // ---------- QUICK RANGE HANDLER (ATOMIC BATCH) ----------
  const handleSubmitRange = useCallback(
    async (
      dates: string[],
      type: LeaveType,
      duration: LeaveDuration,
      remark: string
    ) => {
      // Strict permission guard before batch write
      if (!currentUserId || dates.length === 0) return;

      const targetEmpId = currentUserId;
      const cleanRemark = remark.trim().slice(0, MAX_REMARK_LENGTH);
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
            type,
            duration,
            remark: cleanRemark,
          };
        }
        return { ...prev, [targetEmpId]: empMap };
      });
      setRangeModalOpen(false);

      try {
        const db = isFirebaseConfigured ? getFirebaseDb() : null;
        if (db) {
          await saveBatchLeaveEntries(
            db,
            currentUserId,
            targetEmpId,
            validDates,
            type,
            duration,
            cleanRemark
          );
        } else {
          const res = await fetch('/api/leaves/batch', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-employee-id': currentUserId,
            },
            body: JSON.stringify({
              emp_id: targetEmpId,
              leave_dates: validDates,
              leave_type: type,
              duration,
              remark: cleanRemark,
            }),
          });
          if (!res.ok) {
            const errBody = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(errBody.error || `HTTP ${res.status}`);
          }
        }
        showToast(
          `ลงวันหยุด ${validDates.length} วันทำงาน เรียบร้อยแล้ว`,
          'success'
        );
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
        onLogout={handleLogout}
        onOpenRangeModal={() => {
          if (!currentUserId) return;
          setPopoverTarget(null);
          setRangeModalOpen(true);
        }}
        onExportExcel={handleExportExcel}
        onSwitchTab={handleSwitchTab}
        onChangeMonth={handleChangeMonth}
        onSelectMonth={handleSelectMonth}
        onTeamFilterChange={handleTeamFilterChange}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4">
        {loadingData && (
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 text-xs text-slate-500 flex items-center gap-2 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
            กำลังซิงค์ข้อมูลวันลาประจำปี 2027...
          </div>
        )}

        {/* Quick KPI Summary Strip */}
        <KpiStrip
          kpi={kpiStats}
          currentMonth={currentMonth}
          teamFilter={teamFilter}
        />

        {/* CALENDAR VIEW */}
        {currentTab === 'calendar' && (
          <section
            id="calendarView"
            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
          >
            <div className="px-3 sm:px-4 py-2.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              {/* Mobile View Switcher (< md) */}
              <div className="flex md:hidden items-center justify-between w-full gap-2">
                <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80">
                  <button
                    id="mobModeGridBtn"
                    type="button"
                    onClick={() => {
                      setMobileCalendarMode('grid');
                      setPopoverTarget(null);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      mobileCalendarMode === 'grid'
                        ? 'bg-white text-indigo-700 shadow-sm'
                        : 'text-slate-600'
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
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      mobileCalendarMode === 'matrix'
                        ? 'bg-white text-indigo-700 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    ตารางทั้งทีม
                  </button>
                </div>
              </div>

              {/* Desktop Hint (md+) */}
              <div className="hidden md:flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-700">
                  ตารางวันลารายเดือน 2027
                </span>
                <span>
                  คลิกที่ช่องวันที่ในแถวของตนเอง (ไฮไลต์สีม่วง) เพื่อเพิ่ม/แก้ไขวันลา
                </span>
              </div>

              <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                <span
                  className={`w-2 h-2 rounded-full ${
                    realtimeStatus === 'live'
                      ? 'bg-emerald-500'
                      : realtimeStatus === 'connecting'
                        ? 'bg-amber-400 animate-pulse'
                        : realtimeStatus === 'offline'
                          ? 'bg-rose-400'
                          : 'bg-slate-300'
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

      <ToastContainer toasts={toasts} />
    </>
  );
}
