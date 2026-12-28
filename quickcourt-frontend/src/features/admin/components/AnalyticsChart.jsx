import { formatCurrency } from '../../../utils/formatCurrency.js';

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym || '—';
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

export function MonthlyBarChart({ data = [], metric = 'bookings' }) {
  if (!data || data.length === 0) {
    return (
      <div className="grid h-56 place-items-center text-sm text-slate-400">
        No monthly activity recorded yet.
      </div>
    );
  }

  const values = data.map((d) => Number(d[metric]) || 0);
  const maxVal = Math.max(...values, 1);

  return (
    <div className="space-y-3">
      <div className="flex h-52 items-end gap-3 px-1 pt-4">
        {data.map((item) => {
          const val = Number(item[metric]) || 0;
          const pct = Math.max((val / maxVal) * 100, val > 0 ? 8 : 2);
          return (
            <div key={item.month} className="group flex flex-1 flex-col items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600 opacity-80 transition group-hover:opacity-100 tabular-nums">
                {metric === 'revenue' ? formatCurrency(val) : val}
              </span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`w-full rounded-t-xl transition-all duration-300 ${
                    metric === 'revenue'
                      ? 'bg-gradient-to-t from-sky-600 to-sky-400 group-hover:from-sky-700 group-hover:to-sky-500'
                      : 'bg-gradient-to-t from-brand-600 to-emerald-400 group-hover:from-brand-700 group-hover:to-emerald-500'
                  }`}
                  style={{ height: `${pct}%` }}
                  title={`${formatMonthLabel(item.month)}: ${metric === 'revenue' ? formatCurrency(val) : val}`}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                {formatMonthLabel(item.month)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StatusDonutChart({ segments = [], centerLabel = 'Total' }) {
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-around">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="16"
          />
          {total > 0 &&
            segments.map((seg) => {
              const val = Number(seg.value) || 0;
              if (val <= 0) return null;
              const dash = (val / total) * circumference;
              const currentOffset = offset;
              offset += dash;
              return (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-currentOffset}
                  strokeLinecap="butt"
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900 tabular-nums">{total}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full space-y-2 sm:max-w-[200px]">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round(((Number(seg.value) || 0) / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                {seg.label}
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {seg.value} <span className="text-slate-400 font-normal">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarList({ items = [], emptyLabel = 'No data available.' }) {
  if (!items || items.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">{emptyLabel}</p>;
  }
  const maxVal = Math.max(...items.map((i) => Number(i.value) || 0), 1);

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const val = Number(item.value) || 0;
        const pct = Math.max((val / maxVal) * 100, val > 0 ? 4 : 0);
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">{item.label}</span>
              <span className="text-slate-500 tabular-nums">{item.meta || val}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AnalyticsChart({ data = [] }) {
  return <MonthlyBarChart data={data} metric="bookings" />;
}
