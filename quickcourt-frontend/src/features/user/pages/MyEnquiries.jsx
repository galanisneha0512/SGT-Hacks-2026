import PageShell from '../../../components/common/PageShell.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';

export default function MyEnquiries() {
  return (
    <PageShell eyebrow="Support" title="My Enquiries" subtitle="Track questions sent to venue owners.">
      <EmptyState
        icon="💬"
        title="Enquiries coming soon"
        description="The database schema supports venue enquiries. Once the backend enquiry endpoints are added, your threads will appear here."
      />
    </PageShell>
  );
}
