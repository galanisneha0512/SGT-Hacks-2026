export default function StatsCard({ label, value, subtext, icon, accent = 'sage' }) {
  const accents = {
    sage: 'bg-[#eaf3ed] text-[#18422f]',
    emerald: 'bg-[#eaf3ed] text-[#18422f]',
    sky: 'bg-[#edf3f8] text-[#285374]',
    amber: 'bg-[#fcf4e6] text-[#8a5a10]',
    rose: 'bg-[#fceeee] text-[#a33333]',
    slate: 'bg-[#f1f4f2] text-[#4c5751]',
    violet: 'bg-[#f2effa] text-[#533a8a]',
  };

  return (
    <div className="surface-card flex flex-col justify-between p-5 transition hover:border-[#cde2d6]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#66716b]">{label}</p>
        {icon && (
          <span
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm ${accents[accent] || accents.sage}`}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-extrabold tracking-tight text-[#111814] tabular-nums sm:text-[1.75rem]">
          {value}
        </p>
        {subtext && <p className="mt-1 text-xs text-[#66716b]">{subtext}</p>}
      </div>
    </div>
  );
}
