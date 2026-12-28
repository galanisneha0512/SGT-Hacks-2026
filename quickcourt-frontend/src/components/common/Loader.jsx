export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#66716b]">
      <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#e5f0ea] border-t-[#18422f]" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
