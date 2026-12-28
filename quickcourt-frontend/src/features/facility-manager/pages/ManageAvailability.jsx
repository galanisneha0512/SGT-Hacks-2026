import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { managerService } from '../managerService.js';
import { DAY_NAMES } from '../../../utils/constants.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

function defaultSchedule() {
  return DAY_NAMES.map(({ dayOfWeek }) => ({
    dayOfWeek,
    opensAt: '06:00',
    closesAt: '22:00',
    closed: false,
  }));
}

export default function ManageAvailability() {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState('');
  const [courts, setCourts] = useState([]);
  const [courtId, setCourtId] = useState('');
  const [hours, setHours] = useState(defaultSchedule());
  const [blocks, setBlocks] = useState([]);
  const [blockForm, setBlockForm] = useState({ startTime: '', endTime: '', reason: '' });
  const [loading, setLoading] = useState(true);
  const [savingHours, setSavingHours] = useState(false);
  const [savingBlock, setSavingBlock] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!user?.userId) return;
    setLoading(true);
    managerService
      .facilities(user.userId)
      .then((list) => {
        setFacilities(list || []);
        if (list?.length > 0) setFacilityId(String(list[0].facilityId));
      })
      .catch((err) => setError(err.message || 'Failed to load facilities'))
      .finally(() => setLoading(false));
  }, [user?.userId]);

  useEffect(() => {
    if (!facilityId) {
      setCourts([]);
      setCourtId('');
      return;
    }
    managerService
      .courts(facilityId)
      .then((list) => {
        setCourts(list || []);
        setCourtId(list?.length > 0 ? String(list[0].courtId) : '');
      })
      .catch(() => setCourts([]));
  }, [facilityId]);

  const loadSchedule = useCallback(async () => {
    if (!courtId) {
      setHours(defaultSchedule());
      setBlocks([]);
      return;
    }
    setError('');
    try {
      const [h, b] = await Promise.all([
        managerService.getCourtHours(courtId),
        managerService.getBlocks(courtId),
      ]);
      if (h && h.length > 0) {
        setHours(
          DAY_NAMES.map(({ dayOfWeek }) => {
            const match = h.find((row) => row.dayOfWeek === dayOfWeek);
            return match
              ? {
                  dayOfWeek,
                  opensAt: match.opensAt?.slice(0, 5) || '06:00',
                  closesAt: match.closesAt?.slice(0, 5) || '22:00',
                  closed: Boolean(match.closed),
                }
              : { dayOfWeek, opensAt: '06:00', closesAt: '22:00', closed: false };
          })
        );
      } else {
        setHours(defaultSchedule());
      }
      setBlocks(b || []);
    } catch (err) {
      setError(err.message || 'Failed to load court schedule');
    }
  }, [courtId]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  function updateDay(dayOfWeek, patch) {
    setHours((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d))
    );
  }

  async function saveHours() {
    if (!courtId) return;
    setSavingHours(true);
    setError('');
    try {
      await managerService.saveCourtHours(courtId, {
        ownerId: user.userId,
        hours: hours.map((d) => ({
          dayOfWeek: d.dayOfWeek,
          opensAt: d.closed ? null : d.opensAt,
          closesAt: d.closed ? null : d.closesAt,
          closed: d.closed,
        })),
      });
      flash('Weekly hours saved.');
    } catch (err) {
      setError(err.message || 'Failed to save hours');
    } finally {
      setSavingHours(false);
    }
  }

  async function addBlock(e) {
    e.preventDefault();
    if (!courtId) return;
    setSavingBlock(true);
    setError('');
    try {
      await managerService.createBlock(courtId, {
        ownerId: user.userId,
        startTime: blockForm.startTime,
        endTime: blockForm.endTime,
        reason: blockForm.reason.trim(),
      });
      setBlockForm({ startTime: '', endTime: '', reason: '' });
      flash('Maintenance block added.');
      await loadSchedule();
    } catch (err) {
      setError(err.message || 'Failed to add maintenance block');
    } finally {
      setSavingBlock(false);
    }
  }

  async function removeBlock(blockId) {
    setError('');
    try {
      await managerService.deleteBlock(courtId, blockId, user.userId);
      flash('Maintenance block removed.');
      await loadSchedule();
    } catch (err) {
      setError(err.message || 'Failed to remove block');
    }
  }

  if (loading) return <Loader label="Loading availability..." />;

  return (
    <PageShell
      wide
      eyebrow="Scheduling"
      title="Court Availability"
      subtitle="Set weekly opening hours and block courts for maintenance or private events."
    >
      {facilities.length === 0 ? (
        <EmptyState
          icon="🕒"
          title="No facilities yet"
          description="Add a facility and court before configuring operating hours."
        />
      ) : (
        <>
          <div className="surface-card mb-5 flex flex-wrap items-center gap-4 p-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              Facility
              <select
                value={facilityId}
                onChange={(e) => setFacilityId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal outline-none focus:border-brand-500"
              >
                {facilities.map((f) => (
                  <option key={f.facilityId} value={f.facilityId}>
                    {f.facilityName}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              Court
              <select
                value={courtId}
                onChange={(e) => setCourtId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal outline-none focus:border-brand-500"
                disabled={courts.length === 0}
              >
                {courts.length === 0 ? (
                  <option value="">No courts</option>
                ) : (
                  courts.map((c) => (
                    <option key={c.courtId} value={c.courtId}>
                      {c.courtName}
                    </option>
                  ))
                )}
              </select>
            </label>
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

          {courtId && (
            <div className="grid gap-6 xl:grid-cols-12">
              <div className="surface-card p-6 xl:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Weekly Hours</h2>
                    <p className="text-xs text-slate-500">Applies to all future slot grids</p>
                  </div>
                  <Button size="sm" onClick={saveHours} disabled={savingHours}>
                    {savingHours ? 'Saving...' : 'Save Schedule'}
                  </Button>
                </div>

                <div className="divide-y divide-slate-100">
                  {DAY_NAMES.map(({ dayOfWeek, label }) => {
                    const row = hours.find((d) => d.dayOfWeek === dayOfWeek);
                    return (
                      <div key={dayOfWeek} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <span className="w-28 text-sm font-semibold text-slate-800">{label}</span>
                        <label className="flex items-center gap-2 text-xs text-slate-600">
                          <input
                            type="checkbox"
                            checked={row.closed}
                            onChange={(e) => updateDay(dayOfWeek, { closed: e.target.checked })}
                            className="accent-brand-600"
                          />
                          Closed
                        </label>
                        {!row.closed ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={row.opensAt}
                              onChange={(e) => updateDay(dayOfWeek, { opensAt: e.target.value })}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
                            />
                            <span className="text-xs text-slate-400">to</span>
                            <input
                              type="time"
                              value={row.closesAt}
                              onChange={(e) => updateDay(dayOfWeek, { closesAt: e.target.value })}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
                            />
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">No slots generated</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="surface-card p-6 xl:col-span-5 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Maintenance Blocks</h2>
                  <p className="text-xs text-slate-500">Temporarily mark slots unavailable</p>
                </div>

                <form onSubmit={addBlock} className="space-y-3 rounded-xl bg-slate-50 p-4">
                  <Input
                    label="Start"
                    type="datetime-local"
                    required
                    value={blockForm.startTime}
                    onChange={(e) => setBlockForm({ ...blockForm, startTime: e.target.value })}
                  />
                  <Input
                    label="End"
                    type="datetime-local"
                    required
                    value={blockForm.endTime}
                    onChange={(e) => setBlockForm({ ...blockForm, endTime: e.target.value })}
                  />
                  <Input
                    label="Reason"
                    required
                    placeholder="e.g. Court resurfacing"
                    value={blockForm.reason}
                    onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                  />
                  <Button type="submit" size="sm" className="w-full" disabled={savingBlock}>
                    {savingBlock ? 'Adding...' : 'Add Block'}
                  </Button>
                </form>

                <div className="space-y-2">
                  {blocks.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">No active maintenance blocks.</p>
                  ) : (
                    blocks.map((b) => (
                      <div
                        key={b.blockId}
                        className="flex items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-amber-900">{b.reason}</p>
                          <p className="text-amber-700">
                            {formatDate(b.startTime)} {formatTime(b.startTime)} → {formatDate(b.endTime)} {formatTime(b.endTime)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeBlock(b.blockId)}
                          className="cursor-pointer font-semibold text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
