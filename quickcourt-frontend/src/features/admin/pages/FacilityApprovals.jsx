import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import ApprovalTable from '../components/ApprovalTable.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { adminService } from '../adminService.js';
import { FACILITY_STATUS_TONE } from '../../../utils/constants.js';
import { formatDate } from '../../../utils/formatDate.js';

const FILTERS = [
  ['PENDING', 'Pending'],
  ['APPROVED', 'Approved'],
  ['REJECTED', 'Rejected'],
  ['', 'All'],
];

export default function FacilityApprovals() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [selected, setSelected] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.facilities({
        status: statusFilter,
        page,
        size: 10,
      });
      setData(res || { items: [], totalPages: 0, totalItems: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load facilities');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  function flash(message) {
    setToast(message);
    setTimeout(() => setToast(''), 3000);
  }

  async function handleApprove(facility) {
    setBusyId(facility.facilityId);
    setError('');
    try {
      await adminService.reviewFacility(facility.facilityId, {
        adminId: user.userId,
        approvalStatus: 'APPROVED',
      });
      flash(`Approved "${facility.facilityName}".`);
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to approve facility');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmReject(e) {
    e.preventDefault();
    if (!rejectTarget) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Please enter a rejection reason.');
      return;
    }
    setBusyId(rejectTarget.facilityId);
    setError('');
    try {
      await adminService.reviewFacility(rejectTarget.facilityId, {
        adminId: user.userId,
        approvalStatus: 'REJECTED',
        rejectionReason: trimmed,
      });
      flash(`Rejected "${rejectTarget.facilityName}".`);
      setRejectTarget(null);
      setReason('');
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to reject facility');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PageShell
      wide
      eyebrow="Verification Workflow"
      title="Facility Approvals"
      subtitle="Inspect submitted venues and approve or reject them with feedback."
      actions={
        <Button variant="secondary" onClick={load}>
          ↻ Refresh
        </Button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {FILTERS.map(([val, label]) => (
            <button
              key={val || 'ALL'}
              type="button"
              onClick={() => {
                setPage(0);
                setStatusFilter(val);
              }}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === val
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs font-medium text-slate-500 tabular-nums">
          {data.totalItems ?? data.items.length} facilities found
        </p>
      </div>

      {toast && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          ✓ {toast}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading facilities..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="✅"
          title="No facilities in this queue"
          description={
            statusFilter === 'PENDING'
              ? 'All submitted venues have been reviewed.'
              : 'Try switching to another status filter.'
          }
        />
      ) : (
        <>
          <ApprovalTable
            facilities={data.items}
            busyId={busyId}
            onInspect={setSelected}
            onApprove={handleApprove}
            onReject={(f) => {
              setRejectTarget(f);
              setReason('');
            }}
          />
          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            onChange={(next) => setPage(next - 1)}
          />
        </>
      )}

      {/* Inspect Details Modal */}
      <Modal
        open={Boolean(selected)}
        title={selected?.facilityName || 'Facility Details'}
        subtitle={selected ? `${selected.city}, ${selected.state}` : ''}
        onClose={() => setSelected(null)}
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={FACILITY_STATUS_TONE[selected.approvalStatus] || 'gray'} dot>
                {selected.approvalStatus}
              </Badge>
              <span className="text-xs text-slate-400">
                Owner #{selected.ownerId} · Submitted {formatDate(selected.createdAt)}
              </span>
            </div>

            <p className="text-slate-600 leading-relaxed">
              {selected.description || 'No description provided by the owner.'}
            </p>

            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-slate-500">Address</p>
                <p className="mt-0.5 text-slate-800">
                  {[selected.address, selected.city, selected.state, selected.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Contact Phone</p>
                <p className="mt-0.5 text-slate-800">{selected.contactPhone || '—'}</p>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-500">Sports Offered</p>
              <div className="flex flex-wrap gap-1.5">
                {(selected.sports || []).map((s) => (
                  <Badge key={s.sportId} tone="blue">
                    {s.sportName}
                  </Badge>
                ))}
              </div>
            </div>

            {selected.rejectionReason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <strong>Last rejection reason:</strong> {selected.rejectionReason}
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              {selected.approvalStatus !== 'REJECTED' && (
                <Button
                  variant="dangerOutline"
                  onClick={() => {
                    setRejectTarget(selected);
                    setReason('');
                  }}
                >
                  Reject
                </Button>
              )}
              {selected.approvalStatus !== 'APPROVED' && (
                <Button
                  disabled={busyId === selected.facilityId}
                  onClick={() => handleApprove(selected)}
                >
                  Approve Facility
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        title="Reject Facility"
        subtitle={rejectTarget?.facilityName}
        onClose={() => setRejectTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={confirmReject} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">
              Rejection reason <span className="text-rose-500">*</span>
            </span>
            <textarea
              rows={4}
              required
              maxLength={500}
              placeholder="Explain what needs to be updated before resubmission..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={busyId === rejectTarget?.facilityId}>
              {busyId === rejectTarget?.facilityId ? 'Rejecting...' : 'Confirm Rejection'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
