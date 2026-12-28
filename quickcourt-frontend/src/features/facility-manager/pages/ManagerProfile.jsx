import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { ROLE_LABEL } from '../../../utils/constants.js';

export default function ManagerProfile() {
  const { user } = useAuth();
  const initials = (user?.fullName || user?.email || 'O')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <PageShell wide title="Owner profile" subtitle="Your QuickCourt account details.">
      <div className="surface-card max-w-3xl p-6">
        <div className="flex items-center gap-4 border-b border-[#eef2ef] pb-6">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#eaf3ed] text-xl font-bold text-[#18422f]">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#111814]">{user?.fullName || 'Facility Owner'}</h2>
            <p className="text-sm text-[#66716b]">{user?.email}</p>
            <div className="mt-2">
              <Badge tone="sage" dot>{ROLE_LABEL[user?.role] || user?.role}</Badge>
            </div>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-[#f7faf8] p-4">
            <dt className="text-[11px] font-bold uppercase tracking-wider text-[#66716b]">User ID</dt>
            <dd className="mt-1 font-mono font-bold text-[#111814]">#{user?.userId}</dd>
          </div>
          <div className="rounded-xl bg-[#f7faf8] p-4">
            <dt className="text-[11px] font-bold uppercase tracking-wider text-[#66716b]">Phone</dt>
            <dd className="mt-1 font-semibold text-[#111814]">{user?.phone || 'Not provided'}</dd>
          </div>
        </dl>
      </div>
    </PageShell>
  );
}
