import { useMemo, useState } from 'react';
import { ArrowRight, Play, Users } from 'lucide-react';
import type { NormalQueueEntry, Patient } from '../types.ts';
import { NormalFIFOQueue } from '../dsa/structures.ts';

interface NormalQueueViewProps {
  patients: Patient[];
  waiting: NormalQueueEntry[];
  served: NormalQueueEntry[];
  onRefresh: () => Promise<void>;
}

export function NormalQueueView({ patients, waiting, served, onRefresh }: NormalQueueViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serving, setServing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fifoSnapshot = useMemo(() => {
    const queue = new NormalFIFOQueue(waiting);
    return queue.toArray();
  }, [waiting]);

  const handleSelectRegistered = (id: string) => {
    setSelectedPatientId(id);
    const p = patients.find((x) => x.patientId === id);
    if (p) {
      setWalkInName(p.fullName);
      setWalkInPhone(p.phone);
      if (!reason) setReason(p.healthProblem);
    } else {
      setWalkInName('');
      setWalkInPhone('');
    }
  };

  const handleEnqueue = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (walkInName.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Patient Name is required.' });
      return;
    }
    if (!/^[0-9+\-\s()]{7,18}$/.test(walkInPhone.trim())) {
      setFeedback({ type: 'error', text: 'Enter a valid Phone Number.' });
      return;
    }
    if (reason.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Enter the Visit Reason.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/normal-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: selectedPatientId || null,
          patientName: walkInName.trim(),
          phone: walkInPhone.trim(),
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Failed to add to waiting queue.' });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Enqueued ${data.patientName} (${data.queueId}) at the back of the FIFO waiting line.`,
      });
      setSelectedPatientId('');
      setWalkInName('');
      setWalkInPhone('');
      setReason('');
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'Network error adding to waiting queue.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDequeue = async () => {
    setFeedback(null);
    setServing(true);
    try {
      const res = await fetch('/api/normal-queue/serve', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Waiting queue is empty.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: `Served front-of-line patient via FIFO dequeue(): ${data.patientName} (${data.queueId}).`,
      });
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'Network error serving patient.' });
    } finally {
      setServing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Enqueue Form */}
      <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#009688] to-[#1976D2] text-white">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Users className="w-5 h-5" />
            Normal Waiting Queue (FIFO Enqueue)
          </h2>
          <p className="text-xs text-teal-100 mt-0.5">
            First-In, First-Out outpatient desk queue — strictly separate from Emergency triage
          </p>
        </div>

        <form onSubmit={handleEnqueue} className="p-6 space-y-4">
          {feedback && (
            <div
              role="alert"
              className={`p-3.5 rounded-lg text-sm font-medium border ${
                feedback.type === 'success'
                  ? 'bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/25'
                  : 'bg-[#FFEBEE] text-[#D32F2F] border-[#D32F2F]/25'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Registered Patient (Optional)
            </label>
            <select
              value={selectedPatientId}
              onChange={(e) => handleSelectRegistered(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#009688]"
            >
              <option value="">-- Walk-in or Select Registered Patient --</option>
              {patients.map((p) => (
                <option key={p.patientId} value={p.patientId}>
                  {p.patientId} — {p.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Karthik Raja"
              value={walkInName}
              onChange={(e) => setWalkInName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#009688]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
            <input
              type="tel"
              required
              placeholder="e.g. 9876543210"
              value={walkInPhone}
              onChange={(e) => setWalkInPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#009688]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Reason *</label>
            <input
              type="text"
              required
              placeholder="e.g. General consultation / Pharmacy pickup"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#009688]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold bg-[#009688] text-white hover:bg-[#00796B] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            {submitting ? 'Adding...' : 'Add to FIFO Queue (enqueue)'}
          </button>
        </form>
      </div>

      {/* FIFO Queue Display */}
      <div className="xl:col-span-7 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Outpatient Waiting Line ({fifoSnapshot.length} Waiting)
              </h2>
              <p className="text-xs text-slate-500">Served strictly in First-In, First-Out (FIFO) arrival order</p>
            </div>
            <button
              type="button"
              disabled={serving || fifoSnapshot.length === 0}
              onClick={handleDequeue}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-[#1976D2] text-white hover:bg-[#1565C0] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {serving ? 'Serving...' : 'Serve Next (FIFO dequeue)'}
            </button>
          </div>

          {fifoSnapshot.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">Normal waiting queue is empty</p>
              <p className="text-xs text-slate-500 mt-1">
                Add a patient to the outpatient waiting queue to test FIFO enqueue and dequeue operations.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                    <th className="py-3 px-4">FIFO Position</th>
                    <th className="py-3 px-4">Queue ID</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {fifoSnapshot.map((entry, idx) => (
                    <tr
                      key={entry.queueId}
                      className={idx === 0 ? 'bg-[#E3F2FD]/50' : 'hover:bg-slate-50 transition-colors'}
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#1976D2]">
                            Front (#1) <ArrowRight className="w-3 h-3" />
                          </span>
                        ) : (
                          `#${idx + 1}`
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#009688]">{entry.queueId}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{entry.patientName}</div>
                        {entry.patientId && (
                          <div className="font-mono text-xs text-slate-500">{entry.patientId}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">{entry.phone}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{entry.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {served.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-3.5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Recently Served Outpatients</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {served.map((s) => (
                <div key={s.queueId} className="px-6 py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-500 mr-2">{s.queueId}</span>
                    <span className="font-semibold text-slate-900">{s.patientName}</span>
                    <span className="text-xs text-slate-500 ml-2">— {s.reason}</span>
                  </div>
                  <span className="text-xs font-semibold text-[#2E7D32]">Served</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
