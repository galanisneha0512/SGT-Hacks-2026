import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import Button from '../../../components/common/Button.jsx';

export default function MyMatches() {
  return (
    <PageShell eyebrow="Community" title="My Matches" subtitle="Matches you've hosted or joined.">
      <EmptyState
        icon="🎯"
        title="No matches yet"
        description="Community match hosting will appear here once the matches REST API is added."
        action={
          <Link to="/user/bookings">
            <Button variant="secondary">View My Bookings</Button>
          </Link>
        }
      />
    </PageShell>
  );
}
