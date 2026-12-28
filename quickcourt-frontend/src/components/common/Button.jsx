export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'bg-[#18422f] text-white hover:bg-[#133626] focus:ring-2 focus:ring-[#cde2d6]',
    secondary:
      'bg-white text-[#111814] border border-[#dce2de] hover:bg-[#f7faf8] hover:border-[#c3cdc7] focus:ring-2 focus:ring-[#e5f0ea]',
    sage: 'bg-[#eaf3ed] text-[#18422f] border border-[#d6e7dc] hover:bg-[#dceade]',
    ghost: 'bg-transparent text-[#4f5b55] hover:bg-[#f2f6f3] hover:text-[#111814]',
    danger: 'bg-[#b83d3d] text-white hover:bg-[#9c3232] focus:ring-2 focus:ring-rose-200',
    dangerOutline:
      'bg-white text-[#a33333] border border-rose-200 hover:bg-rose-50 focus:ring-2 focus:ring-rose-100',
    dark: 'bg-[#18422f] text-white hover:bg-[#133626] focus:ring-2 focus:ring-[#cde2d6]',
  };
  const sizes = {
    sm: 'px-3.5 py-2 text-xs rounded-xl',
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
