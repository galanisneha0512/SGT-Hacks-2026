import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import Button from '../../../components/common/Button.jsx';

export default function CommunityMatches() {
  return (
    <PageShell eyebrow="Community" title="Community Matches" subtitle="Join open games around your city.">
      <EmptyState
        icon="🏆"
        title="Open matches coming soon"
        description="Community match endpoints aren't active on the backend yet. Book a court in the meantime!"
        action={
          <Link to="/user/explore">
            <Button>Explore Venues</Button>
          </Link>
        }
      />
    </PageShell>
  );
}
