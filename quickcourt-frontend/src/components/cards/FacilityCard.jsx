import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IconHeart, IconPin, IconStar } from '../common/Icons.jsx';
import { getVenueBadge, getVenueImage } from '../../utils/showcaseData.js';
import { getFavorites, toggleFavorite } from '../../utils/clientStore.js';

export default function FacilityCard({ facility = {}, index = 0, layout = 'grid' }) {
  const navigate = useNavigate();
  const id = String(facility.facilityId);
  const sports = facility.sports || [];
  const primarySport = sports[0]?.sportName || 'Multi-sport';
  const imgSrc = facility.coverImageUrl || getVenueImage(facility);
  const badgeText = getVenueBadge(facility, index);
  const hasLiveRating =
    facility.averageRating != null && Number(facility.averageRating) > 0;
  const rating = hasLiveRating
    ? Number(facility.averageRating).toFixed(1)
    : facility.rating || (4.7 + ((Number(id.replace(/\D/g, '')) || index) % 3) * 0.1).toFixed(1);
  const reviewCount = facility.reviewCount != null ? Number(facility.reviewCount) : null;
  const price =
    facility.startingPrice != null && Number(facility.startingPrice) > 0
      ? Number(facility.startingPrice)
      : facility.pricePerHour || 450 + ((Number(id.replace(/\D/g, '')) || index) % 3) * 200;
  const targetUrl = `/user/facilities/${id}`;

  const [saved, setSaved] = useState(() => getFavorites().includes(id));
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(getFavorites().includes(id));
    window.addEventListener('qc:favorites', sync);
    return () => window.removeEventListener('qc:favorites', sync);
  }, [id]);

  function openVenue() {
    navigate(targetUrl);
  }

  function onCardKeyDown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openVenue();
    }
  }

  function onToggleFavorite(e) {
    e.preventDefault();
    e.stopPropagation();
    const next = toggleFavorite(id);
    setSaved(next);
    setAnimating(true);
    setTimeout(() => setAnimating(false), 400);
  }

  if (layout === 'list') {
    return (
      <article
        role="link"
        tabIndex={0}
        onClick={openVenue}
        onKeyDown={onCardKeyDown}
        className="play-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e4e9e6] bg-white sm:flex-row"
      >
        <div className="relative block h-48 w-full shrink-0 overflow-hidden bg-[#eaf3ed] sm:h-auto sm:w-64">
          <img
            src={imgSrc}
            alt={facility.facilityName}
            onError={(e) => {
              e.currentTarget.src = getVenueImage(facility);
            }}
            className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.07]"
          />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#111814] shadow-xs backdrop-blur-xs">
            {badgeText}
          </span>
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={saved ? 'Remove from favorites' : 'Save venue'}
            className={`absolute right-3 top-3 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/95 shadow-xs backdrop-blur-xs transition hover:scale-110 ${
              saved ? 'text-rose-500' : 'text-[#4a5650]'
            } ${animating ? 'animate-heart-bounce' : ''}`}
          >
            <IconHeart className="h-4 w-4" filled={saved} />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-[#111814] transition group-hover:text-[#18422f]">
                {facility.facilityName}
              </h3>
              <Link
                to={`${targetUrl}/reviews`}
                onClick={(e) => e.stopPropagation()}
                title="View reviews & map"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eaf3ed] px-2.5 py-0.5 text-xs font-bold text-[#18422f] tabular-nums transition hover:bg-[#dceade]"
              >
                <IconStar className="h-3 w-3" /> {rating}
                {reviewCount > 0 && <span className="font-normal text-[#5c6862]">({reviewCount})</span>}
              </Link>
            </div>
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#66716b]">
              <IconPin className="h-3.5 w-3.5" />
              {[facility.address, facility.city].filter(Boolean).join(', ') || 'Mumbai'}
              {facility.distanceKm != null && (
                <span className="ml-1.5 rounded-full bg-[#eaf3ed] px-2 py-0.5 text-[10px] font-bold text-[#18422f] tabular-nums">
                  {Number(facility.distanceKm).toFixed(1)} km
                </span>
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(sports.length > 0 ? sports.slice(0, 3) : [{ sportId: 'p', sportName: primarySport }]).map((s) => (
                <span
                  key={s.sportId}
                  className="rounded-full bg-[#eaf3ed] px-2.5 py-0.5 text-xs font-semibold text-[#18422f]"
                >
                  {s.sportName}
                </span>
              ))}
              {facility.environment && (
                <span className="rounded-full bg-[#f4f7f5] px-2.5 py-0.5 text-xs font-medium text-[#5c6862]">
                  {facility.environment === 'INDOOR' ? 'Indoor' : 'Outdoor'}
                </span>
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#eef2ef] pt-3.5">
            <p className="text-sm font-bold text-[#111814] tabular-nums">
              ₹{price} <span className="font-normal text-[#66716b]">/ hour</span>
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#18422f] px-4 py-2 text-xs font-bold text-white transition group-hover:bg-[#133626]">
              <span>Book / Details</span>
              <span className="arrow-slide inline-block">→</span>
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={openVenue}
      onKeyDown={onCardKeyDown}
      className="play-card group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e4e9e6] bg-white"
    >
      <div className="relative block h-[176px] overflow-hidden bg-[#eaf3ed]">
        <img
          src={imgSrc}
          alt={facility.facilityName || 'Sports venue'}
          onError={(e) => {
            e.currentTarget.src = getVenueImage(facility);
          }}
          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.07]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#111814] shadow-xs backdrop-blur-xs">
          {badgeText}
        </span>
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={saved ? 'Remove from favorites' : 'Save venue'}
          className={`absolute right-3 top-3 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/95 shadow-xs backdrop-blur-xs transition hover:scale-110 ${
            saved ? 'text-rose-500' : 'text-[#4a5650]'
          } ${animating ? 'animate-heart-bounce' : ''}`}
        >
          <IconHeart className="h-4 w-4" filled={saved} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 truncate text-[15px] font-bold text-[#111814] transition group-hover:text-[#18422f]">
            {facility.facilityName || 'Sports venue'}
          </h3>
          <Link
            to={`${targetUrl}/reviews`}
            onClick={(e) => e.stopPropagation()}
            title="View reviews & map"
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-bold text-[#18422f] tabular-nums transition hover:bg-[#eaf3ed]"
          >
            <IconStar className="h-3.5 w-3.5" /> {rating}
            {reviewCount > 0 && <span className="font-normal text-[#66716b]">({reviewCount})</span>}
          </Link>
        </div>

        <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#66716b]">
          <IconPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{facility.city || 'Mumbai'}</span>
          {facility.distanceKm != null && (
            <span className="ml-auto shrink-0 rounded-full bg-[#eaf3ed] px-2 py-0.5 text-[10px] font-bold text-[#18422f] tabular-nums">
              {Number(facility.distanceKm).toFixed(1)} km
            </span>
          )}
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#eaf3ed] px-2.5 py-0.5 text-[11px] font-semibold text-[#18422f]">
            {primarySport}
          </span>
          {facility.environment && (
            <span className="rounded-full bg-[#f4f7f5] px-2.5 py-0.5 text-[11px] font-medium text-[#5c6862]">
              {facility.environment === 'INDOOR' ? 'Indoor' : 'Outdoor'}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#eef2ef] pt-3.5">
          <p className="text-sm font-bold text-[#111814] tabular-nums">
            ₹{price} <span className="font-normal text-[#66716b]">/ hour</span>
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#18422f] group-hover:underline">
            <span>Details</span>
            <span className="arrow-slide inline-block">→</span>
          </span>
        </div>
      </div>
    </article>
  );
}
