import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import { SAMPLE_MATCHES } from '../../../utils/showcaseData.js';

export default function MyMatches() {
  const [matches] = useState(SAMPLE_MATCHES);

  return (
    <PageShell
      wide
      title="My matches"
      subtitle="Games you've hosted or joined."
      actions={
        <Link to="/user/community">
          <Button>Browse open matches →</Button>
        </Link>
      }
    >
      <div className="grid gap-5 lg:grid-cols-2">
        {matches.map((m) => {
          const pct = Math.round((m.joined / m.maxPlayers) * 100);
          return (
            <div key={m.id} className="surface-card p-6 space-y-3">
              <Badge tone="sage">{m.sport}</Badge>
              <h3 className="text-lg font-extrabold text-[#111814]">{m.title}</h3>
              <p className="text-xs text-[#66716b]">
                {m.venue} · {m.dateLabel}
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8edea]">
                <div className="h-full rounded-full bg-[#18422f]" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#5c6862]">{m.joined}/{m.maxPlayers} players</span>
                <span className="font-bold text-[#18422f]">₹{m.pricePerPlayer} / player</span>
              </div>
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}
