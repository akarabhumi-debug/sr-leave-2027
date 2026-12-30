'use client';

import React from 'react';
import type { BotHolidayMap, Employee, LeaveDataMap } from '@/types/leave';
import { TEAM_META } from '@/constants/leaveConfig';
import {
  formatDayCount,
  getEmpStats,
  getGroupedEmployees,
} from '@/lib/leave-utils';

interface AnnualSummaryViewProps {
  employees: Employee[];
  currentUserId: string | null;
  leaveData: LeaveDataMap;
  holidays: BotHolidayMap;
}

export function AnnualSummaryView({
  employees,
  currentUserId,
  leaveData,
  holidays,
}: AnnualSummaryViewProps) {
  const groups = getGroupedEmployees(employees);

  // Pin logged-in user at the top for mobile stacked cards
  const mobileSorted = [...employees].sort((a, b) => {
    if (a.id === currentUserId) return -1;
    if (b.id === currentUserId) return 1;
    return 0;
  });

  return (
    <section
      id="summaryView"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
    >
      <div className="px-4 py-3.5 bg-slate-50/80 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
            สรุปวันลาทั้งปี 2027 (Annual Summary &amp; 50% Rule Tracker)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
            คำนวณเฉพาะสิทธิ์ประจำปี 2027 (Quota 2027) และสัดส่วนการลาพักร้อนครึ่งปีแรก
            (ม.ค.–มิ.ย.)
          </p>
        </div>
      </div>

      {/* Mobile Summary Cards (< md) */}
      <div
        id="annualMobileCards"
        className="md:hidden p-3 space-y-2.5 bg-slate-50/50 dark:bg-slate-950/40"
      >
        {mobileSorted.map((emp) => {
          const s = getEmpStats(emp, leaveData, holidays);
          const tMeta = TEAM_META[emp.team];
          const isMe = emp.id === currentUserId;
          const barColor = s.pctH1 >= 50 ? 'bg-emerald-500' : 'bg-amber-400';

          return (
            <div
              key={emp.id}
              className={`rounded-2xl p-3.5 ${
                isMe
                  ? 'bg-brand-50 dark:bg-brand-400/10 border-2 border-brand-400 ring-2 ring-brand-400/25 shadow-md'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`font-bold font-mono text-sm ${
                        isMe ? 'text-brand-950 dark:text-brand-100' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {emp.id}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${tMeta.badge}`}
                    >
                      {tMeta.label}
                    </span>
                    {isMe && (
                      <span className="px-1.5 py-0.5 rounded-md bg-brand-400 text-brand-950 text-[9px] font-bold">
                        คุณ
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-xs truncate mt-0.5 ${
                      isMe ? 'text-brand-800 dark:text-brand-300 font-semibold' : 'text-slate-600 dark:text-slate-400 font-medium'
                    }`}
                  >
                    {emp.name}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`text-[10px] ${
                      s.restV < 0
                        ? 'text-red-600 dark:text-rose-400 font-bold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    คงเหลือ
                  </span>
                  <span
                    className={`ml-1 text-base tabular-nums ${
                      s.restV < 0
                        ? 'font-extrabold text-red-600 dark:text-rose-400'
                        : 'font-bold text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {formatDayCount(s.restV)}
                  </span>
                  <span
                    className={`text-xs tabular-nums ${
                      s.restV < 0
                        ? 'font-bold text-red-500 dark:text-rose-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    /{s.eligible}
                  </span>
                </div>
              </div>

              {/* Leave Type Counts */}
              <div className="grid grid-cols-4 gap-1.5 text-center mb-3">
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/80 py-1">
                  <div className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                    V
                  </div>
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                    {formatDayCount(s.vTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-100 dark:border-sky-900/80 py-1">
                  <div className="text-[9px] font-semibold text-sky-600 dark:text-sky-400">S</div>
                  <div className="text-xs font-bold text-sky-800 dark:text-sky-200">
                    {formatDayCount(s.sTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-orange-50 dark:bg-orange-950/60 border border-orange-100 dark:border-orange-900/80 py-1">
                  <div className="text-[9px] font-semibold text-orange-600 dark:text-orange-400">
                    G
                  </div>
                  <div className="text-xs font-bold text-orange-800 dark:text-orange-200">
                    {formatDayCount(s.gTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-100 dark:border-purple-900/80 py-1">
                  <div className="text-[9px] font-semibold text-purple-600 dark:text-purple-400">
                    T
                  </div>
                  <div className="text-xs font-bold text-purple-800 dark:text-purple-200">
                    {formatDayCount(s.tTotal)}
                  </div>
                </div>
              </div>

              {/* 50% H1 Rule Bar */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-500 dark:text-slate-400">
                    ครึ่งปีแรก (Jan–Jun):{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {formatDayCount(s.vH1)} วัน
                    </strong>
                  </span>
                  <span
                    className={
                      s.pctH1 >= 50
                        ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                        : 'text-amber-600 dark:text-amber-400 font-semibold'
                    }
                  >
                    {s.pctH1}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${barColor} rounded-full transition-all`}
                    style={{ width: `${Math.min(100, s.pctH1)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Summary Table (md+) */}
      <div className="hidden md:block table-scroll overflow-auto max-h-[calc(100vh-240px)] min-h-[380px]">
        <table
          id="annualTable"
          className="w-full border-separate border-spacing-0 text-xs"
        >
          <thead>
            <tr className="text-slate-600 dark:text-slate-300">
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-left px-3 py-2.5 font-semibold border-r border-b border-slate-200 dark:border-slate-700">
                พนักงาน
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">
                สิทธิ์ 2027
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-2.5 py-2.5 font-semibold text-emerald-700 dark:text-emerald-400 border-b border-slate-200 dark:border-slate-700">
                V (พักร้อน)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-2.5 py-2.5 font-semibold text-sky-700 dark:text-sky-400 border-b border-slate-200 dark:border-slate-700">
                S (ป่วย)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-2.5 py-2.5 font-semibold text-orange-700 dark:text-orange-400 border-b border-slate-200 dark:border-slate-700">
                G (ลากิจ)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-2.5 py-2.5 font-semibold text-purple-700 dark:text-purple-400 border-b border-slate-200 dark:border-slate-700">
                T (อบรม)
              </th>
              <th className="sticky top-0 z-20 text-center px-2.5 py-2.5 font-semibold border-x border-b border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90">
                คงเหลือ (Rest)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-left px-3 py-2.5 font-semibold min-w-[170px] border-b border-slate-200 dark:border-slate-700">
                ครึ่งปีแรก Jan–Jun (เป้า 50%)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-center px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">
                Jul–Dec
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <React.Fragment key={group.team}>
                <tr className={group.meta.rowBg}>
                  <td
                    colSpan={9}
                    className={`px-3 py-1.5 border-y border-slate-200 dark:border-slate-800 ${group.meta.rowBg}`}
                  >
                    <div className="inline-flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${group.meta.badge}`}
                      >
                        {group.meta.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        {group.members.length} คน
                      </span>
                    </div>
                  </td>
                </tr>

                {group.members.map((emp) => {
                  const s = getEmpStats(emp, leaveData, holidays);
                  const isMe = emp.id === currentUserId;
                  const barColor =
                    s.pctH1 >= 50 ? 'bg-emerald-500' : 'bg-amber-400';

                  const rowBorderY = isMe
                    ? 'border-y-2 border-y-brand-400 dark:border-y-brand-400/75'
                    : 'border-b border-slate-100 dark:border-slate-800/80';
                  const idBorderY = isMe
                    ? 'border-y-2 border-y-brand-400 dark:border-y-brand-400/75'
                    : 'border-b border-slate-200 dark:border-slate-800';

                  return (
                    <tr
                      key={emp.id}
                      className={`${
                        isMe
                          ? 'bg-brand-100/80 dark:bg-brand-400/15'
                          : 'bg-white dark:bg-slate-900 hover:bg-slate-50/60 dark:hover:bg-slate-800/60'
                      } transition-colors`}
                    >
                      <td
                        className={`px-3 py-1.5 border-r border-slate-200 dark:border-slate-800 ${idBorderY} ${
                          isMe ? 'border-l-4 border-l-brand-500 dark:border-l-brand-400 bg-brand-100 dark:bg-[#2a2414]' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 leading-tight">
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              isMe ? 'text-brand-950 dark:text-brand-200' : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {emp.id}
                          </span>
                          {isMe && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-brand-400 text-brand-950 text-[10px] font-bold shadow-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-950" />
                              คุณ
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-[11px] leading-tight truncate mt-0.5 ${
                            isMe ? 'text-brand-800 dark:text-brand-300 font-semibold' : 'text-slate-500 dark:text-slate-400 font-medium'
                          }`}
                        >
                          {emp.name}
                        </div>
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} font-semibold text-slate-700 dark:text-slate-200`}>
                        {s.eligible}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} font-bold text-emerald-700 dark:text-emerald-400`}>
                        {formatDayCount(s.vTotal)}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-sky-700 dark:text-sky-400`}>
                        {s.sTotal > 0 ? formatDayCount(s.sTotal) : '-'}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-orange-700 dark:text-orange-400`}>
                        {s.gTotal > 0 ? formatDayCount(s.gTotal) : '-'}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-purple-700 dark:text-purple-400`}>
                        {s.tTotal > 0 ? formatDayCount(s.tTotal) : '-'}
                      </td>
                      <td
                        title={
                          s.restV < 0
                            ? 'ใช้สิทธิ์พักร้อนเกินโควต้าประจำปี 2027'
                            : undefined
                        }
                        className={`text-center px-2.5 py-2.5 tabular-nums ${rowBorderY} border-x border-slate-200 dark:border-slate-800 ${
                          s.restV < 0
                            ? 'bg-rose-50/90 dark:bg-rose-950/60 font-extrabold text-red-600 dark:text-rose-400'
                            : isMe
                              ? 'bg-brand-100 dark:bg-brand-400/15 font-bold text-emerald-700 dark:text-emerald-400'
                              : 'bg-slate-50/60 dark:bg-slate-800/40 font-bold text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatDayCount(s.restV)}
                      </td>
                      <td className={`px-3 py-2.5 ${rowBorderY}`}>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            {formatDayCount(s.vH1)} วัน
                          </span>
                          <span
                            className={
                              s.pctH1 >= 50
                                ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                                : 'text-amber-600 dark:text-amber-400 font-semibold'
                            }
                          >
                            {s.pctH1}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${barColor} rounded-full transition-all`}
                            style={{ width: `${Math.min(100, s.pctH1)}%` }}
                          />
                        </div>
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-slate-600 dark:text-slate-300`}>
                        {s.vH2 > 0 ? formatDayCount(s.vH2) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
