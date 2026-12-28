export default function Badge({ children, tone = 'sage', dot = false, className = '' }) {
  const tones = {
    sage: 'bg-[#eaf3ed] text-[#18422f]',
    blue: 'bg-[#edf3f8] text-[#285374]',
    green: 'bg-[#e7f4ec] text-[#18422f]',
    amber: 'bg-[#fcf4e6] text-[#8a5a10]',
    gray: 'bg-[#f1f4f2] text-[#4c5751]',
    red: 'bg-[#fceeee] text-[#a33333]',
    violet: 'bg-[#f2effa] text-[#533a8a]',
  };
  const dots = {
    sage: 'bg-[#18422f]',
    blue: 'bg-[#285374]',
    green: 'bg-[#2a6648]',
    amber: 'bg-[#c2821e]',
    gray: 'bg-[#7d8882]',
    red: 'bg-[#b83d3d]',
    violet: 'bg-[#6b4eb0]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone] || tones.sage} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dots[tone] || dots.sage}`} />}
      {children}
    </span>
  );
}
