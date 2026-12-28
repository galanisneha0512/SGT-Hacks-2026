export default function Input({ label, error, hint, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-bold text-[#111814]">{label}</span>}
      <input
        className={`w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm text-[#111814] placeholder:text-[#7c8781] outline-none transition focus:border-[#18422f] focus:ring-2 focus:ring-[#e5f0ea] disabled:bg-[#f4f7f5] disabled:text-[#66716b] ${className}`}
        {...props}
      />
      {hint && !error && <span className="block text-xs text-[#7c8781]">{hint}</span>}
      {error && <span className="block text-xs font-medium text-[#a33333]">{error}</span>}
    </label>
  );
}
