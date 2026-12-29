import { useLocation, useNavigate } from 'react-router-dom';

const ROOT_PATHS = new Set(['/user', '/manager', '/admin', '/']);

export default function PageShell({
  title,
  subtitle,
  eyebrow,
  children,
  actions,
  wide = false,
  showBack,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const shouldShowBack =
    showBack !== undefined ? showBack : !ROOT_PATHS.has(normalizedPath);

  function goBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else if (normalizedPath.startsWith('/manager')) {
      navigate('/manager');
    } else if (normalizedPath.startsWith('/admin')) {
      navigate('/admin');
    } else {
      navigate('/user');
    }
  }

  return (
    <div
      className={`mx-auto w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8 ${
        wide ? 'max-w-[1380px]' : 'max-w-[1260px]'
      }`}
    >
      {shouldShowBack && (
        <button
          type="button"
          onClick={goBack}
          className="mb-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e1e7e3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3b4741] transition hover:border-[#9dc5ae] hover:bg-[#eaf3ed] hover:text-[#18422f] active:scale-95"
        >
          <span aria-hidden="true">←</span>
          <span>Back</span>
        </button>
      )}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6 sm:gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#66716b] sm:mb-1.5 sm:text-[11px]">
              {eyebrow}
            </p>
          )}
          <h1 className="text-[1.45rem] font-bold leading-tight tracking-tight text-[#111814] sm:text-[1.85rem] lg:text-[2rem]">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-xs text-[#66716b] sm:text-sm">{subtitle}</p>}
        </div>
        {actions && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
            {actions}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
