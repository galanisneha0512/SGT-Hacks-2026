export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500">
      <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
