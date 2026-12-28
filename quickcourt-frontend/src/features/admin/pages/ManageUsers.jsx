import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import ConfirmDialog from '../../../components/common/ConfirmDialog.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { adminService } from '../adminService.js';
import { ROLE_LABEL } from '../../../utils/constants.js';
import { formatDate } from '../../../utils/formatDate.js';

const ROLE_TONE = {
  ADMIN: 'violet',
  OWNER: 'blue',
  PLAYER: 'green',
};

export default function ManageUsers() {
  const { user: currentAdmin } = useAuth();
  const [filters, setFilters] = useState({ role: '', active: '', query: '' });
  const [applied, setApplied] = useState({ role: '', active: '', query: '' });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.users({ ...applied, page, size: 12 });
      setData(res || { items: [], totalPages: 0, totalItems: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    load();
  }, [load]);

  function onSearch(e) {
    e.preventDefault();
    setPage(0);
    setApplied({ ...filters });
  }

  async function toggleStatus() {
    if (!confirmTarget) return;
    setBusy(true);
    setError('');
    try {
      await adminService.setUserStatus(confirmTarget.userId, !confirmTarget.active);
      setConfirmTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to update user status');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell
      wide
      eyebrow="Access Control"
      title="Manage Users"
      subtitle="Search accounts, inspect roles, and activate or suspend user access."
      actions={
        <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 tabular-nums">
          {data.totalItems ?? 0} total accounts
        </span>
      }
    >
      <form
        onSubmit={onSearch}
        className="surface-card mb-5 grid gap-3 p-4 sm:grid-cols-12"
      >
        <input
          type="search"
          placeholder="Search name, email, or phone..."
          value={filters.query}
          onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
          className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 sm:col-span-5"
        />
        <select
          value={filters.role}
          onChange={(e) => setFilters((p) => ({ ...p, role: e.target.value }))}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500 sm:col-span-3"
        >
          <option value="">All roles</option>
          <option value="PLAYER">Players</option>
          <option value="OWNER">Facility Owners</option>
          <option value="ADMIN">Admins</option>
        </select>
        <select
          value={filters.active}
          onChange={(e) => setFilters((p) => ({ ...p, active: e.target.value }))}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500 sm:col-span-2"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <Button type="submit" className="sm:col-span-2">
          Apply
        </Button>
      </form>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading users..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="👥"
          title="No matching users"
          description="Try broadening your search or clearing the role filter."
        />
      ) : (
        <>
          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((u) => {
                    const isSelf = currentAdmin?.userId === u.userId;
                    return (
                      <tr key={u.userId} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {u.fullName} {isSelf && <span className="text-xs font-normal text-brand-600">(You)</span>}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">{u.phone || '—'}</td>
                        <td className="px-4 py-3.5">
                          <Badge tone={ROLE_TONE[u.role] || 'gray'}>
                            {ROLE_LABEL[u.role] || u.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone={u.active ? 'green' : 'red'} dot>
                            {u.active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button
                            size="sm"
                            variant={u.active ? 'dangerOutline' : 'secondary'}
                            disabled={isSelf && u.active}
                            onClick={() => setConfirmTarget(u)}
                          >
                            {u.active ? 'Deactivate' : 'Activate'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            onChange={(next) => setPage(next - 1)}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.active ? 'Deactivate user account?' : 'Activate user account?'}
        message={
          confirmTarget?.active
            ? `${confirmTarget.fullName} (${confirmTarget.email}) will no longer be able to sign in until reactivated.`
            : `${confirmTarget?.fullName} (${confirmTarget?.email}) will regain access to QuickCourt.`
        }
        confirmLabel={confirmTarget?.active ? 'Deactivate' : 'Activate'}
        variant={confirmTarget?.active ? 'danger' : 'primary'}
        busy={busy}
        onConfirm={toggleStatus}
        onClose={() => setConfirmTarget(null)}
      />
    </PageShell>
  );
}
