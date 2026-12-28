import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { adminService } from '../adminService.js';
import { facilityService } from '../../facilities/facilityService.js';
import { FACILITY_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';

const STATUSES = ['', 'APPROVED', 'PENDING', 'REJECTED', 'DRAFT', 'INACTIVE'];

export default function ManageFacilities() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [detail, setDetail] = useState(null);
  const [courts, setCourts] = useState([]);
  const [courtsLoading, setCourtsLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.facilities({ status, page, size: 12 });
      setData(res || { items: [], totalPages: 0, totalItems: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load facilities');
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(facilityId, approvalStatus) {
    setBusyId(facilityId);
    setError('');
    try {
      await adminService.reviewFacility(facilityId, {
        adminId: user.userId,
        approvalStatus,
        ...(approvalStatus === 'REJECTED' ? { rejectionReason: 'Rejected by admin' } : {}),
      });
      await load();
      if (detail?.facilityId === facilityId) {
        setDetail((prev) => ({ ...prev, approvalStatus }));
      }
    } catch (err) {
      setError(err.message || 'Failed to update status');
    } finally {
      setBusyId(null);
    }
  }

  async function inspect(facility) {
    setDetail(facility);
    setCourts([]);
    setCourtsLoading(true);
    try {
      const list = await facilityService.courts(facility.facilityId);
      setCourts(list || []);
    } catch {
      setCourts([]);
    } finally {
      setCourtsLoading(false);
    }
  }

  const filtered = data.items.filter((f) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      f.facilityName?.toLowerCase().includes(q) ||
      f.city?.toLowerCase().includes(q) ||
      f.state?.toLowerCase().includes(q)
    );
  });

  return (
    <PageShell
      wide
      eyebrow="Venue Directory"
      title="Manage Facilities"
      subtitle="Oversee all registered sports venues and control visibility."
      actions={
        <Button variant="secondary" onClick={load}>
          ↻ Refresh
        </Button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => {
                setPage(0);
                setStatus(st);
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                status === st
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="Filter current page..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading facilities..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🏟️"
          title="No facilities found"
          description="No venues match your current status filter."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((f) => (
              <div key={f.facilityId} className="surface-card flex flex-col justify-between p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900">{f.facilityName}</h3>
                      <p className="text-xs text-slate-500">
                        {f.city}, {f.state} · Owner #{f.ownerId}
                      </p>
                    </div>
                    <Badge tone={FACILITY_STATUS_TONE[f.approvalStatus] || 'gray'} dot>
                      {f.approvalStatus}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">{f.address}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(f.sports || []).map((s) => (
                      <Badge key={s.sportId} tone="blue">
                        {s.sportName}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Button size="sm" variant="secondary" onClick={() => inspect(f)}>
                    View Courts
                  </Button>
                  <div className="flex gap-2">
                    {f.approvalStatus === 'APPROVED' ? (
                      <Button
                        size="sm"
                        variant="dangerOutline"
                        disabled={busyId === f.facilityId}
                        onClick={() => changeStatus(f.facilityId, 'INACTIVE')}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={busyId === f.facilityId}
                        onClick={() => changeStatus(f.facilityId, 'APPROVED')}
                      >
                        {f.approvalStatus === 'INACTIVE' ? 'Reactivate' : 'Approve'}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            onChange={(next) => setPage(next - 1)}
          />
        </>
      )}

      <Modal
        open={Boolean(detail)}
        title={detail?.facilityName || 'Facility Courts'}
        subtitle={detail ? `${detail.address}, ${detail.city}` : ''}
        onClose={() => setDetail(null)}
        maxWidth="max-w-xl"
      >
        {courtsLoading ? (
          <Loader label="Loading courts..." />
        ) : courts.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No courts configured for this facility yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {courts.map((c) => (
              <div
                key={c.courtId}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <p className="font-semibold text-slate-900">{c.courtName}</p>
                  <p className="text-xs text-slate-500">
                    {c.opensAt?.slice(0, 5)} – {c.closesAt?.slice(0, 5)} · {c.slotDurationMinutes} min slots
                  </p>
                </div>
                <span className="font-bold text-brand-700 tabular-nums">
                  {formatCurrency(c.pricePerSlot)}/slot
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </PageShell>
  );
}
