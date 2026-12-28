export default function EmptyState({ icon, title, description, action }) {
  return (
    <div className="surface-card flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf3ed] text-xl text-[#18422f]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-bold text-[#111814]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-[#66716b]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
