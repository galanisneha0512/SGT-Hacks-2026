import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { managerService } from '../managerService.js';
import { formatDate } from '../../../utils/formatDate.js';

const STATUS_TONE = {
  OPEN: 'amber',
  RESPONDED: 'green',
  CLOSED: 'gray',
};

export default function ManageEnquiries() {
  const [items, setItems] = useState([]);
  const [replies, setReplies] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await managerService.enquiries();
      setItems(res || []);
    } catch (err) {
      setError(err.message || 'Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function sendReply(enquiryId, close = false) {
    const text = (replies[enquiryId] || '').trim();
    if (!text) {
      setError('Enter a response message before sending.');
      return;
    }
    setBusyId(enquiryId);
    setError('');
    try {
      await managerService.respondEnquiry(enquiryId, { ownerResponse: text, close });
      setReplies((p) => ({ ...p, [enquiryId]: '' }));
      await load();
    } catch (err) {
      setError(err.message || 'Failed to send response');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PageShell
      wide
      eyebrow="Owner Workspace"
      title="Customer enquiries"
      subtitle="Respond to player questions sent to your facilities."
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-[#fceeee] px-4 py-3 text-sm text-[#a33333]">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading enquiries..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="No enquiries yet"
          description="Questions from players regarding your venues will show up here."
        />
      ) : (
        <div className="space-y-4">
          {items.map((q) => (
            <div key={q.enquiryId} className="surface-card space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#111814]">{q.subject}</h3>
                  <p className="text-xs text-[#66716b]">
                    From <strong>{q.userName}</strong> · {q.facilityName} · {formatDate(q.createdAt)}
                  </p>
                </div>
                <Badge tone={STATUS_TONE[q.enquiryStatus] || 'gray'} dot>
                  {q.enquiryStatus}
                </Badge>
              </div>
              <p className="text-sm text-[#4f5b55]">{q.message}</p>

              {q.ownerResponse && (
                <div className="rounded-xl bg-[#eaf3ed] p-3.5 text-xs">
                  <p className="font-bold text-[#18422f]">Your response:</p>
                  <p className="mt-1 text-[#111814]">{q.ownerResponse}</p>
                </div>
              )}

              {q.enquiryStatus !== 'CLOSED' && (
                <div className="space-y-2 border-t border-[#eef2ef] pt-3">
                  <textarea
                    rows={2}
                    placeholder="Write your reply..."
                    value={replies[q.enquiryId] || ''}
                    onChange={(e) => setReplies((p) => ({ ...p, [q.enquiryId]: e.target.value }))}
                    className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#18422f]"
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === q.enquiryId}
                      onClick={() => sendReply(q.enquiryId, true)}
                    >
                      Reply &amp; close
                    </Button>
                    <Button
                      size="sm"
                      disabled={busyId === q.enquiryId}
                      onClick={() => sendReply(q.enquiryId, false)}
                    >
                      Send reply
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
