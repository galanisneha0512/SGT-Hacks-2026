import { Link } from 'react-router-dom';
import Badge from '../common/Badge.jsx';
import { FACILITY_STATUS_TONE } from '../../utils/constants.js';

const SPORT_EMOJI = {
  badminton: '🏸',
  football: '⚽',
  cricket: '🏏',
  tennis: '🎾',
  'table tennis': '🏓',
  pickleball: '🏓',
  basketball: '🏀',
};

function getFacilityEmoji(sports = []) {
  const first = (sports[0]?.sportName || '').toLowerCase();
  const match = Object.keys(SPORT_EMOJI).find((k) => first.includes(k));
  return match ? SPORT_EMOJI[match] : '🏟️';
}

export default function FacilityCard({ facility = {} }) {
  const id = facility.facilityId;
  const sports = facility.sports || [];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-slate-900/5">
      <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-emerald-500/10 via-brand-50 to-sky-500/10">
        <span className="text-5xl transition duration-200 group-hover:scale-110">
          {getFacilityEmoji(sports)}
        </span>
        <div className="absolute right-3 top-3">
          <Badge tone={FACILITY_STATUS_TONE[facility.approvalStatus] || 'green'} dot>
            {facility.approvalStatus || 'APPROVED'}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-700 transition">
          {facility.facilityName || 'Sports facility'}
        </h3>
        <p className="mt-1 text-xs text-slate-500 line-clamp-2">
          {[facility.address, facility.city, facility.state].filter(Boolean).join(', ')}
        </p>

        {sports.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {sports.slice(0, 4).map((sport) => (
              <Badge key={sport.sportId} tone="gray">
                {sport.sportName}
              </Badge>
            ))}
            {sports.length > 4 && <Badge tone="gray">+{sports.length - 4}</Badge>}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 mt-4">
          <span className="text-xs font-medium text-slate-400">
            {facility.city || 'View slots'}
          </span>
          <Link
            to={`/user/facilities/${id}`}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            View &amp; Book →
          </Link>
        </div>
      </div>
    </article>
  );
}
