'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import type {
  BotHolidayMap,
  Employee,
  LeaveDataMap,
  LeaveDuration,
  LeaveEntryRow,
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
  DEFAULT_BOT_HOLIDAYS,
  DEFAULT_EMPLOYEES,
  LOCAL_FALLBACK_STORAGE_KEY,
  YEAR,
  getLocalDemoSeedData,
} from '@/lib/constants';
import {
  computeMonthKpi,
  getFilteredEmployees,
  getHolidayName,
  isWeekend,
} from '@/lib/leave-utils';
import {
  deleteLeaveEntryInSupabase,
  fetchInitialSupabaseData,
  getSupabaseClient,
  isSupabaseConfigured,
  upsertLeaveEntriesInSupabase,
  verifyEmployeeInSupabase,
} from '@/lib/supabase';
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
  const [employees, setEmployees] = useState<Employee[]>(DEFAULT_EMPLOYEES);
  const [holidays, setHolidays] = useState<BotHolidayMap>(DEFAULT_BOT_HOLIDAYS);
  const [leaveData, setLeaveData] = useState<LeaveDataMap>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>(
    isSupabaseConfigured ? 'connecting' : 'local'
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
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(0);

  const showToast = useCallback(
    (message: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `toast-${++toastSeq.current}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    },
    []
  );

  const saveLocalFallback = useCallback((nextData: LeaveDataMap) => {
    try {
      window.localStorage.setItem(
        LOCAL_FALLBACK_STORAGE_KEY,
        JSON.stringify(nextData)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Load initial data (Supabase or Local fallback) + restore auth session
  useEffect(() => {
    let cancelled = false;

    async function init() {
      let resolvedEmployees = DEFAULT_EMPLOYEES;

      const client = getSupabaseClient();
      if (client) {
        try {
          const payload = await fetchInitialSupabaseData(client);
          if (cancelled) return;

          if (payload.employees.length > 0) {
            resolvedEmployees = payload.employees;
            setEmployees(payload.employees);
          }
          if (Object.keys(payload.holidays).length > 0) {
            setHolidays(payload.holidays);
          }
          setLeaveData(payload.leaveData);
        } catch (err) {
          if (!cancelled) {
            const msg =
              err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้';
            showToast(msg, 'error');
            setRealtimeStatus('disconnected');
          }
        }
      } else {
        // Local preview mode (before Supabase .env.local is configured)
        try {
          const raw = window.localStorage.getItem(LOCAL_FALLBACK_STORAGE_KEY);
          if (raw) {
            setLeaveData(JSON.parse(raw) as LeaveDataMap);
          } else {
            const seed = getLocalDemoSeedData();
            setLeaveData(seed);
            saveLocalFallback(seed);
          }
        } catch {
          setLeaveData(getLocalDemoSeedData());
        }
      }

      if (cancelled) return;

      // Restore logged-in employee session from localStorage
      try {
        const savedId = window.localStorage.getItem(AUTH_STORAGE_KEY);
        if (savedId && resolvedEmployees.some((e) => e.id === savedId)) {
          setCurrentUserId(savedId);
        }
      } catch {
        // Ignore storage read errors
      }

      setAuthReady(true);
      setLoadingData(false);
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [saveLocalFallback, showToast]);

  // Subscribe to Supabase Realtime for live team updates on leave_entries
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    setRealtimeStatus('connecting');

    const channel = client
      .channel('leave-entries-realtime-2027')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leave_entries',
        },
        (payload: RealtimePostgresChangesPayload<LeaveEntryRow>) => {
          if (
            payload.eventType === 'INSERT' ||
            payload.eventType === 'UPDATE'
          ) {
            const row = payload.new;
            if (!row || !row.emp_id || !row.leave_date) return;
            const dateKey = String(row.leave_date).slice(0, 10);
            if (!dateKey.startsWith(`${YEAR}-`)) return;

            setLeaveData((prev) => ({
              ...prev,
              [row.emp_id]: {
                ...(prev[row.emp_id] ?? {}),
                [dateKey]: {
                  id: row.id,
                  type: row.leave_type,
                  duration: row.duration,
                  remark: row.remark ?? '',
                },
              },
            }));
          } else if (payload.eventType === 'DELETE') {
            const oldRow = payload.old;
            if (!oldRow) return;

            setLeaveData((prev) => {
              // Fast path when REPLICA IDENTITY FULL sends emp_id + leave_date
              if (oldRow.emp_id && oldRow.leave_date) {
                const dateKey = String(oldRow.leave_date).slice(0, 10);
                const empRecs = prev[oldRow.emp_id];
                if (!empRecs || !(dateKey in empRecs)) return prev;
                const nextEmpRecs = { ...empRecs };
                delete nextEmpRecs[dateKey];
                return {
                  ...prev,
                  [oldRow.emp_id]: nextEmpRecs,
                };
              }

              // Fallback path when only primary key `id` is sent in payload.old
              if (oldRow.id) {
                let changed = false;
                const next: LeaveDataMap = { ...prev };
                for (const [empId, empRecs] of Object.entries(prev)) {
                  for (const [dt, rec] of Object.entries(empRecs)) {
                    if (rec.id === oldRow.id) {
                      const updatedEmp = { ...empRecs };
                      delete updatedEmp[dt];
                      next[empId] = updatedEmp;
                      changed = true;
                      break;
                    }
                  }
                  if (changed) break;
                }
                return changed ? next : prev;
              }

              return prev;
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          setRealtimeStatus('disconnected');
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  }, []);

  const currentUser = useMemo(
    () => employees.find((e) => e.id === currentUserId) ?? null,
    [employees, currentUserId]
  );

  const filteredEmployees = useMemo(
    () => getFilteredEmployees(employees, teamFilter),
    [employees, teamFilter]
  );

  const kpiStats = useMemo(
    () => computeMonthKpi(filteredEmployees, currentMonth, leaveData, holidays),
    [filteredEmployees, currentMonth, leaveData, holidays]
  );

  // ---------- AUTH HANDLERS ----------
  const handleLogin = useCallback(
    async (empId: string): Promise<{ ok: boolean; error?: string }> => {
      const client = getSupabaseClient();
      if (client) {
        try {
          const verified = await verifyEmployeeInSupabase(client, empId);
          if (!verified) {
            return {
              ok: false,
              error: 'ไม่พบรหัสพนักงานนี้ในระบบ กรุณาตรวจสอบอีกครั้ง',
            };
          }
          setCurrentUserId(verified.id);
          try {
            window.localStorage.setItem(AUTH_STORAGE_KEY, verified.id);
          } catch {
            // Ignore storage write errors
          }
          showToast(
            `เข้าสู่ระบบด้วยรหัส ${verified.id} (${verified.team})`,
            'success'
          );
          return { ok: true };
        } catch {
          // Fallback check against already-loaded employees if transient network error
          const fallbackEmp = employees.find((e) => e.id === empId);
          if (!fallbackEmp) {
            return {
              ok: false,
              error: 'ไม่สามารถตรวจสอบรหัสพนักงานได้ กรุณาลองใหม่อีกครั้ง',
            };
          }
          setCurrentUserId(fallbackEmp.id);
          try {
            window.localStorage.setItem(AUTH_STORAGE_KEY, fallbackEmp.id);
          } catch {
            // Ignore
          }
          showToast(
            `เข้าสู่ระบบด้วยรหัส ${fallbackEmp.id} (${fallbackEmp.team})`,
            'success'
          );
          return { ok: true };
        }
      }

      const found = employees.find((e) => e.id === empId);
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
        // Ignore
      }
      showToast(`เข้าสู่ระบบด้วยรหัส ${found.id} (${found.team})`, 'success');
      return { ok: true };
    },
    [employees, showToast]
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
        getHolidayName(holidays, dateStr)
      ) {
        return;
      }

      const existing = leaveData[empId]?.[dateStr] ?? null;
      setPopoverTarget({ empId, dateStr, anchorRect, existing });
    },
    [currentUserId, holidays, leaveData, showToast]
  );

  const handleSaveEntry = useCallback(
    async (
      empId: string,
      dateStr: string,
      type: LeaveType,
      duration: LeaveDuration,
      remark: string
    ) => {
      if (!currentUserId || empId !== currentUserId) {
        showToast(
          'คุณสามารถแก้ไขวันลาได้เฉพาะบรรทัดรหัสพนักงานของตนเองเท่านั้น',
          'error'
        );
        return;
      }

      const previousEntry: LeaveRecord | undefined = leaveData[empId]?.[dateStr];
      const optimisticRecord: LeaveRecord = {
        id: previousEntry?.id,
        type,
        duration,
        remark,
      };

      // Optimistic UI update
      setLeaveData((prev) => {
        const next: LeaveDataMap = {
          ...prev,
          [empId]: {
            ...(prev[empId] ?? {}),
            [dateStr]: optimisticRecord,
          },
        };
        if (!isSupabaseConfigured) {
          saveLocalFallback(next);
        }
        return next;
      });

      setPopoverTarget(null);
      showToast(
        `บันทึกวันลา ${type}${duration !== 'FULL' ? ' (0.5)' : ''} เรียบร้อยแล้ว`,
        'success'
      );

      const client = getSupabaseClient();
      if (client) {
        try {
          const savedRows = await upsertLeaveEntriesInSupabase(client, [
            {
              emp_id: empId,
              leave_date: dateStr,
              leave_type: type,
              duration,
              remark,
            },
          ]);
          const saved = savedRows[0];
          if (saved?.id) {
            setLeaveData((prev) => ({
              ...prev,
              [empId]: {
                ...(prev[empId] ?? {}),
                [dateStr]: {
                  id: saved.id,
                  type: saved.leave_type,
                  duration: saved.duration,
                  remark: saved.remark ?? '',
                },
              },
            }));
          }
        } catch (err) {
          // Roll back optimistic state on failure
          setLeaveData((prev) => {
            const empMap = { ...(prev[empId] ?? {}) };
            if (previousEntry) {
              empMap[dateStr] = previousEntry;
            } else {
              delete empMap[dateStr];
            }
            return { ...prev, [empId]: empMap };
          });
          const msg =
            err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ';
          showToast(`ไม่สามารถบันทึกวันลาได้: ${msg}`, 'error');
        }
      }
    },
    [currentUserId, leaveData, saveLocalFallback, showToast]
  );

  const handleDeleteEntry = useCallback(
    async (empId: string, dateStr: string) => {
      if (!currentUserId || empId !== currentUserId) {
        showToast(
          'คุณสามารถแก้ไขวันลาได้เฉพาะบรรทัดรหัสพนักงานของตนเองเท่านั้น',
          'error'
        );
        return;
      }

      const previousEntry: LeaveRecord | undefined = leaveData[empId]?.[dateStr];
      if (!previousEntry) {
        setPopoverTarget(null);
        return;
      }

      // Optimistic delete
      setLeaveData((prev) => {
        const empMap = { ...(prev[empId] ?? {}) };
        delete empMap[dateStr];
        const next: LeaveDataMap = { ...prev, [empId]: empMap };
        if (!isSupabaseConfigured) {
          saveLocalFallback(next);
        }
        return next;
      });

      setPopoverTarget(null);
      showToast('ลบรายการวันลาเรียบร้อยแล้ว', 'info');

      const client = getSupabaseClient();
      if (client) {
        try {
          await deleteLeaveEntryInSupabase(client, empId, dateStr);
        } catch (err) {
          // Roll back optimistic delete
          setLeaveData((prev) => ({
            ...prev,
            [empId]: {
              ...(prev[empId] ?? {}),
              [dateStr]: previousEntry,
            },
          }));
          const msg =
            err instanceof Error ? err.message : 'ลบข้อมูลไม่สำเร็จ';
          showToast(`ไม่สามารถลบวันลาได้: ${msg}`, 'error');
        }
      }
    },
    [currentUserId, leaveData, saveLocalFallback, showToast]
  );

  // ---------- QUICK RANGE HANDLER ----------
  const handleSubmitRange = useCallback(
    async (
      dates: string[],
      type: LeaveType,
      duration: LeaveDuration,
      remark: string
    ) => {
      if (!currentUserId || dates.length === 0) return;

      const empId = currentUserId;
      const previousSnapshot: Record<string, LeaveRecord | undefined> = {};
      for (const dStr of dates) {
        previousSnapshot[dStr] = leaveData[empId]?.[dStr];
      }

      // Optimistic batch update
      setLeaveData((prev) => {
        const empMap = { ...(prev[empId] ?? {}) };
        for (const dStr of dates) {
          empMap[dStr] = {
            id: empMap[dStr]?.id,
            type,
            duration,
            remark,
          };
        }
        const next: LeaveDataMap = { ...prev, [empId]: empMap };
        if (!isSupabaseConfigured) {
          saveLocalFallback(next);
        }
        return next;
      });

      setRangeModalOpen(false);
      showToast(`ลงวันหยุด ${dates.length} วันทำงาน เรียบร้อยแล้ว`, 'success');

      const client = getSupabaseClient();
      if (client) {
        try {
          const savedRows = await upsertLeaveEntriesInSupabase(
            client,
            dates.map((dStr) => ({
              emp_id: empId,
              leave_date: dStr,
              leave_type: type,
              duration,
              remark,
            }))
          );
          if (savedRows.length > 0) {
            setLeaveData((prev) => {
              const empMap = { ...(prev[empId] ?? {}) };
              for (const row of savedRows) {
                const dt = String(row.leave_date).slice(0, 10);
                empMap[dt] = {
                  id: row.id,
                  type: row.leave_type,
                  duration: row.duration,
                  remark: row.remark ?? '',
                };
              }
              return { ...prev, [empId]: empMap };
            });
          }
        } catch (err) {
          // Roll back all dates in this batch
          setLeaveData((prev) => {
            const empMap = { ...(prev[empId] ?? {}) };
            for (const dStr of dates) {
              const oldVal = previousSnapshot[dStr];
              if (oldVal) {
                empMap[dStr] = oldVal;
              } else {
                delete empMap[dStr];
              }
            }
            return { ...prev, [empId]: empMap };
          });
          const msg =
            err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ';
          showToast(`ไม่สามารถลงวันหยุดต่อเนื่องได้: ${msg}`, 'error');
        }
      }
    },
    [currentUserId, leaveData, saveLocalFallback, showToast]
  );

  // ---------- EXCEL EXPORT ----------
  const handleExportExcel = useCallback(() => {
    try {
      exportLeaveRecordToExcel(employees, leaveData, holidays);
      showToast('ส่งออกไฟล์ Excel เรียบร้อยแล้ว', 'success');
    } catch {
      showToast('ไม่สามารถส่งออกไฟล์ Excel ได้ กรุณาลองอีกครั้ง', 'error');
    }
  }, [employees, leaveData, holidays, showToast]);

  // ---------- LOCAL DEMO RESET (Only visible when Supabase is not configured) ----------
  const handleResetDemoData = useCallback(() => {
    if (isSupabaseConfigured) return;
    const seed = getLocalDemoSeedData();
    setLeaveData(seed);
    saveLocalFallback(seed);
    showToast('รีเซ็ตข้อมูลตัวอย่างเรียบร้อยแล้ว', 'info');
  }, [saveLocalFallback, showToast]);

  return (
    <>
      <LoginOverlay
        isOpen={authReady && !currentUserId}
        onLogin={handleLogin}
      />

      <Header
        employees={employees}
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
            กำลังโหลดข้อมูลวันลาประจำปี 2027...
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

                {!isSupabaseConfigured && (
                  <button
                    type="button"
                    onClick={handleResetDemoData}
                    className="text-[11px] text-slate-400 hover:text-rose-600 transition-colors underline decoration-dotted"
                  >
                    รีเซ็ตข้อมูล
                  </button>
                )}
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

              {!isSupabaseConfigured ? (
                <button
                  type="button"
                  onClick={handleResetDemoData}
                  className="hidden md:inline-block text-slate-400 hover:text-rose-600 transition-colors underline decoration-dotted"
                >
                  รีเซ็ตข้อมูลตัวอย่าง
                </button>
              ) : (
                <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      realtimeStatus === 'connected'
                        ? 'bg-emerald-500'
                        : realtimeStatus === 'connecting'
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-rose-400'
                    }`}
                  />
                  {realtimeStatus === 'connected'
                    ? 'อัปเดตข้อมูลทีมแบบเรียลไทม์'
                    : realtimeStatus === 'connecting'
                      ? 'กำลังเชื่อมต่อข้อมูลทีม...'
                      : 'การเชื่อมต่อขาดช่วง'}
                </span>
              )}
            </div>

            {/* MOBILE PERSONAL CALENDAR VIEW (< md when grid mode active) */}
            {mobileCalendarMode === 'grid' && (
              <MobilePersonalCalendar
                allEmployees={employees}
                filteredEmployees={filteredEmployees}
                currentMonth={currentMonth}
                currentUserId={currentUserId}
                teamFilter={teamFilter}
                leaveData={leaveData}
                holidays={holidays}
                onCellClick={handleCellClick}
              />
            )}

            {/* TEAM MATRIX TABLE (Always visible on md+, toggleable on mobile) */}
            <div
              id="matrixTableWrapper"
              className={`${
                mobileCalendarMode === 'grid' ? 'hidden md:block' : 'block'
              } table-scroll overflow-x-auto relative`}
            >
              <TeamMatrixTable
                employees={filteredEmployees}
                currentMonth={currentMonth}
                currentUserId={currentUserId}
                leaveData={leaveData}
                holidays={holidays}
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
            holidays={holidays}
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
        holidays={holidays}
        onClose={() => setRangeModalOpen(false)}
        onSubmit={handleSubmitRange}
      />

      <ToastContainer toasts={toasts} />
    </>
  );
}
