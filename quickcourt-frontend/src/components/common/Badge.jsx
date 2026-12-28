export default function Badge({ children, tone = 'blue', dot = false, className = '' }) {
  const tones = {
    blue: 'bg-sky-50 text-sky-700 ring-sky-200/70',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
    amber: 'bg-amber-50 text-amber-800 ring-amber-200/70',
    gray: 'bg-slate-100 text-slate-600 ring-slate-200/80',
    red: 'bg-rose-50 text-rose-700 ring-rose-200/70',
    violet: 'bg-violet-50 text-violet-700 ring-violet-200/70',
  };
  const dots = {
    blue: 'bg-sky-500',
    green: 'bg-emerald-500',
    amber: 'bg-amber-500',
    gray: 'bg-slate-400',
    red: 'bg-rose-500',
    violet: 'bg-violet-500',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${tones[tone] || tones.blue} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dots[tone] || dots.blue}`} />}
      {children}
    </span>
  );
}
