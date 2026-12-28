import { useState } from 'react';
import { formatCurrency } from '../../../utils/formatCurrency.js';

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym || '—';
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

function formatHourShort(hour) {
  const h = Number(hour) % 24;
  const suffix = h >= 12 ? 'p' : 'a';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}${suffix}`;
}

function formatHourFull(hour) {
  const h = Number(hour) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${suffix}`;
}

export function MonthlyBarChart({ data = [], metric = 'bookings' }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="grid h-56 place-items-center text-sm text-[#7c8781]">
        No monthly activity recorded yet.
      </div>
    );
  }

  const values = data.map((d) => Number(d[metric]) || 0);
  const maxVal = Math.max(...values, 1);

  return (
    <div className="space-y-3">
      <div className="flex h-56 items-end gap-2 px-1 pt-6 sm:gap-4">
        {data.map((item, idx) => {
          const val = Number(item[metric]) || 0;
          const pct = Math.max((val / maxVal) * 100, val > 0 ? 8 : 2);
          const active = hoverIdx === idx;
          return (
            <div
              key={item.month}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="group flex flex-1 flex-col items-center gap-2"
            >
              <span
                className={`text-[10px] font-bold transition sm:text-[11px] tabular-nums ${
                  active ? 'text-[#18422f] scale-105' : 'text-[#5c6862]'
                }`}
              >
                {metric === 'revenue' ? formatCurrency(val) : val}
              </span>
              <div className="flex h-40 w-full items-end">
                <div
                  className={`w-full rounded-t-xl transition-all duration-300 ${
                    metric === 'revenue'
                      ? active
                        ? 'bg-[#18422f] shadow-md shadow-[#18422f]/20'
                        : 'bg-[#3e7358]'
                      : active
                      ? 'bg-[#0f2b1e] shadow-md shadow-[#18422f]/20'
                      : 'bg-[#18422f]'
                  }`}
                  style={{ height: `${pct}%` }}
                  title={`${formatMonthLabel(item.month)}: ${metric === 'revenue' ? formatCurrency(val) : val}`}
                />
              </div>
              <span className="text-[11px] font-medium text-[#66716b] whitespace-nowrap">
                {formatMonthLabel(item.month)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AreaTrendChart({ data = [], metric = 'revenue' }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="grid h-56 place-items-center text-sm text-[#7c8781]">
        No trend data recorded yet.
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const pad = { top: 24, right: 24, bottom: 32, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const values = data.map((d) => Number(d[metric]) || 0);
  const maxRaw = Math.max(...values, 1);
  const maxVal = maxRaw * 1.15;

  const points = data.map((d, i) => {
    const val = Number(d[metric]) || 0;
    const x =
      data.length === 1
        ? pad.left + plotW / 2
        : pad.left + (i / (data.length - 1)) * plotW;
    const y = pad.top + plotH - (val / maxVal) * plotH;
    return { x, y, val, month: d.month };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(
          1
        )} L ${points[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : '';

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const gradId = `qc-area-${metric}`;
  const activePoint = hoverIdx != null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="relative w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full min-w-[340px]">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={metric === 'revenue' ? '#18422f' : '#3e7358'} stopOpacity="0.28" />
            <stop offset="100%" stopColor={metric === 'revenue' ? '#18422f' : '#3e7358'} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines & Y Labels */}
        {ticks.map((t) => {
          const y = pad.top + plotH - t * plotH;
          const tickVal = Math.round(t * maxVal);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#e4e9e6"
                strokeDasharray={t === 0 ? undefined : '4 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#7c8781"
                className="tabular-nums"
              >
                {metric === 'revenue'
                  ? tickVal >= 1000
                    ? `₹${(tickVal / 1000).toFixed(tickVal % 1000 === 0 ? 0 : 1)}k`
                    : `₹${tickVal}`
                  : tickVal}
              </text>
            </g>
          );
        })}

        {/* Area & Line */}
        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        <path
          d={linePath}
          fill="none"
          stroke={metric === 'revenue' ? '#18422f' : '#3e7358'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active Vertical Guide */}
        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke="#18422f"
            strokeOpacity="0.2"
            strokeDasharray="3 3"
          />
        )}

        {/* Data Points & X Labels */}
        {points.map((p, i) => {
          const isHovered = hoverIdx === i;
          return (
            <g
              key={p.month}
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <rect
                x={p.x - 28}
                y={pad.top}
                width="56"
                height={plotH + 24}
                fill="transparent"
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 6 : 4}
                fill="#ffffff"
                stroke="#18422f"
                strokeWidth={isHovered ? 3 : 2.2}
                className="transition-all duration-150"
              />
              <text
                x={p.x}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isHovered ? '700' : '500'}
                fill={isHovered ? '#18422f' : '#66716b'}
              >
                {formatMonthLabel(p.month)}
              </text>
              {isHovered && (
                <g>
                  <rect
                    x={Math.min(Math.max(p.x - 46, pad.left), width - pad.right - 92)}
                    y={Math.max(p.y - 34, 2)}
                    width="92"
                    height="24"
                    rx="7"
                    fill="#18422f"
                  />
                  <text
                    x={Math.min(Math.max(p.x, pad.left + 46), width - pad.right - 46)}
                    y={Math.max(p.y - 18, 18)}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#ffffff"
                    className="tabular-nums"
                  >
                    {metric === 'revenue' ? formatCurrency(p.val) : `${p.val} bookings`}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function PieShareChart({
  segments = [],
  centerLabel = 'Total',
  valueFormatter = (v) => String(v),
  emptyLabel = 'No data available yet.',
}) {
  const [activeIdx, setActiveIdx] = useState(null);
  const filtered = segments.filter((s) => (Number(s.value) || 0) > 0);
  const total = filtered.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  if (total <= 0) {
    return (
      <div className="grid h-44 place-items-center text-sm text-[#7c8781]">
        {emptyLabel}
      </div>
    );
  }

  const slices = filtered.reduce((acc, seg) => {
    const val = Number(seg.value) || 0;
    const dash = (val / total) * circumference;
    const currentOffset = acc.length > 0 ? acc[acc.length - 1].endOffset : 0;
    acc.push({ ...seg, val, dash, currentOffset, endOffset: currentOffset + dash });
    return acc;
  }, []);
  const focused = activeIdx != null ? slices[activeIdx] : null;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#edf1ee" strokeWidth="20" />
          {slices.map((seg, idx) => {
            const isActive = activeIdx === idx;
            return (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isActive ? 24 : 20}
                strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                strokeDashoffset={-seg.currentOffset}
                strokeLinecap="butt"
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className="cursor-pointer transition-all duration-200"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="truncate text-sm font-extrabold text-[#111814] tabular-nums sm:text-base">
            {focused ? valueFormatter(focused.value) : valueFormatter(total)}
          </span>
          <span className="mt-0.5 max-w-[92px] truncate text-[10px] font-bold uppercase tracking-wider text-[#66716b]">
            {focused ? focused.label : centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {filtered.map((seg, idx) => {
          const val = Number(seg.value) || 0;
          const pct = Math.round((val / total) * 100);
          const isActive = activeIdx === idx;
          return (
            <button
              key={seg.label}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onClick={() => setActiveIdx(isActive ? null : idx)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                isActive ? 'bg-[#eaf3ed]' : 'hover:bg-[#f6f9f7]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2 text-[#2c3631]">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate font-semibold">{seg.label}</span>
              </span>
              <span className="shrink-0 font-bold text-[#111814] tabular-nums">
                {valueFormatter(val)}{' '}
                <span className="font-normal text-[#7c8781]">({pct}%)</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PeakHoursBarChart({ data = [], emptyLabel = 'No peak hour activity recorded yet.' }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="grid h-48 place-items-center text-sm text-[#7c8781]">
        {emptyLabel}
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Number(d.bookings) || 0), 1);
  const peakIdx = data.reduce(
    (best, item, idx, arr) =>
      Number(item.bookings) > Number(arr[best].bookings) ? idx : best,
    0
  );

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex h-52 min-w-[320px] items-end gap-2 px-1 pt-7">
        {data.map((item, idx) => {
          const val = Number(item.bookings) || 0;
          const pct = Math.max((val / maxVal) * 100, val > 0 ? 10 : 3);
          const isPeak = idx === peakIdx && val > 0;
          const isActive = hoverIdx === idx;
          return (
            <div
              key={item.hour}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex flex-1 flex-col items-center gap-1.5"
              title={`${formatHourFull(item.hour)}: ${val} bookings`}
            >
              <div className="relative flex h-36 w-full flex-col items-center justify-end">
                {isPeak && (
                  <span className="mb-1 rounded-full bg-[#eaf3ed] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#18422f]">
                    Peak
                  </span>
                )}
                {!isPeak && isActive && (
                  <span className="mb-1 text-[10px] font-bold text-[#18422f] tabular-nums">
                    {val}
                  </span>
                )}
                <div
                  className={`w-full max-w-[38px] rounded-t-lg transition-all duration-300 ${
                    isPeak
                      ? 'bg-[#18422f]'
                      : isActive
                      ? 'bg-[#3e7358]'
                      : 'bg-[#bcd4c6]'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span
                className={`text-[10px] font-semibold whitespace-nowrap ${
                  isPeak || isActive ? 'text-[#18422f]' : 'text-[#66716b]'
                }`}
              >
                {formatHourShort(item.hour)}
              </span>
              <span className="text-[10px] font-medium text-[#8a948e] tabular-nums">{val}</span>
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
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#edf1ee" strokeWidth="16" />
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
          <span className="text-2xl font-extrabold text-[#111814] tabular-nums">{total}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#66716b]">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full space-y-2 sm:max-w-[200px]">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round(((Number(seg.value) || 0) / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-[#4c5751]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                {seg.label}
              </span>
              <span className="font-semibold text-[#111814] tabular-nums">
                {seg.value} <span className="font-normal text-[#7c8781]">({pct}%)</span>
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
    return <p className="py-6 text-center text-sm text-[#7c8781]">{emptyLabel}</p>;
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
              <span className="font-semibold text-[#111814]">{item.label}</span>
              <span className="text-[#66716b] tabular-nums">{item.meta || val}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#eaf0ec]">
              <div
                className="h-full rounded-full bg-[#18422f] transition-all duration-300"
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
