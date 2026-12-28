import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Modal from '../../../components/common/Modal.jsx';
import ConfirmDialog from '../../../components/common/ConfirmDialog.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { managerService } from '../managerService.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';

const EMPTY_FORM = {
  courtName: '',
  pricePerSlot: '500',
  slotDurationMinutes: '60',
  opensAt: '06:00',
  closesAt: '22:00',
};

export default function ManageCourts() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [facilities, setFacilities] = useState([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState(searchParams.get('facilityId') || '');
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [courtsLoading, setCourtsLoading] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourt, setEditingCourt] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const userId = user?.userId;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    managerService
      .facilities(userId)
      .then((list) => {
        if (!active) return;
        setFacilities(list || []);
        setSelectedFacilityId((prev) => {
          if (prev || !list?.length) return prev;
          const first = String(list[0].facilityId);
          setSearchParams({ facilityId: first }, { replace: true });
          return first;
        });
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load facilities');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, setSearchParams]);

  const loadCourts = useCallback(async () => {
    if (!selectedFacilityId) {
      setCourts([]);
      return;
    }
    setCourtsLoading(true);
    setError('');
    try {
      const list = await managerService.courts(selectedFacilityId);
      setCourts(list || []);
    } catch (err) {
      setError(err.message || 'Failed to load courts');
    } finally {
      setCourtsLoading(false);
    }
  }, [selectedFacilityId]);

  useEffect(() => {
    loadCourts();
  }, [loadCourts]);

  function openCreate() {
    setEditingCourt(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(court) {
    setEditingCourt(court);
    setForm({
      courtName: court.courtName,
      pricePerSlot: String(court.pricePerSlot),
      slotDurationMinutes: String(court.slotDurationMinutes),
      opensAt: court.opensAt?.slice(0, 5) || '06:00',
      closesAt: court.closesAt?.slice(0, 5) || '22:00',
    });
    setModalOpen(true);
  }

  async function saveCourt(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ownerId: user.userId,
      courtName: form.courtName.trim(),
      pricePerSlot: Number(form.pricePerSlot),
      slotDurationMinutes: Number(form.slotDurationMinutes),
      opensAt: form.opensAt,
      closesAt: form.closesAt,
    };
    try {
      if (editingCourt) {
        await managerService.updateCourt(editingCourt.courtId, payload);
      } else {
        await managerService.createCourt(selectedFacilityId, payload);
      }
      setModalOpen(false);
      await loadCourts();
    } catch (err) {
      setError(err.message || 'Failed to save court');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await managerService.deleteCourt(deleteTarget.courtId, user.userId);
      setDeleteTarget(null);
      await loadCourts();
    } catch (err) {
      setError(err.message || 'Failed to delete court');
    }
  }

  if (loading) return <Loader label="Loading venues..." />;

  return (
    <PageShell
      wide
      eyebrow="Venue Management"
      title="Manage Courts"
      subtitle="Configure court pricing, slot duration, and daily hours."
      actions={
        selectedFacilityId && (
          <Button onClick={openCreate}>+ Add Court</Button>
        )
      }
    >
      {facilities.length === 0 ? (
        <EmptyState
          icon="🏟️"
          title="Add a facility first"
          description="Once you have a facility, you can add individual courts and pricing here."
        />
      ) : (
        <>
          <div className="surface-card mb-5 flex flex-wrap items-center gap-3 p-4">
            <label className="text-sm font-semibold text-slate-700">Facility:</label>
            <select
              value={selectedFacilityId}
              onChange={(e) => {
                setSelectedFacilityId(e.target.value);
                setSearchParams({ facilityId: e.target.value }, { replace: true });
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500 sm:w-auto sm:min-w-[240px]"
            >
              {facilities.map((f) => (
                <option key={f.facilityId} value={f.facilityId}>
                  {f.facilityName} ({f.city})
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {courtsLoading ? (
            <Loader label="Loading courts..." />
          ) : courts.length === 0 ? (
            <EmptyState
              icon="🎾"
              title="No courts configured"
              description="Create your first court so players can view slots and book."
              action={<Button onClick={openCreate}>+ Add Court</Button>}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courts.map((c) => (
                <div key={c.courtId} className="surface-card flex flex-col justify-between p-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{c.courtName}</h3>
                    <p className="mt-1 text-2xl font-bold text-brand-700 tabular-nums">
                      {formatCurrency(c.pricePerSlot)}
                      <span className="text-xs font-medium text-slate-500"> / {c.slotDurationMinutes} min</span>
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Default hours: {c.opensAt?.slice(0, 5)} – {c.closesAt?.slice(0, 5)}
                    </p>
                  </div>
                  <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
                    <Button size="sm" variant="secondary" onClick={() => openEdit(c)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="dangerOutline" onClick={() => setDeleteTarget(c)}>
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        title={editingCourt ? 'Edit Court' : 'Add Court'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={saveCourt} className="space-y-4">
          <Input
            label="Court name"
            required
            placeholder="e.g. Court 1 (Synthetic)"
            value={form.courtName}
            onChange={(e) => setForm({ ...form, courtName: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Price per slot (₹)"
              type="number"
              min="0"
              step="1"
              required
              value={form.pricePerSlot}
              onChange={(e) => setForm({ ...form, pricePerSlot: e.target.value })}
            />
            <Input
              label="Slot duration (min)"
              type="number"
              min="15"
              step="15"
              required
              value={form.slotDurationMinutes}
              onChange={(e) => setForm({ ...form, slotDurationMinutes: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Opens at"
              type="time"
              required
              value={form.opensAt}
              onChange={(e) => setForm({ ...form, opensAt: e.target.value })}
            />
            <Input
              label="Closes at"
              type="time"
              required
              value={form.closesAt}
              onChange={(e) => setForm({ ...form, closesAt: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingCourt ? 'Save Changes' : 'Add Court'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete court?"
        message={`Remove "${deleteTarget?.courtName}" from this facility?`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </PageShell>
  );
}
