import { useMemo, useState } from 'react';
import { ArrowRight, Play, Siren } from 'lucide-react';
import type { EmergencyPatient, EmergencyPriority } from '../types.ts';
import { EmergencyMinHeap } from '../dsa/structures.ts';
import { PriorityBadge } from './StatusBadge.tsx';

interface EmergencyQueueViewProps {
  waiting: EmergencyPatient[];
  served: EmergencyPatient[];
  onRefresh: () => Promise<void>;
}

export function EmergencyQueueView({ waiting, served, onRefresh }: EmergencyQueueViewProps) {
  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [phone, setPhone] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [priority, setPriority] = useState<EmergencyPriority>('Critical');
  const [submitting, setSubmitting] = useState(false);
  const [serving, setServing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Build real Binary Min-Heap instance on client for live Heap Array & Priority Order display
  const { heapArray, priorityOrder } = useMemo(() => {
    const heap = new EmergencyMinHeap(waiting);
    return {
      heapArray: heap.getHeapArray(),
      priorityOrder: heap.getPriorityOrder(),
    };
  }, [waiting]);

  const handleInsert = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (patientName.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Patient Name must be at least 2 characters.' });
      return;
    }
    const ageNum = Number(age);
    if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 130) {
      setFeedback({ type: 'error', text: 'Age must be between 1 and 130.' });
      return;
    }
    if (!/^[0-9+\-\s()]{7,18}$/.test(phone.trim())) {
      setFeedback({ type: 'error', text: 'Enter a valid 7–18 digit Phone Number.' });
      return;
    }
    if (symptoms.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Describe the emergency symptoms.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: patientName.trim(),
          age: ageNum,
          gender,
          phone: phone.trim(),
          symptoms: symptoms.trim(),
          priority,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Failed to insert into emergency heap.' });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Inserted ${data.patientName} (${data.emergencyId}) with ${data.priority} priority into the Binary Min-Heap.`,
      });
      setPatientName('');
      setAge('');
      setPhone('');
      setSymptoms('');
      setPriority('Critical');
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'Network error adding emergency patient.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleServeNext = async () => {
    setFeedback(null);
    setServing(true);
    try {
      const res = await fetch('/api/emergency/serve', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'No emergency patients waiting.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: `Served highest-priority patient via extractMin(): ${data.patientName} (${data.priority} · ${data.emergencyId}).`,
      });
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'Network error serving emergency patient.' });
    } finally {
      setServing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Emergency Intake Form */}
      <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#D32F2F] to-[#E65100] text-white">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Siren className="w-5 h-5" />
            Emergency Intake (Min-Heap Insert)
          </h2>
          <p className="text-xs text-red-100 mt-0.5">
            Priority order: Critical (1) &gt; High (2) &gt; Medium (3) &gt; Low (4)
          </p>
        </div>

        <form onSubmit={handleInsert} className="p-6 space-y-4">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Latha Menon"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D32F2F]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age *</label>
              <input
                type="number"
                required
                min={1}
                max={130}
                placeholder="e.g. 58"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D32F2F]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D32F2F]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact Phone *</label>
            <input
              type="tel"
              required
              placeholder="e.g. 9876509876"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D32F2F]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority Level *</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Critical', 'High', 'Medium', 'Low'] as EmergencyPriority[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setPriority(lvl)}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                    priority === lvl
                      ? lvl === 'Critical'
                        ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                        : lvl === 'High'
                        ? 'bg-[#E65100] text-white border-[#E65100]'
                        : lvl === 'Medium'
                        ? 'bg-[#F9A825] text-slate-950 border-[#F9A825]'
                        : 'bg-[#009688] text-white border-[#009688]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Symptoms / Trauma Description *</label>
            <textarea
              rows={2}
              required
              placeholder="e.g. Acute chest pain and shortness of breath"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D32F2F]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold bg-[#D32F2F] text-white hover:bg-[#B71C1C] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Siren className="w-4 h-4" />
            {submitting ? 'Heapifying...' : 'Insert into Priority Heap'}
          </button>
        </form>
      </div>

      {/* Priority Queue + Min-Heap Visualization */}
      <div className="xl:col-span-7 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Emergency Priority Queue ({priorityOrder.length} Waiting)
              </h2>
              <p className="text-xs text-slate-500">
                Binary Min-Heap automatically orders Critical patients at index 0 (root)
              </p>
            </div>
            <button
              type="button"
              disabled={serving || priorityOrder.length === 0}
              onClick={handleServeNext}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {serving ? 'Serving...' : 'Serve Highest Priority (extractMin)'}
            </button>
          </div>

          {priorityOrder.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">Emergency priority heap is currently empty</p>
              <p className="text-xs text-slate-500 mt-1">
                Register an emergency patient on the left to observe heapifyUp & priority extraction.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Symptoms</th>
                    <th className="py-3 px-4">Arrival #</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {priorityOrder.map((item, idx) => (
                    <tr
                      key={item.emergencyId}
                      className={idx === 0 ? 'bg-[#FFEBEE]/45' : 'hover:bg-slate-50 transition-colors'}
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold text-slate-700 tabular-nums whitespace-nowrap">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#D32F2F]">
                            #1 Next <ArrowRight className="w-3 h-3" />
                          </span>
                        ) : (
                          `#${idx + 1}`
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <PriorityBadge priority={item.priority} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.patientName}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {item.emergencyId} · {item.age} yrs · {item.gender}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 max-w-[200px]">{item.symptoms}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                        #{item.arrivalOrder}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Binary Min-Heap Memory Array Representation */}
        {heapArray.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Binary Min-Heap Array Structure</h3>
              <p className="text-xs text-slate-500">
                Parent index = floor((i - 1) / 2) · Left child = 2i + 1 · Right child = 2i + 2
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {heapArray.map((node, index) => (
                <div
                  key={node.emergencyId}
                  className={`px-3 py-2 rounded-lg border text-xs ${
                    index === 0
                      ? 'bg-[#FFEBEE] border-[#D32F2F] text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="font-mono text-[11px] text-slate-500">heap[{index}] · P{node.priorityLevel}</div>
                  <div className="font-bold mt-0.5">{node.patientName}</div>
                  <div className="text-[11px] text-slate-600">{node.priority}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recently Served Emergency Patients */}
        {served.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-3.5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Served Emergency Cases</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {served.map((s) => (
                <div key={s.emergencyId} className="px-6 py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-500 mr-2">{s.emergencyId}</span>
                    <span className="font-semibold text-slate-900">{s.patientName}</span>
                    <span className="text-xs text-slate-500 ml-2">— {s.symptoms}</span>
                  </div>
                  <PriorityBadge priority={s.priority} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
