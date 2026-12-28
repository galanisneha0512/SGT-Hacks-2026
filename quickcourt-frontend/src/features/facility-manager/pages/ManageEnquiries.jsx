import PageShell from '../../../components/common/PageShell.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';

export default function ManageEnquiries() {
  return (
    <PageShell eyebrow="Owner Workspace" title="Customer Enquiries" subtitle="Respond to player questions.">
      <EmptyState
        icon="💬"
        title="Enquiries API coming soon"
        description="The database schema is ready for enquiries. Once the backend enquiry endpoints are added, messages will appear here."
      />
    </PageShell>
  );
}
