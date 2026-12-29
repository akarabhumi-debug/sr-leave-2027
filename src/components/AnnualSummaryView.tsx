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
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
    >
      <div className="px-4 py-3.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900 leading-snug">
            สรุปวันลาทั้งปี 2027 (Annual Summary &amp; 50% Rule Tracker)
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
            คำนวณเฉพาะสิทธิ์ประจำปี 2027 (Quota 2027) และสัดส่วนการลาพักร้อนครึ่งปีแรก
            (ม.ค.–มิ.ย.)
          </p>
        </div>
      </div>

      {/* Mobile Summary Cards (< md) */}
      <div
        id="annualMobileCards"
        className="md:hidden p-3 space-y-2.5 bg-slate-50/50"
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
                  ? 'bg-brand-50 border-2 border-brand-400 ring-2 ring-brand-400/25 shadow-md'
                  : 'bg-white border border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`font-bold font-mono text-sm ${
                        isMe ? 'text-brand-950' : 'text-slate-900'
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
                      isMe ? 'text-brand-800 font-semibold' : 'text-slate-600 font-medium'
                    }`}
                  >
                    {emp.name}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`text-[10px] ${
                      s.restV < 0
                        ? 'text-red-600 font-bold'
                        : 'text-slate-500'
                    }`}
                  >
                    คงเหลือ
                  </span>
                  <span
                    className={`ml-1 text-base tabular-nums ${
                      s.restV < 0
                        ? 'font-extrabold text-red-600'
                        : 'font-bold text-emerald-700'
                    }`}
                  >
                    {formatDayCount(s.restV)}
                  </span>
                  <span
                    className={`text-xs tabular-nums ${
                      s.restV < 0
                        ? 'font-bold text-red-500'
                        : 'text-slate-400'
                    }`}
                  >
                    /{s.eligible}
                  </span>
                </div>
              </div>

              {/* Leave Type Counts */}
              <div className="grid grid-cols-4 gap-1.5 text-center mb-3">
                <div className="rounded-lg bg-emerald-50 border border-emerald-100 py-1">
                  <div className="text-[9px] font-semibold text-emerald-600">
                    V
                  </div>
                  <div className="text-xs font-bold text-emerald-800">
                    {formatDayCount(s.vTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-sky-50 border border-sky-100 py-1">
                  <div className="text-[9px] font-semibold text-sky-600">S</div>
                  <div className="text-xs font-bold text-sky-800">
                    {formatDayCount(s.sTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-orange-50 border border-orange-100 py-1">
                  <div className="text-[9px] font-semibold text-orange-600">
                    G
                  </div>
                  <div className="text-xs font-bold text-orange-800">
                    {formatDayCount(s.gTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-purple-50 border border-purple-100 py-1">
                  <div className="text-[9px] font-semibold text-purple-600">
                    T
                  </div>
                  <div className="text-xs font-bold text-purple-800">
                    {formatDayCount(s.tTotal)}
                  </div>
                </div>
              </div>

              {/* 50% H1 Rule Bar */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-500">
                    ครึ่งปีแรก (Jan–Jun):{' '}
                    <strong className="text-slate-700">
                      {formatDayCount(s.vH1)} วัน
                    </strong>
                  </span>
                  <span
                    className={
                      s.pctH1 >= 50
                        ? 'text-emerald-700 font-bold'
                        : 'text-amber-600 font-semibold'
                    }
                  >
                    {s.pctH1}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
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
            <tr className="text-slate-600">
              <th className="sticky top-0 z-20 bg-slate-50 text-left px-3 py-2.5 font-semibold border-r border-b border-slate-200">
                พนักงาน
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 text-center px-2.5 py-2.5 font-semibold border-b border-slate-200">
                สิทธิ์ 2027
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 text-center px-2.5 py-2.5 font-semibold text-emerald-700 border-b border-slate-200">
                V (พักร้อน)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 text-center px-2.5 py-2.5 font-semibold text-sky-700 border-b border-slate-200">
                S (ป่วย)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 text-center px-2.5 py-2.5 font-semibold text-orange-700 border-b border-slate-200">
                G (ลากิจ)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 text-center px-2.5 py-2.5 font-semibold text-purple-700 border-b border-slate-200">
                T (อบรม)
              </th>
              <th className="sticky top-0 z-20 text-center px-2.5 py-2.5 font-semibold border-x border-b border-slate-200 bg-slate-100">
                คงเหลือ (Rest)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 text-left px-3 py-2.5 font-semibold min-w-[170px] border-b border-slate-200">
                ครึ่งปีแรก Jan–Jun (เป้า 50%)
              </th>
              <th className="sticky top-0 z-20 bg-slate-50 text-center px-2.5 py-2.5 font-semibold border-b border-slate-200">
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
                    className={`px-3 py-1.5 border-y border-slate-200 ${group.meta.rowBg}`}
                  >
                    <div className="inline-flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${group.meta.badge}`}
                      >
                        {group.meta.label}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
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
                    ? 'border-y-2 border-y-brand-400'
                    : 'border-b border-slate-100';
                  const idBorderY = isMe
                    ? 'border-y-2 border-y-brand-400'
                    : 'border-b border-slate-200';

                  return (
                    <tr
                      key={emp.id}
                      className={`${
                        isMe
                          ? 'bg-brand-100/80'
                          : 'bg-white hover:bg-slate-50/60'
                      } transition-colors`}
                    >
                      <td
                        className={`px-3 py-1.5 border-r border-slate-200 ${idBorderY} ${
                          isMe ? 'border-l-4 border-l-brand-500 bg-brand-100' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 leading-tight">
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              isMe ? 'text-brand-950' : 'text-slate-800'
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
                            isMe ? 'text-brand-800 font-semibold' : 'text-slate-500 font-medium'
                          }`}
                        >
                          {emp.name}
                        </div>
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} font-semibold text-slate-700`}>
                        {s.eligible}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} font-bold text-emerald-700`}>
                        {formatDayCount(s.vTotal)}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-sky-700`}>
                        {s.sTotal > 0 ? formatDayCount(s.sTotal) : '-'}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-orange-700`}>
                        {s.gTotal > 0 ? formatDayCount(s.gTotal) : '-'}
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-purple-700`}>
                        {s.tTotal > 0 ? formatDayCount(s.tTotal) : '-'}
                      </td>
                      <td
                        title={
                          s.restV < 0
                            ? 'ใช้สิทธิ์พักร้อนเกินโควต้าประจำปี 2027'
                            : undefined
                        }
                        className={`text-center px-2.5 py-2.5 tabular-nums ${rowBorderY} border-x border-slate-200 ${
                          s.restV < 0
                            ? 'bg-rose-50/90 font-extrabold text-red-600'
                            : isMe
                              ? 'bg-brand-100 font-bold text-emerald-700'
                              : 'bg-slate-50/60 font-bold text-emerald-700'
                        }`}
                      >
                        {formatDayCount(s.restV)}
                      </td>
                      <td className={`px-3 py-2.5 ${rowBorderY}`}>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-medium text-slate-700">
                            {formatDayCount(s.vH1)} วัน
                          </span>
                          <span
                            className={
                              s.pctH1 >= 50
                                ? 'text-emerald-700 font-bold'
                                : 'text-amber-600 font-semibold'
                            }
                          >
                            {s.pctH1}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${barColor} rounded-full transition-all`}
                            style={{ width: `${Math.min(100, s.pctH1)}%` }}
                          />
                        </div>
                      </td>
                      <td className={`text-center px-2.5 py-2.5 ${rowBorderY} text-slate-600`}>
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
