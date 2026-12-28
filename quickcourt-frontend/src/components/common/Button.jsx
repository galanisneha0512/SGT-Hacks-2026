export default function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}) {
  const styles = {
    primary: "bg-brand-600 text-white hover:bg-brand-700 focus:ring-2 focus:ring-brand-100",
    secondary:
      "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 focus:ring-2 focus:ring-slate-200",
    danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-2 focus:ring-red-100",
  };
  return (
    <button
      className={`cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold transition outline-none disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant] || styles.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
