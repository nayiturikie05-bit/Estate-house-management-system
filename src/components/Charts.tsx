import { useState } from 'react';
import { formatRwf, OCCUPANCY_LABELS } from '../lib/format';
import type { Apartment } from '../types/estate';

interface MonthlySeriesItem {
  month: string;
  revenueRwf: number;
  expensesRwf: number;
}

export function RevenueExpenseChart({
  currentRevenue,
  currentExpenses,
}: {
  currentRevenue: number;
  currentExpenses: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const baseRevenue = Math.max(currentRevenue, 2230000);
  const baseExpense = Math.max(currentExpenses, 315000);

  const series: MonthlySeriesItem[] = [
    { month: 'Jul', revenueRwf: Math.round(baseRevenue * 0.84), expensesRwf: Math.round(baseExpense * 0.78) },
    { month: 'Aug', revenueRwf: Math.round(baseRevenue * 0.88), expensesRwf: Math.round(baseExpense * 0.92) },
    { month: 'Sep', revenueRwf: Math.round(baseRevenue * 0.91), expensesRwf: Math.round(baseExpense * 0.72) },
    { month: 'Oct', revenueRwf: Math.round(baseRevenue * 0.95), expensesRwf: Math.round(baseExpense * 0.85) },
    { month: 'Nov', revenueRwf: Math.round(baseRevenue * 0.97), expensesRwf: Math.round(baseExpense * 0.68) },
    { month: 'Dec', revenueRwf: baseRevenue, expensesRwf: baseExpense },
  ];

  const maxVal = Math.max(...series.map((s) => Math.max(s.revenueRwf, s.expensesRwf)), 1);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-[#0B1F3A]">Monthly Rental Income vs Operating Costs</h3>
          <p className="text-xs text-slate-500 mt-0.5">6-month cashflow trajectory across active properties (RWF)</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#0B1F3A] rounded-xs inline-block" />
            Rental Revenue
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#C59B27] rounded-xs inline-block" />
            Maintenance & Utilities
          </span>
        </div>
      </div>

      <div className="relative h-56 flex items-end justify-between gap-3 pt-6 pb-2 border-b border-slate-200">
        {series.map((item, idx) => {
          const revPct = Math.max(8, Math.round((item.revenueRwf / maxVal) * 100));
          const expPct = Math.max(5, Math.round((item.expensesRwf / maxVal) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={item.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="flex-1 h-full flex flex-col items-center justify-end relative group cursor-pointer"
            >
              {isHovered && (
                <div className="absolute -top-2 z-10 bg-[#0B1F3A] text-white text-[11px] rounded-md px-2.5 py-1.5 shadow-md whitespace-nowrap pointer-events-none">
                  <div className="font-semibold mb-0.5">{item.month} 2026</div>
                  <div className="font-mono tabular-nums">Rev: {formatRwf(item.revenueRwf)}</div>
                  <div className="font-mono tabular-nums text-[#F4D57A]">Exp: {formatRwf(item.expensesRwf)}</div>
                </div>
              )}
              <div className="w-full max-w-[54px] h-44 flex items-end justify-center gap-1.5">
                <div
                  style={{ height: `${revPct}%` }}
                  className="w-5 bg-[#0B1F3A] group-hover:bg-[#1D4070] transition-colors rounded-t-xs"
                />
                <div
                  style={{ height: `${expPct}%` }}
                  className="w-3.5 bg-[#C59B27] group-hover:bg-[#9A6F08] transition-colors rounded-t-xs"
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 pt-2.5">
        {series.map((item) => (
          <div key={item.month} className="flex-1 text-center text-xs font-medium text-slate-600">
            {item.month}
          </div>
        ))}
      </div>
    </div>
  );
}

export function OccupancyBreakdownCard({ apartments }: { apartments: Apartment[] }) {
  const total = apartments.length || 1;
  const counts = {
    occupied: apartments.filter((a) => a.status === 'occupied').length,
    available: apartments.filter((a) => a.status === 'available').length,
    reserved: apartments.filter((a) => a.status === 'reserved').length,
    under_maintenance: apartments.filter((a) => a.status === 'under_maintenance').length,
  };

  const rows: {
    key: keyof typeof counts;
    label: string;
    colorClass: string;
  }[] = [
    { key: 'occupied', label: OCCUPANCY_LABELS.occupied, colorClass: 'bg-[#0B1F3A]' },
    { key: 'available', label: OCCUPANCY_LABELS.available, colorClass: 'bg-[#15803D]' },
    { key: 'reserved', label: OCCUPANCY_LABELS.reserved, colorClass: 'bg-[#C59B27]' },
    { key: 'under_maintenance', label: OCCUPANCY_LABELS.under_maintenance, colorClass: 'bg-[#B91C1C]' },
  ];

  const occupancyRate = Math.round((counts.occupied / total) * 100);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-3 mb-1">
          <h3 className="text-base font-semibold text-[#0B1F3A]">Apartment Occupancy Mix</h3>
          <span className="font-mono tabular-nums text-lg font-bold text-[#0B1F3A]">{occupancyRate}%</span>
        </div>
        <p className="text-xs text-slate-500 mb-5">
          Live breakdown across {apartments.length} tracked units
        </p>

        <div className="h-3 w-full bg-slate-100 rounded-xs overflow-hidden flex mb-6">
          {rows.map((r) => {
            const pct = (counts[r.key] / total) * 100;
            if (pct <= 0) return null;
            return <div key={r.key} style={{ width: `${pct}%` }} className={r.colorClass} />;
          })}
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {rows.map((r) => {
          const count = counts[r.key];
          const pct = Math.round((count / total) * 100);
          return (
            <div key={r.key} className="py-2.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-700">
                <span className={`w-2.5 h-2.5 rounded-xs ${r.colorClass}`} />
                {r.label}
              </span>
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {count} <span className="text-slate-400 text-xs">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
