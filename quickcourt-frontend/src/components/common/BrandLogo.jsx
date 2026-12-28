import { Link } from 'react-router-dom';

export default function BrandLogo({ to = '/user', size = 'md', light = false }) {
  const boxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const textSize = size === 'sm' ? 'text-base' : 'text-[1.22rem]';

  return (
    <Link to={to} className="qc-logo group inline-flex shrink-0 items-center gap-2 whitespace-nowrap select-none sm:gap-2.5">
      <span
        className={`qc-logo-tile relative grid place-items-center overflow-hidden ${boxSize} ${
          light ? 'bg-[#dceade] text-[#143625]' : 'bg-[#18422f] text-white'
        } shadow-xs`}
      >
        <span className="qc-logo-sheen pointer-events-none absolute inset-0" />
        <svg
          className={`${iconSize} relative z-10 qc-logo-icon`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <line x1="12" y1="4" x2="12" y2="20" className="qc-logo-line" />
          <line x1="3" y1="12" x2="21" y2="12" className="qc-logo-line" />
          <rect x="3" y="8" width="4" height="8" />
          <rect x="17" y="8" width="4" height="8" />
        </svg>
      </span>
      <span
        className={`${textSize} font-extrabold tracking-tight transition-colors ${
          light ? 'text-white' : 'text-[#111814]'
        }`}
      >
        Quick<span className={light ? 'text-[#cde2d6]' : 'text-[#18422f]'}>Court</span>
        <span className="qc-logo-dot inline-block text-[#2a8c5d]">.</span>
      </span>
    </Link>
  );
}
