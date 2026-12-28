import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Input from '../../../components/common/Input.jsx';
import Loader from '../../../components/common/Loader.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { enquiryService } from '../../../services/enquiryService.js';
import { facilityService } from '../../facilities/facilityService.js';
import { formatDate } from '../../../utils/formatDate.js';

const STATUS_TONE = {
  OPEN: 'amber',
  RESPONDED: 'green',
  CLOSED: 'gray',
};

export default function MyEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [form, setForm] = useState({ facilityId: '', subject: '', message: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, facRes] = await Promise.all([
        enquiryService.my(),
        facilityService.list({ page: 0, size: 50 }).catch(() => ({ items: [] })),
      ]);
      setEnquiries(list || []);
      const facs = facRes?.items || [];
      setFacilities(facs);
      if (facs.length > 0 && !form.facilityId) {
        setForm((p) => ({ ...p, facilityId: String(facs[0].facilityId) }));
      }
    } catch (err) {
      setError(err.message || 'Sign in with the backend running to view your enquiries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await enquiryService.create({
        facilityId: Number(form.facilityId),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setForm((p) => ({ ...p, subject: '', message: '' }));
      setToast('Enquiry sent to the facility owner.');
      setTimeout(() => setToast(''), 3000);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to send enquiry');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageShell
      wide
      eyebrow="Support"
      title="My enquiries"
      subtitle="Ask venue owners about coaching, equipment rentals, or group bookings."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={submit} className="surface-card h-fit space-y-4 p-6 lg:col-span-5">
          <h2 className="text-base font-extrabold text-[#111814]">Send an enquiry</h2>
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#111814]">Venue</span>
            <select
              required
              value={form.facilityId}
              onChange={(e) => setForm({ ...form, facilityId: e.target.value })}
              className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
            >
              <option value="">Select venue</option>
              {facilities.map((f) => (
                <option key={f.facilityId} value={f.facilityId}>
                  {f.facilityName}
                </option>
              ))}
            </select>
          </label>
          <Input
            label="Subject"
            required
            maxLength={150}
            placeholder="e.g. Weekend tournament booking"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#111814]">Message</span>
            <textarea
              required
              rows={4}
              maxLength={2000}
              placeholder="Write your question for the owner..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
            />
          </label>
          {toast && <p className="text-xs font-bold text-[#18422f]">✓ {toast}</p>}
          {error && <p className="text-xs text-[#a33333]">{error}</p>}
          <Button type="submit" disabled={saving || !form.facilityId} className="w-full">
            {saving ? 'Sending...' : 'Send enquiry'}
          </Button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {loading ? (
            <Loader label="Loading enquiries..." />
          ) : enquiries.length === 0 ? (
            <EmptyState
              title="No enquiries yet"
              description="Messages you send to venue owners and their replies will appear here."
            />
          ) : (
            enquiries.map((q) => (
              <div key={q.enquiryId} className="surface-card space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#111814]">{q.subject}</h3>
                    <p className="text-xs text-[#66716b]">
                      {q.facilityName} · {formatDate(q.createdAt)}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[q.enquiryStatus] || 'gray'} dot>
                    {q.enquiryStatus}
                  </Badge>
                </div>
                <p className="text-sm text-[#4f5b55]">{q.message}</p>
                {q.ownerResponse && (
                  <div className="rounded-xl bg-[#eaf3ed] p-3.5 text-xs text-[#18422f]">
                    <p className="font-bold">Owner response:</p>
                    <p className="mt-1 text-[#111814]">{q.ownerResponse}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </PageShell>
  );
}
