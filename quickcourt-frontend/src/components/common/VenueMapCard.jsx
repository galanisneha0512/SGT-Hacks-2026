import { useState } from 'react';
import { IconPin } from '../common/Icons.jsx';
import Button from '../common/Button.jsx';

export default function VenueMapCard({ facility = {}, height = 'h-64' }) {
  const [copied, setCopied] = useState(false);

  const fullAddress = [facility.address, facility.city, facility.state, facility.pincode]
    .filter(Boolean)
    .join(', ');
  const query =
    facility.latitude && facility.longitude
      ? `${facility.latitude},${facility.longitude}`
      : `${facility.facilityName || ''} ${fullAddress || 'Mumbai'}`.trim();

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  function copyAddress() {
    navigator.clipboard?.writeText(fullAddress || facility.facilityName || 'Mumbai').catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="surface-card overflow-hidden">
      <div className={`relative w-full overflow-hidden bg-[#eaf3ed] ${height}`}>
        <iframe
          title={`Map location for ${facility.facilityName}`}
          src={embedUrl}
          className="h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111814]">
              <IconPin className="h-4 w-4 shrink-0 text-[#18422f]" />
              <span>Location &amp; directions</span>
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#66716b]">
              {fullAddress || 'Mumbai, Maharashtra'}
            </p>
            {facility.latitude && facility.longitude && (
              <p className="mt-0.5 font-mono text-[11px] text-[#7c8781]">
                {Number(facility.latitude).toFixed(4)}° N, {Number(facility.longitude).toFixed(4)}° E
              </p>
            )}
          </div>
        </div>

        {(facility.landmarks || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {facility.landmarks.map((lm) => (
              <span
                key={lm}
                className="rounded-lg bg-[#f4f7f5] px-2.5 py-1 text-[11px] font-semibold text-[#4c5751]"
              >
                {lm}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <a href={directionsUrl} target="_blank" rel="noreferrer" className="min-w-[140px] flex-1">
            <Button size="sm" className="w-full whitespace-nowrap">
              Get directions →
            </Button>
          </a>
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="min-w-[116px] flex-1">
            <Button variant="secondary" size="sm" className="w-full whitespace-nowrap">
              Open in Maps
            </Button>
          </a>
          <Button
            variant="ghost"
            size="sm"
            onClick={copyAddress}
            className="min-w-[110px] flex-1 whitespace-nowrap"
          >
            {copied ? 'Copied ✓' : 'Copy address'}
          </Button>
        </div>
      </div>
    </div>
  );
}
