import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconCalendar } from './Icons.jsx';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function fromIso(iso) {
  if (!iso) return new Date();
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export default function MiniCalendar({ value, onChange, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const selected = fromIso(value);
  const [viewMonth, setViewMonth] = useState(
    () => new Date(selected.getFullYear(), selected.getMonth(), 1)
  );
  const triggerRef = useRef(null);
  const popupRef = useRef(null);

  function computePosition() {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 24);
    const height = 340;
    const gap = 8;

    let left = align === 'right' ? rect.right - width : rect.left;
    if (left + width > window.innerWidth - 12) left = window.innerWidth - width - 12;
    if (left < 12) left = 12;

    let top = rect.bottom + gap;
    if (top + height > window.innerHeight - 12 && rect.top > height + 12) {
      top = rect.top - height - gap;
    }

    setCoords({ top, left, width });
  }

  useEffect(() => {
    if (!open) return;
    computePosition();
    const handleOutside = (e) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target) &&
        popupRef.current &&
        !popupRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => computePosition();

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, align]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = toIso(new Date());

  const cells = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));

  const label = selected.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  function pick(dateObj) {
    onChange?.(toIso(dateObj));
    setOpen(false);
  }

  const popup = open
    ? createPortal(
        <div
          ref={popupRef}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width || 300}px`,
            zIndex: 9999,
          }}
          className="animate-pop-in rounded-2xl border border-[#e4e9e6] bg-white p-4 shadow-2xl shadow-black/20"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-[#e4e9e6] bg-white text-base font-bold text-[#111814] transition hover:bg-[#f2f7f4]"
              aria-label="Previous month"
            >
              ‹
            </button>
            <p className="text-sm font-extrabold text-[#111814]">
              {viewMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </p>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-[#e4e9e6] bg-white text-base font-bold text-[#111814] transition hover:bg-[#f2f7f4]"
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span key={wd} className="text-[11px] font-bold text-[#66716b]">
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, idx) => {
              if (!d) return <span key={`empty-${idx}`} />;
              const iso = toIso(d);
              const isSelected = iso === value;
              const isToday = iso === todayIso;
              const isPast = iso < todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isPast}
                  onClick={() => pick(d)}
                  className={`grid h-9 w-9 cursor-pointer place-items-center rounded-xl text-xs font-bold tabular-nums transition ${
                    isSelected
                      ? 'bg-[#18422f] text-white shadow-sm'
                      : isToday
                        ? 'bg-[#eaf3ed] text-[#18422f] ring-1 ring-[#18422f]/40'
                        : isPast
                          ? 'cursor-not-allowed text-[#b8c2bc] opacity-50'
                          : 'text-[#111814] hover:bg-[#f2f7f4]'
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#eef2ef] pt-3">
            <button
              type="button"
              onClick={() => pick(new Date())}
              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold text-[#18422f] hover:bg-[#eaf3ed]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                pick(tomorrow);
              }}
              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-[#5c6862] hover:bg-[#f4f7f5]"
            >
              Tomorrow
            </button>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setViewMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
          computePosition();
          setOpen((o) => !o);
        }}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition active:scale-[0.98] ${
          open
            ? 'border-[#18422f] bg-[#eaf3ed] text-[#18422f]'
            : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:border-[#9dc5ae] hover:bg-[#f7faf8]'
        }`}
        aria-expanded={open}
      >
        <IconCalendar className="h-4 w-4 text-[#18422f]" />
        <span className="tabular-nums">{label}</span>
      </button>
      {popup}
    </div>
  );
}
