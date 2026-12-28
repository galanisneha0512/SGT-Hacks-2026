import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { facilityService } from '../../facilities/facilityService.js';
import { bookingService } from '../../../services/bookingService.js';
import { SLOT_STATUS_STYLE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatTime } from '../../../utils/formatDate.js';

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function FacilityDetails() {
  const { facilityId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [facility, setFacility] = useState(null);
  const [courts, setCourts] = useState([]);
  const [selectedCourtId, setSelectedCourtId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [availability, setAvailability] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [fac, courtList] = await Promise.all([
          facilityService.get(facilityId),
          facilityService.courts(facilityId),
        ]);
        if (!active) return;
        setFacility(fac);
        setCourts(courtList || []);
        if (courtList?.length > 0) setSelectedCourtId(String(courtList[0].courtId));
      } catch (err) {
        if (active) setError(err.message || 'Facility not found');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [facilityId]);

  const loadAvailability = useCallback(async () => {
    if (!selectedCourtId || !date) {
      setAvailability(null);
      return;
    }
    setSlotsLoading(true);
    setSelectedSlot(null);
    setError('');
    try {
      const res = await facilityService.availability(selectedCourtId, date);
      setAvailability(res);
    } catch (err) {
      setError(err.message || 'Could not load slot availability');
      setAvailability(null);
    } finally {
      setSlotsLoading(false);
    }
  }, [selectedCourtId, date]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  async function bookSlot() {
    if (!selectedSlot || !selectedCourtId) return;
    if (!user) {
      navigate('/login', { state: { from: `/user/facilities/${facilityId}` } });
      return;
    }
    setBookingBusy(true);
    setError('');
    try {
      const created = await bookingService.create({
        courtId: Number(selectedCourtId),
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
      });
      navigate(`/user/bookings/${created.bookingId}/checkout`);
    } catch (err) {
      setError(err.message || 'Failed to reserve slot');
      await loadAvailability();
    } finally {
      setBookingBusy(false);
    }
  }

  if (loading) return <Loader label="Loading facility details..." />;

  if (!facility) {
    return (
      <PageShell title="Facility not found">
        <div className="surface-card p-6 space-y-4">
          <p className="text-sm text-rose-600">{error || 'Facility not found or not approved.'}</p>
          <Link to="/user/explore">
            <Button variant="secondary">← Back to Explore</Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const activeCourt = courts.find((c) => String(c.courtId) === String(selectedCourtId));

  return (
    <PageShell
      eyebrow={`${facility.city}, ${facility.state}`}
      title={facility.facilityName}
      subtitle={[facility.address, facility.city, facility.state, facility.pincode].filter(Boolean).join(', ')}
      actions={
        <Link to="/user/explore">
          <Button variant="secondary">← Back to Explore</Button>
        </Link>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Venue Info + Courts + Slot Picker */}
        <div className="space-y-6 lg:col-span-8">
          <div className="surface-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="green" dot>{facility.approvalStatus}</Badge>
                {(facility.sports || []).map((s) => (
                  <Badge key={s.sportId} tone="blue">{s.sportName}</Badge>
                ))}
              </div>
              {facility.contactPhone && (
                <span className="text-xs font-medium text-slate-500">
                  📞 {facility.contactPhone}
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              {facility.description || 'Verified sports venue ready for instant booking.'}
            </p>
          </div>

          <div className="surface-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Select Court &amp; Slot</h2>
                <p className="text-xs text-slate-500">Choose a court, date, and available time slot</p>
              </div>
              <input
                type="date"
                min={todayIso()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            {courts.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No courts are available for booking at this venue yet.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {courts.map((c) => {
                    const active = String(c.courtId) === String(selectedCourtId);
                    return (
                      <button
                        key={c.courtId}
                        type="button"
                        onClick={() => setSelectedCourtId(String(c.courtId))}
                        className={`cursor-pointer rounded-xl border px-4 py-2.5 text-left transition ${
                          active
                            ? 'border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-500'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-sm font-bold">{c.courtName}</p>
                        <p className="text-xs opacity-75 tabular-nums">
                          {formatCurrency(c.pricePerSlot)} / {c.slotDurationMinutes} min
                        </p>
                      </button>
                    );
                  })}
                </div>

                {slotsLoading ? (
                  <Loader label="Checking live availability..." />
                ) : availability?.closed ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-800">
                    This court is closed on the selected date. Try another day.
                  </div>
                ) : (availability?.slots || []).length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                    No slots found for this date.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-4 text-[11px] font-medium text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 border border-emerald-400" /> Available
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" /> Booked / Past
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-amber-200" /> Maintenance
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                      {(availability.slots || []).map((slot) => {
                        const isAvailable = slot.status === 'AVAILABLE';
                        const isSelected = selectedSlot?.startTime === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => setSelectedSlot(slot)}
                            title={slot.reason || slot.status}
                            className={`rounded-xl border px-3 py-2.5 text-center transition ${
                              isSelected
                                ? 'cursor-pointer border-brand-600 bg-brand-600 text-white shadow-md shadow-brand-600/20'
                                : isAvailable
                                  ? `cursor-pointer ${SLOT_STATUS_STYLE.AVAILABLE}`
                                  : SLOT_STATUS_STYLE[slot.status] || SLOT_STATUS_STYLE.CLOSED
                            }`}
                          >
                            <p className="text-xs font-bold tabular-nums">
                              {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                            </p>
                            <p className="mt-0.5 text-[11px] opacity-80 tabular-nums">
                              {isAvailable ? formatCurrency(slot.price) : slot.status}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Booking Summary Rail */}
        <div className="lg:col-span-4">
          <div className="surface-card sticky top-24 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Booking Summary</h3>
            <dl className="space-y-2.5 text-sm border-t border-b border-slate-100 py-4">
              <div className="flex justify-between">
                <dt className="text-slate-500">Venue</dt>
                <dd className="font-semibold text-slate-900 text-right">{facility.facilityName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Court</dt>
                <dd className="font-semibold text-slate-900">{activeCourt?.courtName || '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Date</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">{date}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Slot</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {selectedSlot
                    ? `${formatTime(selectedSlot.startTime)} – ${formatTime(selectedSlot.endTime)}`
                    : 'Not selected'}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">Total</span>
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {selectedSlot ? formatCurrency(selectedSlot.price) : '₹0'}
              </span>
            </div>

            <Button
              className="w-full py-3"
              disabled={!selectedSlot || bookingBusy}
              onClick={bookSlot}
            >
              {bookingBusy
                ? 'Reserving slot...'
                : user
                  ? 'Proceed to Checkout →'
                  : 'Sign in to Book'}
            </Button>
            <p className="text-center text-[11px] text-slate-400">
              Slot is reserved immediately upon proceeding to checkout.
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
