export default function ToggleSwitch({ checked = false, onChange, label, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange?.(!checked)}
      className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#e4e9e6] bg-white px-4 py-3 text-left transition hover:border-[#cde2d6] hover:bg-[#f7faf8]"
    >
      <div className="min-w-0">
        {label && <p className="text-sm font-bold text-[#111814]">{label}</p>}
        {description && <p className="mt-0.5 text-xs text-[#66716b]">{description}</p>}
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-250 ${
          checked ? 'bg-[#18422f]' : 'bg-[#d5ddd8]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-250 ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}
