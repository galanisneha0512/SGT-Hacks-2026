export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'bg-brand-600 text-white shadow-sm shadow-brand-600/20 hover:bg-brand-700 focus:ring-2 focus:ring-brand-200',
    secondary:
      'bg-white text-slate-700 border border-slate-200 shadow-xs hover:bg-slate-50 hover:border-slate-300 focus:ring-2 focus:ring-slate-200',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    danger:
      'bg-rose-600 text-white shadow-sm shadow-rose-600/20 hover:bg-rose-700 focus:ring-2 focus:ring-rose-200',
    dangerOutline:
      'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 focus:ring-2 focus:ring-rose-100',
    dark: 'bg-slate-900 text-white hover:bg-slate-800 focus:ring-2 focus:ring-slate-300',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-5 py-3 text-sm rounded-xl',
  };

  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 font-semibold transition outline-none disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
