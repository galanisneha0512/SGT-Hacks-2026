import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import Button from '../../../components/common/Button.jsx';

export default function FindPlayers() {
  return (
    <PageShell eyebrow="Community" title="Find Players" subtitle="Connect with players at your skill level.">
      <EmptyState
        icon="🤝"
        title="Player matching coming soon"
        description="The database schema is already prepared for community matches. Once backend match APIs are live, you can discover teammates here."
        action={
          <Link to="/user/explore">
            <Button>Explore Venues</Button>
          </Link>
        }
      />
    </PageShell>
  );
}
