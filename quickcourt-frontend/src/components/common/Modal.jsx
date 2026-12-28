import { useEffect } from 'react';

export default function Modal({ open, title, subtitle, children, onClose, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f2319]/40 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <section
        className={`w-full ${maxWidth} max-h-[92dvh] overflow-y-auto rounded-[20px] border border-[#e4e9e6] bg-white p-4 shadow-2xl shadow-[#0f2319]/15 sm:p-6`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#111814]">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-[#66716b]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#e4e9e6] bg-white text-[#2c3631] transition hover:border-[#18422f] hover:bg-[#f2f7f4]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
