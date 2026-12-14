import { useMemo, useState } from 'react';
import { Edit3, Search, Trash2, UserPlus, X } from 'lucide-react';
import type { Patient } from '../types.ts';
import { CustomHashMap, binarySearchByKey, mergeSort } from '../dsa/structures.ts';

interface PatientsViewProps {
  patients: Patient[];
  onRefresh: () => Promise<void>;
  onBookForPatient: (patientId: string) => void;
}

interface PatientFormState {
  fullName: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  healthProblem: string;
}

const emptyForm: PatientFormState = {
  fullName: '',
  age: '',
  gender: 'Male',
  phone: '',
  email: '',
  address: '',
  healthProblem: '',
};

export function PatientsView({ patients, onRefresh, onBookForPatient }: PatientsViewProps) {
  const [form, setForm] = useState<PatientFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchId, setSearchId] = useState('');
  const [exactMatch, setExactMatch] = useState<Patient | null>(null);
  const [sortBy, setSortBy] = useState<'recent' | 'id' | 'name' | 'age'>('recent');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Practical DSA: HashMap for O(1) Patient ID lookup + MergeSort + Binary Search
  const { patientMap, sortedPatients } = useMemo(() => {
    const map = new CustomHashMap<Patient>(64);
    for (const p of patients) {
      map.put(p.patientId, p);
    }

    let sorted = [...patients];
    if (sortBy === 'id') {
      sorted = mergeSort(patients, (a, b) => a.patientId.localeCompare(b.patientId));
    } else if (sortBy === 'name') {
      sorted = mergeSort(patients, (a, b) => a.fullName.localeCompare(b.fullName));
    } else if (sortBy === 'age') {
      sorted = mergeSort(patients, (a, b) => a.age - b.age);
    }

    return { patientMap: map, sortedPatients: sorted };
  }, [patients, sortBy]);

  const filteredPatients = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    if (!q) return sortedPatients;
    return sortedPatients.filter(
      (p) =>
        p.patientId.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
    );
  }, [sortedPatients, searchId]);

  const handleHashMapLookup = () => {
    const query = searchId.trim();
    if (!query) {
      setExactMatch(null);
      return;
    }
    const viaHashMap = patientMap.get(query);
    if (viaHashMap) {
      setExactMatch(viaHashMap);
      setFeedback({ type: 'success', text: `Found ${viaHashMap.patientId} (${viaHashMap.fullName}) via O(1) HashMap lookup.` });
      return;
    }
    const idSorted = mergeSort(patients, (a, b) => a.patientId.localeCompare(b.patientId));
    const viaBinary = binarySearchByKey(idSorted, query, (p) => p.patientId);
    if (viaBinary) {
      setExactMatch(viaBinary);
      setFeedback({ type: 'success', text: `Found ${viaBinary.patientId} via Binary Search.` });
    } else {
      setExactMatch(null);
      setFeedback({ type: 'error', text: `No patient found with ID "${query}".` });
    }
  };

  const validateForm = (): string | null => {
    if (form.fullName.trim().length < 2) return 'Full Name must be at least 2 characters.';
    const ageNum = Number(form.age);
    if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 130) return 'Age must be between 1 and 130.';
    if (!/^[0-9+\-\s()]{7,18}$/.test(form.phone.trim())) return 'Enter a valid 7–18 digit Phone Number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Enter a valid Email Address.';
    if (form.address.trim().length < 4) return 'Address must be at least 4 characters.';
    if (form.healthProblem.trim().length < 2) return 'Please describe the Health Problem.';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const err = validateForm();
    if (err) {
      setFeedback({ type: 'error', text: err });
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = editingId ? `/api/patients/${encodeURIComponent(editingId)}` : '/api/patients';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          age: Number(form.age),
          gender: form.gender,
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          healthProblem: form.healthProblem.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Operation failed.' });
        return;
      }

      setFeedback({
        type: 'success',
        text: editingId
          ? `Patient ${data.patientId} (${data.fullName}) updated successfully.`
          : `Patient registered with ID ${data.patientId} (${data.fullName}).`,
      });
      setForm(emptyForm);
      setEditingId(null);
      setExactMatch(null);
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving patient.' });
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (patient: Patient) => {
    setEditingId(patient.patientId);
    setForm({
      fullName: patient.fullName,
      age: String(patient.age),
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      healthProblem: patient.healthProblem,
    });
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (patientId: string) => {
    try {
      const res = await fetch(`/api/patients/${encodeURIComponent(patientId)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Delete failed.' });
        return;
      }
      setDeleteConfirmId(null);
      if (editingId === patientId) {
        setEditingId(null);
        setForm(emptyForm);
      }
      if (exactMatch?.patientId === patientId) setExactMatch(null);
      setFeedback({ type: 'success', text: `Patient ${patientId} deleted permanently.` });
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'Failed to delete patient.' });
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Registration / Update Form */}
      <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#1976D2] to-[#009688] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">
              {editingId ? `Update Patient · ${editingId}` : 'New Patient Registration'}
            </h2>
            <p className="text-xs text-blue-100 mt-0.5">
              {editingId ? 'Modify patient record in database' : 'Patient ID is generated automatically upon registration'}
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
                setFeedback(null);
              }}
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
              aria-label="Cancel edit"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Patient ID (Auto-Generated)
              </label>
              <input
                type="text"
                readOnly
                value={editingId ?? 'Auto-assigned (PAT-1001+)'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 font-mono text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Aarav Sharma"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2] focus:border-[#1976D2]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age *</label>
              <input
                type="number"
                required
                min={1}
                max={130}
                placeholder="e.g. 32"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' | 'Other' })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                placeholder="e.g. 9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                placeholder="e.g. patient@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
              <input
                type="text"
                required
                placeholder="Street, City, State"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Health Problem / Symptoms *</label>
              <textarea
                rows={2}
                required
                placeholder="Describe primary health concern or symptoms"
                value={form.healthProblem}
                onChange={(e) => setForm({ ...form, healthProblem: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#1976D2] text-white hover:bg-[#1565C0] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Saving...' : editingId ? 'Save Updated Patient' : 'Register Patient'}
          </button>
        </form>
      </div>

      {/* Registered Patients Directory + Search & Sort */}
      <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Registered Patients Directory</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {patients.length} registered {patients.length === 1 ? 'patient' : 'patients'} · HashMap & MergeSort active
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">Sort:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recent' | 'id' | 'name' | 'age')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
              >
                <option value="recent">Newest First</option>
                <option value="id">MergeSort · Patient ID</option>
                <option value="name">MergeSort · Full Name</option>
                <option value="age">MergeSort · Age</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Patient ID (e.g. PAT-1001), name, or phone..."
                value={searchId}
                onChange={(e) => {
                  setSearchId(e.target.value);
                  if (!e.target.value.trim()) setExactMatch(null);
                }}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>
            <button
              type="button"
              onClick={handleHashMapLookup}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#009688] text-white hover:bg-[#00796B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find by ID (HashMap)
            </button>
          </div>

          {exactMatch && (
            <div className="p-3.5 rounded-lg bg-[#E3F2FD] border border-[#1976D2]/25 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-800 space-y-0.5">
                <div className="font-bold text-[#1976D2] font-mono">
                  {exactMatch.patientId} · {exactMatch.fullName}
                </div>
                <div>
                  {exactMatch.age} yrs · {exactMatch.gender} · {exactMatch.phone} · {exactMatch.email}
                </div>
                <div className="text-slate-600">Concern: {exactMatch.healthProblem}</div>
              </div>
              <button
                type="button"
                onClick={() => onBookForPatient(exactMatch.patientId)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1976D2] text-white hover:bg-[#1565C0] whitespace-nowrap cursor-pointer"
              >
                Book Appointment
              </button>
            </div>
          )}
        </div>

        {filteredPatients.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {patients.length === 0 ? 'No registered patients yet' : 'No matching patients found'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {patients.length === 0
                ? 'Use the registration form to add a patient. Only registered patients can book appointments.'
                : 'Try clearing the search query or verifying the Patient ID.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                  <th className="py-3 px-4">Patient ID</th>
                  <th className="py-3 px-4">Patient Details</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Health Problem</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPatients.map((p) => (
                  <tr key={p.patientId} className="hover:bg-[#F0F7FF]/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-[#1976D2] tabular-nums whitespace-nowrap">
                      {p.patientId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{p.fullName}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {p.age} yrs · {p.gender}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-slate-800">{p.phone}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[160px]">{p.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 max-w-[180px]">
                      <div className="line-clamp-2">{p.healthProblem}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {deleteConfirmId === p.patientId ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(p.patientId)}
                            className="px-2.5 py-1 rounded text-xs font-semibold bg-[#D32F2F] text-white hover:bg-[#B71C1C] cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-1 rounded text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onBookForPatient(p.patientId)}
                            className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#E3F2FD] text-[#1976D2] hover:bg-[#1976D2] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Book
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#1976D2] transition-colors cursor-pointer"
                            aria-label={`Edit ${p.fullName}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(p.patientId)}
                            className="p-1.5 rounded-md text-slate-600 hover:bg-[#FFEBEE] hover:text-[#D32F2F] transition-colors cursor-pointer"
                            aria-label={`Delete ${p.fullName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
