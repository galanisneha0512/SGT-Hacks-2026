export default function Pagination({ page = 1, totalPages = 1, onChange = () => {} }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-5">
      <span className="text-xs font-medium text-[#66716b] tabular-nums">
        Page <strong className="text-[#111814]">{page}</strong> of{' '}
        <strong className="text-[#111814]">{totalPages}</strong>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="cursor-pointer rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2 text-xs font-semibold text-[#111814] transition hover:bg-[#f7faf8] disabled:cursor-not-allowed disabled:opacity-40"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          ← Previous
        </button>
        <button
          type="button"
          className="cursor-pointer rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2 text-xs font-semibold text-[#111814] transition hover:bg-[#f7faf8] disabled:cursor-not-allowed disabled:opacity-40"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
