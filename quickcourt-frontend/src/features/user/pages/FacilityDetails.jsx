import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import MiniCalendar from '../../../components/common/MiniCalendar.jsx';
import VenueMapCard from '../../../components/common/VenueMapCard.jsx';
import { IconHeart, IconPin, IconStar, IconWhatsApp } from '../../../components/common/Icons.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { facilityService } from '../../facilities/facilityService.js';
import { bookingService } from '../../../services/bookingService.js';
import { SLOT_STATUS_STYLE } from '../../../utils/constants.js';
import {
  SAMPLE_SHOWCASE_VENUES,
  generateDemoSlots,
  getVenueImage,
} from '../../../utils/showcaseData.js';
import {
  addDemoBooking,
  getFavorites,
  getSavedWhatsAppPhone,
  setSavedWhatsAppPhone,
  toggleFavorite,
} from '../../../utils/clientStore.js';
import {
  REMINDER_OPTIONS,
  formatDisplayPhone,
  normalizePhoneForWhatsApp,
} from '../../../utils/whatsapp.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatTime } from '../../../utils/formatDate.js';

function toIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function nextSevenDays() {
  const days = [];
  const base = new Date();
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    days.push({
      iso: toIso(d),
      weekday: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
      day: d.getDate(),
      month: d.toLocaleDateString('en-IN', { month: 'short' }),
    });
  }
  return days;
}

const PERIOD_FILTERS = [
  ['ALL', 'All times'],
  ['MORNING', 'Morning'],
  ['AFTERNOON', 'Afternoon'],
  ['EVENING', 'Evening'],
];

export default function FacilityDetails() {
  const { facilityId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const isDemoId = String(facilityId).startsWith('demo-');
  const demoVenue = useMemo(
    () => SAMPLE_SHOWCASE_VENUES.find((v) => String(v.facilityId) === String(facilityId)),
    [facilityId]
  );

  const [facility, setFacility] = useState(null);
  const [courts, setCourts] = useState([]);
  const [selectedCourtId, setSelectedCourtId] = useState('');
  const [date, setDate] = useState(() => toIso(new Date()));
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [bookingMode, setBookingMode] = useState('FIXED'); // FIXED | FLEXIBLE
  const [flexStart, setFlexStart] = useState(() => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    const rounded = Math.ceil((mins + 5) / 15) * 15;
    const h = Math.min(22, Math.floor(rounded / 60));
    const m = rounded % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  });
  const [flexDuration, setFlexDuration] = useState(45);
  const [availability, setAvailability] = useState(null);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [saved, setSaved] = useState(() => getFavorites().includes(String(facilityId)));
  const [heartAnim, setHeartAnim] = useState(false);

  // WhatsApp Reminder State
  const [waEnabled, setWaEnabled] = useState(true);
  const [waCountry, setWaCountry] = useState('+91');
  const [waNumber, setWaNumber] = useState('');
  const [reminderLead, setReminderLead] = useState(60);

  useEffect(() => {
    const existing = user ? user.phone || getSavedWhatsAppPhone() || '' : '';
    const digits = existing.replace(/\D/g, '');
    setWaNumber(digits.length > 10 && digits.startsWith('91') ? digits.slice(2) : digits.slice(-10));
  }, [user?.userId, user?.phone]);

  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [error, setError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [highlightPayment, setHighlightPayment] = useState(false);
  const [paymentVisible, setPaymentVisible] = useState(false);

  const slotsSectionRef = useRef(null);
  const paymentSectionRef = useRef(null);

  // Hide the floating mobile "Pay below" bar once the payment section is in view
  useEffect(() => {
    const el = paymentSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setPaymentVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, facility?.facilityId]);

  const scrollToSection = useCallback((ref) => {
    if (ref?.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const weekDays = useMemo(() => nextSevenDays(), []);

  useEffect(() => {
    setSaved(getFavorites().includes(String(facilityId)));
    const sync = () => setSaved(getFavorites().includes(String(facilityId)));
    window.addEventListener('qc:favorites', sync);
    return () => window.removeEventListener('qc:favorites', sync);
  }, [facilityId]);

  useEffect(() => {
    let active = true;
    setConfirmedBooking(null);
    setSelectedSlots([]);
    setError('');

    if (isDemoId && demoVenue) {
      setFacility(demoVenue);
      setCourts(demoVenue.courts || []);
      setSelectedCourtId(demoVenue.courts?.[0]?.courtId || '');
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all([facilityService.get(facilityId), facilityService.courts(facilityId)])
      .then(([fac, courtList]) => {
        if (!active) return;
        setFacility(fac);
        setCourts(courtList || []);
        if (courtList?.length > 0) setSelectedCourtId(String(courtList[0].courtId));
      })
      .catch((err) => {
        if (!active) return;
        if (demoVenue) {
          setFacility(demoVenue);
          setCourts(demoVenue.courts || []);
          setSelectedCourtId(demoVenue.courts?.[0]?.courtId || '');
        } else {
          setError(err.message || 'Facility not found');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [facilityId, isDemoId, demoVenue]);

  const activeCourt = courts.find((c) => String(c.courtId) === String(selectedCourtId));

  const loadAvailability = useCallback(async () => {
    if (!selectedCourtId || !date) {
      setAvailability(null);
      return;
    }
    setSelectedSlots([]);
    setError('');

    if (facility?.isSample && activeCourt) {
      setSlotsLoading(true);
      setTimeout(() => {
        setAvailability({
          courtId: activeCourt.courtId,
          courtName: activeCourt.courtName,
          date,
          closed: false,
          slots: generateDemoSlots(activeCourt, date),
        });
        setSlotsLoading(false);
      }, 160);
      return;
    }

    setSlotsLoading(true);
    try {
      const res = await facilityService.availability(selectedCourtId, date);
      setAvailability(res);
    } catch (err) {
      setError(err.message || 'Could not load slot availability');
      setAvailability(null);
    } finally {
      setSlotsLoading(false);
    }
  }, [selectedCourtId, date, facility?.isSample, activeCourt]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  function toggleSlot(slot) {
    if (slot.status !== 'AVAILABLE') return;
    setSelectedSlots((prev) => {
      const exists = prev.some((s) => s.startTime === slot.startTime);
      const next = exists
        ? prev.filter((s) => s.startTime !== slot.startTime)
        : [...prev, slot].sort((a, b) => a.startTime.localeCompare(b.startTime));

      if (!exists && prev.length === 0) {
        setHighlightPayment(true);
        setTimeout(() => setHighlightPayment(false), 950);
        // On mobile/tablet where payment card sits below slots, glide smoothly to it
        if (window.innerWidth < 1024) {
          setTimeout(() => scrollToSection(paymentSectionRef), 180);
        }
      }
      return next;
    });
  }

  function handleHeart() {
    const next = toggleFavorite(String(facilityId));
    setSaved(next);
    setHeartAnim(true);
    setTimeout(() => setHeartAnim(false), 380);
  }

  // Compute flexible mid-slot booking quote & smart free-window suggestions
  const flexQuote = useMemo(() => {
    if (bookingMode !== 'FLEXIBLE' || !activeCourt || !availability || availability.closed) {
      return null;
    }
    const [sh, sm] = String(flexStart || '18:00').split(':').map(Number);
    if (Number.isNaN(sh) || Number.isNaN(sm)) return null;

    const slotDur = Number(activeCourt.slotDurationMinutes || 60);
    const rate = Number(activeCourt.pricePerSlot || 0);
    const dur = Math.max(30, Number(flexDuration) || 45);
    const startDt = new Date(`${date}T${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')}:00`);
    const endDt = new Date(startDt.getTime() + dur * 60000);

    const toLocalIso = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00`;

    const allDay = availability.slots || [];
    const opensAt = allDay.length ? new Date(allDay[0].startTime) : null;
    const closesAt = allDay.length ? new Date(allDay[allDay.length - 1].endTime) : null;
    const blockedRanges = allDay
      .filter((s) => s.status === 'BOOKED' || s.status === 'BLOCKED')
      .map((s) => ({ start: new Date(s.startTime), end: new Date(s.endTime) }));

    const isWindowValid = (s, e) => {
      if (s.getTime() <= Date.now()) return { ok: false, reason: 'Start time is in the past' };
      if (opensAt && s < opensAt) return { ok: false, reason: 'Before court opening hours' };
      if (closesAt && e > closesAt) return { ok: false, reason: 'After court closing hours' };
      const clash = blockedRanges.some((r) => s < r.end && r.start < e);
      if (clash) return { ok: false, reason: 'Overlaps an existing booking or maintenance block' };
      return { ok: true, reason: '' };
    };

    const check = isWindowValid(startDt, endDt);
    const price = Math.round(((rate * dur) / slotDur) * 100) / 100;

    // Suggest up to 3 nearest available windows if current pick is unavailable
    const suggestions = [];
    if (!check.ok && opensAt && closesAt) {
      const scanStart = new Date(Math.max(opensAt.getTime(), Math.ceil((Date.now() + 5 * 60000) / (15 * 60000)) * 15 * 60000));
      for (let t = scanStart.getTime(); t + dur * 60000 <= closesAt.getTime() && suggestions.length < 3; t += 15 * 60000) {
        const cs = new Date(t);
        const ce = new Date(t + dur * 60000);
        if (isWindowValid(cs, ce).ok) {
          suggestions.push({
            startHm: `${String(cs.getHours()).padStart(2, '0')}:${String(cs.getMinutes()).padStart(2, '0')}`,
            endHm: `${String(ce.getHours()).padStart(2, '0')}:${String(ce.getMinutes()).padStart(2, '0')}`,
            price,
          });
        }
      }
    }

    return {
      startTime: toLocalIso(startDt),
      endTime: toLocalIso(endDt),
      durationMinutes: dur,
      price,
      ok: check.ok,
      reason: check.reason,
      suggestions,
    };
  }, [bookingMode, activeCourt, availability, date, flexStart, flexDuration]);

  const activeSelection =
    bookingMode === 'FLEXIBLE'
      ? flexQuote?.ok
        ? [{ startTime: flexQuote.startTime, endTime: flexQuote.endTime, price: flexQuote.price }]
        : []
      : selectedSlots;

  const totalAmount = activeSelection.reduce((sum, s) => sum + (Number(s.price) || 0), 0);

  async function bookSlots() {
    if (activeSelection.length === 0 || !activeCourt) return;
    setError('');

    const cleanWaDigits = waNumber.replace(/\D/g, '');
    if (waEnabled && cleanWaDigits.length < 10) {
      setError('Enter a valid 10-digit WhatsApp number (or turn off WhatsApp reminder).');
      return;
    }

    const formattedWa = waEnabled ? formatDisplayPhone(cleanWaDigits, waCountry) : '';
    const waPayload = waEnabled
      ? {
          whatsappReminder: true,
          whatsappPhone: formattedWa,
          reminderLeadMinutes: reminderLead,
        }
      : { whatsappReminder: false, whatsappPhone: '', reminderLeadMinutes: null };

    if (waEnabled && cleanWaDigits) {
      setSavedWhatsAppPhone(normalizePhoneForWhatsApp(cleanWaDigits, waCountry));
    }

    // Interactive demo booking saved to localStorage and routed straight to Checkout Payment Page
    if (facility?.isSample) {
      setBookingBusy(true);
      const first = activeSelection[0];
      const last = activeSelection[activeSelection.length - 1];
      const ref = `QC-MUM-${Math.floor(100000 + Math.random() * 900000)}`;
      const booking = {
        bookingId: `demo-${Date.now()}`,
        bookingReference: ref,
        facilityId: facility.facilityId,
        facilityName: facility.facilityName,
        courtId: activeCourt.courtId,
        courtName: activeCourt.courtName,
        startTime: first.startTime,
        endTime: last.endTime,
        slotDurationMinutes:
          bookingMode === 'FLEXIBLE'
            ? flexQuote?.durationMinutes || 45
            : activeSelection.length * (activeCourt.slotDurationMinutes || 60),
        baseAmount: totalAmount,
        discountAmount: 0,
        finalAmount: totalAmount,
        bookingStatus: 'PENDING',
        paymentStatus: 'UNPAID',
        ...waPayload,
        isDemo: true,
      };
      addDemoBooking(booking);
      navigate(`/user/bookings/${booking.bookingId}/checkout`, {
        state: { preferredMethod: paymentMethod },
      });
      return;
    }

    if (!user) {
      navigate('/login', { state: { from: `/user/facilities/${facilityId}` } });
      return;
    }

    setBookingBusy(true);
    try {
      const first = activeSelection[0];
      const last = activeSelection[activeSelection.length - 1];
      const created = await bookingService.create({
        courtId: Number(selectedCourtId),
        startTime: first.startTime,
        endTime: last.endTime,
        flexible: bookingMode === 'FLEXIBLE',
      });
      if (waEnabled && formattedWa) {
        try {
          localStorage.setItem(`qc_wa_booking_${created.bookingId}`, JSON.stringify(waPayload));
        } catch {
          // ignore
        }
      }
      navigate(`/user/bookings/${created.bookingId}/checkout`, {
        state: { preferredMethod: paymentMethod },
      });
    } catch (err) {
      setError(err.message || 'Failed to reserve slot');
      await loadAvailability();
    } finally {
      setBookingBusy(false);
    }
  }

  if (loading) return <Loader label="Loading venue details..." />;

  if (!facility) {
    return (
      <PageShell title="Venue not found">
        <div className="surface-card space-y-4 p-6">
          <p className="text-sm text-[#a33333]">{error || 'Facility not found or not approved.'}</p>
          <Link to="/user/explore">
            <Button variant="secondary">← Back to Explore</Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const nowMs = Date.now();
  const allSlots = (availability?.slots || []).map((s) => {
    const startDate = new Date(s.startTime);
    const h = startDate.getHours();
    const status =
      s.status === 'AVAILABLE' && startDate.getTime() <= nowMs ? 'PAST' : s.status;
    return {
      ...s,
      status,
      period: s.period || (h < 12 ? 'MORNING' : h < 17 ? 'AFTERNOON' : 'EVENING'),
    };
  });

  const visibleSlots =
    periodFilter === 'ALL' ? allSlots : allSlots.filter((s) => s.period === periodFilter);

  return (
    <PageShell
      wide
      eyebrow={`${facility.city}, ${facility.state}`}
      title={facility.facilityName}
      subtitle={[facility.address, facility.city, facility.state, facility.pincode].filter(Boolean).join(', ')}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/user/facilities/${facilityId}/reviews`}>
            <Button variant="sage" size="sm">★ Reviews &amp; Map</Button>
          </Link>
          <button
            type="button"
            onClick={handleHeart}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              saved
                ? 'border-rose-200 bg-rose-50 text-rose-600'
                : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:bg-[#f7faf8]'
            } ${heartAnim ? 'animate-heart-bounce' : ''}`}
          >
            <IconHeart className="h-4 w-4" filled={saved} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
          <Link to="/user/explore">
            <Button variant="secondary" size="sm">← Back to Explore</Button>
          </Link>
        </div>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-[#fceeee] px-4 py-3 text-sm text-[#a33333]">
          {error}
        </div>
      )}

      {confirmedBooking && (
        <div className="animate-pop-in mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#bdd9c7] bg-[#eaf3ed] p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#18422f]">
              Slot confirmed · {confirmedBooking.bookingReference}
            </p>
            <h3 className="mt-0.5 text-lg font-extrabold text-[#111814]">
              {confirmedBooking.courtName} booked for {formatCurrency(confirmedBooking.finalAmount)}
            </h3>
            <p className="text-xs text-[#4f5d55]">
              {date} · {formatTime(confirmedBooking.startTime)} – {formatTime(confirmedBooking.endTime)}
            </p>
          </div>
          <Link to="/user/bookings">
            <Button size="sm">View my bookings →</Button>
          </Link>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <div className="animate-fade-up overflow-hidden rounded-[22px] border border-[#e4e9e6] bg-white">
            <div className="relative h-56 overflow-hidden bg-[#eaf3ed] sm:h-72">
              <img
                src={getVenueImage(facility)}
                alt={facility.facilityName}
                className="h-full w-full object-cover transition duration-700 hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#18422f]">
                  {facility.isSample ? 'Instant demo booking' : 'Verified venue'}
                </span>
                {facility.environment && (
                  <span className="rounded-full bg-[#18422f]/90 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs">
                    {facility.environment === 'INDOOR' ? 'Indoor' : 'Outdoor'}
                  </span>
                )}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                <Link
                  to={`/user/facilities/${facilityId}/reviews`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-xs font-semibold backdrop-blur-xs transition hover:bg-black/65"
                >
                  <IconStar className="h-3.5 w-3.5 text-amber-300" />
                  <span>{facility.rating || '4.9'}</span>
                  <span className="opacity-85">({facility.reviewCount || 120} reviews) →</span>
                </Link>
              </div>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="sage" dot>{facility.approvalStatus || 'APPROVED'}</Badge>
                  {(facility.sports || []).map((s) => (
                    <Badge key={s.sportId} tone="sage">{s.sportName}</Badge>
                  ))}
                </div>
                {facility.contactPhone && (
                  <span className="text-xs font-semibold text-[#5c6862]">{facility.contactPhone}</span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-[#4f5b55]">
                {facility.description || 'Verified sports venue ready for instant online booking.'}
              </p>
              {facility.amenities && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {facility.amenities.map((a) => (
                    <span
                      key={a}
                      className="rounded-lg border border-[#e4e9e6] bg-[#f7faf8] px-2.5 py-1 text-xs font-medium text-[#3b4741]"
                    >
                      ✓ {a}
                    </span>
                  ))}
                </div>
              )}
              <p className="inline-flex items-center gap-1.5 text-xs text-[#66716b]">
                <IconPin className="h-3.5 w-3.5" />
                {[facility.address, facility.city, facility.state].filter(Boolean).join(', ')}
              </p>
            </div>
          </div>

          {/* Step Navigation Bar (Smooth scroll between sections) */}
          <div className="sticky top-[68px] z-20 flex items-center gap-2 overflow-x-auto rounded-2xl border border-[#e4e9e6] bg-white/95 p-2 shadow-xs backdrop-blur-md no-scrollbar">
            <button
              type="button"
              onClick={() => scrollToSection(slotsSectionRef)}
              className={`cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeCourt ? 'bg-[#eaf3ed] text-[#18422f]' : 'bg-[#18422f] text-white'
              }`}
            >
              1. Court {activeCourt ? `✓` : ''}
            </button>
            <span className="text-[#cbd5cf]">→</span>
            <button
              type="button"
              onClick={() => scrollToSection(slotsSectionRef)}
              className={`cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                selectedSlots.length > 0 ? 'bg-[#eaf3ed] text-[#18422f]' : 'text-[#4c5751] hover:bg-[#f4f7f5]'
              }`}
            >
              2. Date &amp; Slots {selectedSlots.length > 0 ? `(${selectedSlots.length}) ✓` : ''}
            </button>
            <span className="text-[#cbd5cf]">→</span>
            <button
              type="button"
              onClick={() => scrollToSection(paymentSectionRef)}
              className={`cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                selectedSlots.length > 0 ? 'bg-[#18422f] text-white shadow-xs' : 'text-[#4c5751] hover:bg-[#f4f7f5]'
              }`}
            >
              3. Payment
            </button>
          </div>

          {/* Interactive Booking Panel */}
          <div
            ref={slotsSectionRef}
            className="animate-fade-up surface-card scroll-mt-36 space-y-5 p-5 sm:p-6"
            style={{ animationDelay: '80ms' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#111814]">Select court, date &amp; slots</h2>
                <p className="text-xs text-[#66716b]">Tap one or more green slots to reserve</p>
              </div>
              <MiniCalendar value={date} onChange={setDate} align="right" />
            </div>

            {/* 7-Day Horizontal Snap Strip */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {weekDays.map((d) => {
                const active = d.iso === date;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setDate(d.iso)}
                    className={`flex min-w-[74px] shrink-0 cursor-pointer flex-col items-center rounded-2xl border px-3 py-2.5 transition active:scale-95 ${
                      active
                        ? 'border-[#18422f] bg-[#18422f] text-white shadow-sm'
                        : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:border-[#bdd4c5] hover:bg-[#f7faf8]'
                    }`}
                  >
                    <span className={`text-[10px] font-bold uppercase ${active ? 'text-[#cde2d6]' : 'text-[#7c8781]'}`}>
                      {d.weekday}
                    </span>
                    <span className="mt-0.5 text-lg font-extrabold leading-tight tabular-nums">{d.day}</span>
                    <span className={`text-[10px] font-medium ${active ? 'text-[#dceade]' : 'text-[#66716b]'}`}>
                      {d.month}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Court Selector */}
            {courts.length === 0 ? (
              <p className="rounded-xl bg-[#f7faf8] p-6 text-center text-sm text-[#66716b]">
                No courts are available for booking at this venue yet.
              </p>
            ) : (
              <>
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#66716b]">Courts</p>
                  <div className="flex flex-wrap gap-2.5">
                    {courts.map((c) => {
                      const active = String(c.courtId) === String(selectedCourtId);
                      return (
                        <button
                          key={c.courtId}
                          type="button"
                          onClick={() => setSelectedCourtId(String(c.courtId))}
                          className={`cursor-pointer rounded-xl border px-4 py-2.5 text-left transition active:scale-[0.98] ${
                            active
                              ? 'border-[#18422f] bg-[#eaf3ed] text-[#18422f] ring-1 ring-[#18422f]'
                              : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:bg-[#f7faf8]'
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
                </div>

                {/* Fixed Slots vs Flexible Custom Time Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e4e9e6] bg-[#f7faf8] p-1.5">
                  <div className="flex flex-1 gap-1">
                    <button
                      type="button"
                      onClick={() => setBookingMode('FIXED')}
                      className={`flex-1 cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition ${
                        bookingMode === 'FIXED'
                          ? 'bg-[#18422f] text-white shadow-xs'
                          : 'text-[#4f5b55] hover:text-[#111814]'
                      }`}
                    >
                      Fixed slots
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingMode('FLEXIBLE')}
                      className={`flex-1 cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition ${
                        bookingMode === 'FLEXIBLE'
                          ? 'bg-[#18422f] text-white shadow-xs'
                          : 'text-[#4f5b55] hover:text-[#111814]'
                      }`}
                    >
                      Custom time · Pro-rated
                    </button>
                  </div>
                </div>

                {bookingMode === 'FLEXIBLE' ? (
                  <div className="space-y-4 rounded-2xl border border-[#cde2d6] bg-[#f7faf8] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#111814]">Pick your convenient time</p>
                        <p className="text-xs text-[#66716b]">
                          15-min steps · Pay only for the exact minutes you play (e.g. 45 min = 75% rate).
                        </p>
                      </div>
                      {date === toIso(new Date()) && (
                        <button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            const rounded = Math.ceil((now.getHours() * 60 + now.getMinutes() + 5) / 15) * 15;
                            const h = Math.min(22, Math.floor(rounded / 60));
                            const m = rounded % 60;
                            setFlexStart(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
                            setFlexDuration(45);
                          }}
                          className="cursor-pointer rounded-lg bg-[#18422f] px-3 py-1.5 text-[11px] font-bold text-white"
                        >
                          Play now
                        </button>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-bold text-[#111814]">Start time</span>
                        <input
                          type="time"
                          step="900"
                          value={flexStart}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!val) return;
                            const [hh, mm] = val.split(':').map(Number);
                            const snapM = Math.round(mm / 15) * 15;
                            const finalH = snapM === 60 ? (hh + 1) % 24 : hh;
                            const finalM = snapM === 60 ? 0 : snapM;
                            setFlexStart(`${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`);
                          }}
                          className="w-full rounded-xl border border-[#dce2de] bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#18422f]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs font-bold text-[#111814]">Duration</span>
                        <select
                          value={flexDuration}
                          onChange={(e) => setFlexDuration(Number(e.target.value))}
                          className="w-full rounded-xl border border-[#dce2de] bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#18422f]"
                        >
                          <option value={30}>30 mins</option>
                          <option value={45}>45 mins</option>
                          <option value={60}>60 mins (1 hr)</option>
                          <option value={90}>90 mins (1.5 hrs)</option>
                          <option value={120}>120 mins (2 hrs)</option>
                        </select>
                      </label>
                    </div>

                    {flexQuote && (
                      <div
                        className={`rounded-xl border p-3 text-xs ${
                          flexQuote.ok
                            ? 'border-[#bdd9c7] bg-[#eaf3ed] text-[#18422f]'
                            : 'border-[#ecd8b0] bg-[#fcf4e6] text-[#8a5a10]'
                        }`}
                      >
                        {flexQuote.ok ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold">
                              Available: {formatTime(flexQuote.startTime)} – {formatTime(flexQuote.endTime)} ({flexQuote.durationMinutes} min)
                            </span>
                            <span className="text-sm font-extrabold tabular-nums">
                              {formatCurrency(flexQuote.price)}
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="font-bold">Not available: {flexQuote.reason}</p>
                            {flexQuote.suggestions.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-medium">Try next open:</span>
                                {flexQuote.suggestions.map((sg) => (
                                  <button
                                    key={sg.startHm}
                                    type="button"
                                    onClick={() => setFlexStart(sg.startHm)}
                                    className="cursor-pointer rounded-lg border border-[#18422f]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#18422f] hover:bg-[#eaf3ed]"
                                  >
                                    {sg.startHm}–{sg.endHm} ({formatCurrency(sg.price)})
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                <>
                {/* Time of Day Toggle Pills */}
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
                    {PERIOD_FILTERS.map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPeriodFilter(val)}
                        className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          periodFilter === val
                            ? 'bg-[#18422f] text-white shadow-xs'
                            : 'text-[#5c6862] hover:text-[#111814]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] font-medium text-[#66716b]">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm border border-[#18422f]/40 bg-[#eaf3ed]" /> Open
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#e4e9e6]" /> Booked
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm border border-[#ecd8b0] bg-[#fcf4e6]" /> Maintenance
                    </span>
                  </div>
                </div>

                {slotsLoading ? (
                  <Loader label="Checking live availability..." />
                ) : availability?.closed ? (
                  <div className="rounded-xl border border-[#ecd8b0] bg-[#fcf4e6] p-6 text-center text-sm text-[#8a5a10]">
                    This court is closed on the selected date. Try another day.
                  </div>
                ) : visibleSlots.length === 0 ? (
                  <p className="rounded-xl bg-[#f7faf8] p-6 text-center text-sm text-[#66716b]">
                    No slots match this time filter.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                    {visibleSlots.map((slot) => {
                      const isAvailable = slot.status === 'AVAILABLE';
                      const isSelected = selectedSlots.some((s) => s.startTime === slot.startTime);
                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => toggleSlot(slot)}
                          title={slot.reason || slot.status}
                          className={`rounded-xl border px-3 py-2.5 text-center transition active:scale-95 ${
                            isSelected
                              ? 'cursor-pointer border-[#18422f] bg-[#18422f] text-white shadow-sm'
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
                )}
                </>
                )}
              </>
            )}
          </div>
          {/* Venue Map Card — placed neatly in left column so it never overlaps sticky Payment */}
          <div className="surface-card overflow-hidden p-4">
            <h3 className="mb-3 text-sm font-semibold text-[#111814]">Venue location</h3>
            <VenueMapCard facility={facility} height="h-64" />
          </div>
        </div>

        {/* Right-hand Summary + Payment Rail (Desktop sticky right; Mobile neatly below slots) */}
        <div
          ref={paymentSectionRef}
          className="min-w-0 scroll-mt-24 lg:col-span-4 lg:sticky lg:top-24"
        >
          <div
            className={`surface-card space-y-4 p-6 ${
              highlightPayment ? 'animate-payment-highlight' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#111814]">Booking summary</h3>
              {selectedSlots.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedSlots([])}
                  className="cursor-pointer text-xs font-semibold text-[#66716b] hover:text-[#111814]"
                >
                  Clear
                </button>
              )}
            </div>

            <dl className="space-y-2.5 border-y border-[#eef2ef] py-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Venue</dt>
                <dd className="text-right font-semibold text-[#111814]">{facility.facilityName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Court</dt>
                <dd className="text-right font-semibold text-[#111814]">{activeCourt?.courtName || '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Date</dt>
                <dd className="font-semibold text-[#111814] tabular-nums">{date}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">
                  {bookingMode === 'FLEXIBLE' ? 'Custom window' : `Slots (${activeSelection.length})`}
                </dt>
                <dd className="text-right text-xs font-semibold text-[#18422f] tabular-nums">
                  {activeSelection.length > 0
                    ? bookingMode === 'FLEXIBLE'
                      ? `${formatTime(activeSelection[0].startTime)} – ${formatTime(activeSelection[0].endTime)} (${flexQuote?.durationMinutes}m)`
                      : activeSelection.map((s) => formatTime(s.startTime)).join(', ')
                    : 'Not selected'}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#4f5b55]">Total payable</span>
              <span className="text-2xl font-extrabold text-[#111814] tabular-nums">
                {formatCurrency(totalAmount)}
              </span>
            </div>

            {/* Inline Payment Option (shown right beside / below slots once selected) */}
            {activeSelection.length > 0 && (
              <div className="animate-pop-in space-y-2.5 rounded-2xl border border-[#cde2d6] bg-[#f7faf8] p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#111814]">Payment option</p>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#18422f]">
                    5 min hold
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['UPI', 'UPI'],
                    ['CARD', 'Card'],
                    ['OTHER', 'Net Banking'],
                    ['CASH', 'Cash at Venue'],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPaymentMethod(val)}
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
                        paymentMethod === val
                          ? 'border-[#18422f] bg-[#18422f] text-white shadow-xs'
                          : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:border-[#9dc5ae] hover:bg-[#eaf3ed]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* WhatsApp Booking Reminder Input */}
            <div className="rounded-2xl border border-[#cde2d6] bg-[#f2f7f4] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#25D366]/15 text-[#128C7E]">
                    <IconWhatsApp className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-[#111814]">WhatsApp reminder</p>
                    <p className="text-[10px] text-[#5c6862]">Get booking details &amp; alert</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={waEnabled}
                  onClick={() => setWaEnabled((v) => !v)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    waEnabled ? 'bg-[#18422f]' : 'bg-[#cbd5cf]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                      waEnabled ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {waEnabled && (
                <div className="animate-pop-in space-y-2.5">
                  <div className="flex gap-2">
                    <select
                      value={waCountry}
                      onChange={(e) => setWaCountry(e.target.value)}
                      className="w-[74px] shrink-0 rounded-xl border border-[#dce2de] bg-white px-2 py-2 text-xs font-bold outline-none focus:border-[#18422f]"
                      aria-label="Country code"
                    >
                      <option value="+91">+91</option>
                      <option value="+1">+1</option>
                      <option value="+44">+44</option>
                      <option value="+971">+971</option>
                    </select>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="10-digit WhatsApp no."
                      value={waNumber}
                      onChange={(e) => setWaNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="min-w-0 flex-1 rounded-xl border border-[#dce2de] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#18422f]"
                    />
                  </div>
                  <label className="block">
                    <span className="sr-only">Reminder timing</span>
                    <select
                      value={reminderLead}
                      onChange={(e) => setReminderLead(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#dce2de] bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#18422f]"
                    >
                      {REMINDER_OPTIONS.map((opt) => (
                        <option key={opt.minutes} value={opt.minutes}>
                          Remind me {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>

            <Button
              className="w-full py-3"
              disabled={activeSelection.length === 0 || bookingBusy}
              onClick={bookSlots}
            >
              {bookingBusy
                ? 'Preparing checkout...'
                : facility.isSample
                  ? `Proceed to payment (${activeSelection.length}) →`
                  : user
                    ? 'Proceed to checkout →'
                    : 'Sign in to book'}
            </Button>
            <p className="text-center text-[11px] text-[#7c8781]">
              Pay via UPI, Card, Net Banking or Cash at Venue on the next step.
            </p>
          </div>
        </div>
      </div>

      {/* Floating Mobile Slot Selection Bar — hides automatically once Payment is in view */}
      {activeSelection.length > 0 && !paymentVisible && (
        <div className="animate-pop-in fixed inset-x-3 bottom-[72px] z-20 flex items-center justify-between gap-3 rounded-2xl border border-[#18422f]/30 bg-[#18422f] px-4 py-3 text-white shadow-xl lg:hidden">
          <div>
            <p className="text-[11px] font-medium text-[#cde2d6]">
              {bookingMode === 'FLEXIBLE'
                ? `${flexQuote?.durationMinutes || 45} min custom`
                : `${activeSelection.length} slot${activeSelection.length > 1 ? 's' : ''}`}{' '}
              · {paymentMethod}
            </p>
            <p className="text-base font-extrabold tabular-nums">{formatCurrency(totalAmount)}</p>
          </div>
          <button
            type="button"
            onClick={() => scrollToSection(paymentSectionRef)}
            className="cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#18422f] shadow-xs transition active:scale-95"
          >
            Pay below ↓
          </button>
        </div>
      )}
    </PageShell>
  );
}
