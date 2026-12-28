import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import VenueMapCard from '../../../components/common/VenueMapCard.jsx';
import { IconStar } from '../../../components/common/Icons.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { facilityService } from '../../facilities/facilityService.js';
import { SAMPLE_SHOWCASE_VENUES, getVenueImage } from '../../../utils/showcaseData.js';
import {
  addVenueReview,
  getHelpfulIds,
  getVenueReviews,
  toggleReviewHelpful,
} from '../../../utils/clientStore.js';
import { formatDate } from '../../../utils/formatDate.js';

const TAG_OPTIONS = ['Clean Courts', 'Great Lighting', 'Friendly Staff', 'Good Parking', 'Value for Money'];

export default function FacilityReviews() {
  const { facilityId } = useParams();
  const { user } = useAuth();
  const isDemoId = String(facilityId).startsWith('demo-');

  const demoVenue = useMemo(
    () => SAMPLE_SHOWCASE_VENUES.find((v) => String(v.facilityId) === String(facilityId)),
    [facilityId]
  );

  const [facility, setFacility] = useState(demoVenue || null);
  const [loading, setLoading] = useState(!isDemoId);
  const [reviews, setReviews] = useState(() => getVenueReviews(facilityId));
  const [helpfulIds, setHelpfulIds] = useState(() => getHelpfulIds());
  const [starFilter, setStarFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NEWEST');

  // Write a Review form
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [author, setAuthor] = useState(user?.fullName || '');
  const [courtName, setCourtName] = useState('');
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState(['Clean Courts']);
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    setReviews(getVenueReviews(facilityId));
    setHelpfulIds(getHelpfulIds());
    const sync = () => {
      setReviews(getVenueReviews(facilityId));
      setHelpfulIds(getHelpfulIds());
    };
    window.addEventListener('qc:reviews', sync);
    return () => window.removeEventListener('qc:reviews', sync);
  }, [facilityId]);

  useEffect(() => {
    if (isDemoId && demoVenue) {
      setFacility(demoVenue);
      setCourtName(demoVenue.courts?.[0]?.courtName || '');
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    facilityService
      .get(facilityId)
      .then((fac) => {
        if (!active) return;
        setFacility(fac);
      })
      .catch(() => {
        if (active && demoVenue) setFacility(demoVenue);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [facilityId, isDemoId, demoVenue]);

  function toggleTag(tag) {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  function submitReview(e) {
    e.preventDefault();
    if (!comment.trim()) return;
    const name = author.trim() || user?.fullName || 'QuickCourt Player';
    const initials = name
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const newReview = {
      reviewId: `r-${Date.now()}`,
      author: name,
      initials,
      rating,
      courtName: courtName || facility?.courts?.[0]?.courtName || 'Main Court',
      comment: comment.trim(),
      tags,
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };
    const updated = addVenueReview(facilityId, newReview);
    setReviews(updated);
    setComment('');
    setRating(5);
    setSubmittedMsg('Thanks! Your review has been published.');
    setTimeout(() => setSubmittedMsg(''), 3000);
  }

  function handleHelpful(reviewId) {
    const res = toggleReviewHelpful(facilityId, reviewId);
    setReviews(res.reviews);
    setHelpfulIds(getHelpfulIds());
  }

  if (loading) return <Loader label="Loading reviews & map..." />;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : facility?.rating || '4.8';

  const breakdown = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => Math.round(r.rating) === star).length;
    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
    return { star, count, pct };
  });

  const filteredReviews = [...reviews]
    .filter((r) => {
      if (starFilter === '5') return r.rating === 5;
      if (starFilter === '4') return r.rating === 4;
      if (starFilter === 'LOW') return r.rating <= 3;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'HIGHEST') return b.rating - a.rating;
      if (sortBy === 'LOWEST') return a.rating - b.rating;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

  return (
    <PageShell
      wide
      eyebrow={`Reviews & Map · ${facility?.city || 'Mumbai'}`}
      title={facility ? `${facility.facilityName} — Reviews` : 'Venue Reviews'}
      subtitle="Verified player feedback, rating breakdown, and turn-by-turn directions."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link to={`/user/facilities/${facilityId}`}>
            <Button size="sm">Book a court →</Button>
          </Link>
          <Link to="/user/explore">
            <Button variant="secondary" size="sm">← All venues</Button>
          </Link>
        </div>
      }
    >
      {/* Venue Summary Strip */}
      {facility && (
        <div className="animate-fade-up surface-card mb-6 flex flex-col gap-4 overflow-hidden sm:flex-row sm:items-center">
          <img
            src={getVenueImage(facility)}
            alt={facility.facilityName}
            className="h-36 w-full object-cover sm:h-28 sm:w-48"
          />
          <div className="flex-1 space-y-1.5 px-5 pb-4 sm:py-4 sm:pl-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#111814]">{facility.facilityName}</h2>
              {(facility.sports || []).map((s) => (
                <Badge key={s.sportId} tone="sage">{s.sportName}</Badge>
              ))}
            </div>
            <p className="text-xs text-[#66716b]">
              {[facility.address, facility.city, facility.state, facility.pincode].filter(Boolean).join(', ')}
            </p>
          </div>
          <div className="flex items-center gap-3 px-5 pb-5 sm:pb-0 sm:pr-6">
            <div className="rounded-2xl bg-[#eaf3ed] px-4 py-2.5 text-center">
              <p className="inline-flex items-center gap-1 text-2xl font-extrabold text-[#18422f] tabular-nums">
                <IconStar className="h-5 w-5" /> {avgRating}
              </p>
              <p className="text-[11px] font-semibold text-[#4f5d55]">{reviews.length} reviews</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Ratings Breakdown + Write Review + Review List */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* Breakdown Card */}
          <div className="animate-fade-up surface-card grid gap-6 p-6 sm:grid-cols-12">
            <div className="flex flex-col items-center justify-center sm:col-span-4 sm:border-r sm:border-[#eef2ef] sm:pr-6">
              <p className="text-5xl font-extrabold tracking-tight text-[#111814] tabular-nums">
                {avgRating}
              </p>
              <div className="mt-2 flex items-center gap-0.5 text-amber-500">
                {[1, 2, 3, 4, 5].map((s) => (
                  <span key={s} className="text-base">{s <= Math.round(Number(avgRating)) ? '★' : '☆'}</span>
                ))}
              </div>
              <p className="mt-1 text-xs text-[#66716b]">Based on {reviews.length} player reviews</p>
            </div>

            <div className="space-y-2 sm:col-span-8">
              {breakdown.map(({ star, count, pct }) => (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <span className="w-8 font-bold text-[#111814] tabular-nums">{star} ★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e8edea]">
                    <div
                      className="h-full rounded-full bg-[#18422f] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-semibold text-[#66716b] tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Write a Review Form */}
          <form onSubmit={submitReview} className="animate-fade-up surface-card space-y-4 p-6">
            <div>
              <h3 className="text-base font-extrabold text-[#111814]">Write a review</h3>
              <p className="text-xs text-[#66716b]">Share your experience to help other Mumbai players.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="cursor-pointer text-2xl transition hover:scale-115 active:scale-95"
                  aria-label={`Rate ${star} stars`}
                >
                  <span className={(hoverRating || rating) >= star ? 'text-amber-500' : 'text-[#d2dad5]'}>
                    ★
                  </span>
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-[#18422f]">{rating} / 5</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Your name"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
              />
              <select
                value={courtName}
                onChange={(e) => setCourtName(e.target.value)}
                className="rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
              >
                <option value="">Select court (optional)</option>
                {(facility?.courts || [{ courtName: 'Main Court' }]).map((c) => (
                  <option key={c.courtName} value={c.courtName}>
                    {c.courtName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {TAG_OPTIONS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-[#18422f] bg-[#eaf3ed] text-[#18422f]'
                        : 'border-[#e4e9e6] bg-white text-[#5c6862] hover:bg-[#f7faf8]'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {tag}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={3}
              required
              placeholder="How was the surface, lighting, cleanliness, and staff?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
            />

            {submittedMsg && (
              <p className="animate-pop-in text-xs font-bold text-[#18422f]">✓ {submittedMsg}</p>
            )}

            <Button type="submit" size="sm">
              Publish review
            </Button>
          </form>

          {/* Filters & Review Cards */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
              {[
                ['ALL', 'All'],
                ['5', '5★'],
                ['4', '4★'],
                ['LOW', '3★ & below'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStarFilter(val)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    starFilter === val
                      ? 'bg-[#18422f] text-white'
                      : 'text-[#5c6862] hover:text-[#111814]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-[#e4e9e6] bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-[#18422f]"
            >
              <option value="NEWEST">Newest first</option>
              <option value="HIGHEST">Highest rated</option>
              <option value="LOWEST">Lowest rated</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredReviews.length === 0 ? (
              <div className="surface-card p-8 text-center text-sm text-[#66716b]">
                No reviews match this filter yet.
              </div>
            ) : (
              filteredReviews.map((r) => {
                const isHelpful = helpfulIds.includes(r.reviewId);
                return (
                  <article key={r.reviewId} className="animate-fade-up surface-card space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#eaf3ed] text-xs font-bold text-[#18422f]">
                          {r.initials || 'PL'}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#111814]">{r.author}</p>
                          <p className="text-[11px] text-[#66716b]">
                            {r.courtName} · {formatDate(r.createdAt)}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf3ed] px-2.5 py-0.5 text-xs font-bold text-[#18422f]">
                        <IconStar className="h-3 w-3" /> {r.rating}.0
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[#3b4741]">{r.comment}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {(r.tags || []).map((t) => (
                          <span key={t} className="rounded-full bg-[#f4f7f5] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c6862]">
                            {t}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleHelpful(r.reviewId)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                          isHelpful
                            ? 'border-[#18422f] bg-[#eaf3ed] text-[#18422f]'
                            : 'border-[#e4e9e6] bg-white text-[#5c6862] hover:bg-[#f7faf8]'
                        }`}
                      >
                        Helpful ({r.helpfulCount || 0})
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Sticky Map Location & Directions */}
        <div className="min-w-0 lg:col-span-5">
          <div className="sticky top-24">
            <VenueMapCard facility={facility || {}} height="h-80" />
          </div>
        </div>
      </div>
    </PageShell>
  );
}
