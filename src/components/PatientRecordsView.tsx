import { useMemo, useState } from 'react';
import { ClipboardPlus, FileText, Search, UserPlus } from 'lucide-react';
import type { Doctor, Hospital, Patient, PatientRecord } from '../types.ts';

interface PatientRecordsViewProps {
  patients: Patient[];
  hospitals: Hospital[];
  doctors: Doctor[];
  records: PatientRecord[];
  onRefresh: () => Promise<void>;
  onNavigate: (tab: string) => void;
}

export function PatientRecordsView({
  patients,
  hospitals,
  doctors,
  records,
  onRefresh,
  onNavigate,
}: PatientRecordsViewProps) {
  const [patientId, setPatientId] = useState('');
  const [hospitalName, setHospitalName] = useState(hospitals[0]?.hospitalName || '');
  const [doctorName, setDoctorName] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [diagnosis, setDiagnosis] = useState('');
  const [treatmentDetails, setTreatmentDetails] = useState('');
  const [searchId, setSearchId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const selectedHospitalObj = useMemo(
    () => hospitals.find((h) => h.hospitalName === hospitalName) ?? null,
    [hospitals, hospitalName]
  );

  const filteredHospitalDoctors = useMemo(() => {
    if (!selectedHospitalObj) return doctors;
    return doctors.filter((d) => d.hospitalId === selectedHospitalObj.hospitalId);
  }, [doctors, selectedHospitalObj]);

  const filteredRecords = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.patientId.toLowerCase().includes(q) ||
        r.patientName.toLowerCase().includes(q) ||
        r.diagnosis.toLowerCase().includes(q)
    );
  }, [records, searchId]);

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!patientId || !hospitalName || !doctorName || !appointmentDate || !diagnosis.trim() || !treatmentDetails.trim()) {
      setFeedback({ type: 'error', text: 'Please fill in all visit record fields.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          hospitalName,
          doctorName,
          appointmentDate,
          diagnosis: diagnosis.trim(),
          treatmentDetails: treatmentDetails.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Could not save clinical record.' });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Visit record ${data.recordId} added for ${data.patientName} (${data.patientId}).`,
      });
      setDiagnosis('');
      setTreatmentDetails('');
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'Network error saving patient record.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Add Clinical Visit Record */}
      <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#1976D2] to-[#009688] text-white">
          <h2 className="text-base font-bold flex items-center gap-2">
            <ClipboardPlus className="w-5 h-5" />
            Add Patient Visit Record
          </h2>
          <p className="text-xs text-blue-100 mt-0.5">
            Maintain diagnosis and treatment history linked to registered patients
          </p>
        </div>

        {patients.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-700">Register a patient first to log visit history</p>
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1976D2] text-white hover:bg-[#1565C0] cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Register Patient
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreateRecord} className="p-6 space-y-4">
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Registered Patient ID *</label>
              <select
                required
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white font-mono focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              >
                <option value="">-- Select Patient --</option>
                {patients.map((p) => (
                  <option key={p.patientId} value={p.patientId}>
                    {p.patientId} — {p.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital Name *</label>
              <select
                required
                value={hospitalName}
                onChange={(e) => {
                  setHospitalName(e.target.value);
                  setDoctorName('');
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              >
                <option value="">-- Select Hospital --</option>
                {hospitals.map((h) => (
                  <option key={h.hospitalId} value={h.hospitalName}>
                    {h.hospitalName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor Name *</label>
              <select
                required
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              >
                <option value="">-- Select Doctor --</option>
                {filteredHospitalDoctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorName}>
                    {d.doctorName} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visit / Appointment Date *</label>
              <input
                type="date"
                required
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnosis *</label>
              <input
                type="text"
                required
                placeholder="e.g. Mild hypertension / Seasonal allergic rhinitis"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment Details *</label>
              <textarea
                rows={3}
                required
                placeholder="Prescribed medications, tests, and follow-up plan"
                value={treatmentDetails}
                onChange={(e) => setTreatmentDetails(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold bg-[#1976D2] text-white hover:bg-[#1565C0] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              {submitting ? 'Saving Record...' : 'Save Visit Record'}
            </button>
          </form>
        )}
      </div>

      {/* Patient Records Table */}
      <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Patient Visit History</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {records.length} clinical {records.length === 1 ? 'record' : 'records'} stored
              </p>
            </div>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search visit records by Patient ID, patient name, or diagnosis..."
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
            />
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {records.length === 0 ? 'No clinical visit records yet' : 'No matching visit records found'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Add a visit record to track patient diagnoses and treatments over time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRecords.map((rec) => (
              <div key={rec.recordId} className="p-5 hover:bg-[#F0F7FF]/50 transition-colors space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1976D2]">{rec.recordId}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-semibold text-slate-900">{rec.patientName}</span>
                    <span className="font-mono text-xs text-slate-500">({rec.patientId})</span>
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">{rec.appointmentDate}</span>
                </div>
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-[#009688]">{rec.hospitalName}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{rec.doctorName}</span>
                </div>
                <div className="text-sm text-slate-800">
                  <span className="font-semibold">Diagnosis:</span> {rec.diagnosis}
                </div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-700">Treatment:</span> {rec.treatmentDetails}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
