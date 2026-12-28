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
    <PageShell eyebrow="Account" title="Owner Profile" subtitle="Your QuickCourt account details.">
      <div className="surface-card max-w-2xl p-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-slate-900 text-xl font-bold text-white">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user?.fullName || 'Facility Owner'}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <div className="mt-2">
              <Badge tone="blue" dot>{ROLE_LABEL[user?.role] || user?.role}</Badge>
            </div>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">User ID</dt>
            <dd className="mt-1 font-mono font-semibold text-slate-900">#{user?.userId}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Phone</dt>
            <dd className="mt-1 font-semibold text-slate-900">{user?.phone || 'Not provided'}</dd>
          </div>
        </dl>
      </div>
    </PageShell>
  );
}
