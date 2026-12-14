import { useMemo, useState } from 'react';
import { CalendarCheck, Check, Search, XCircle } from 'lucide-react';
import type { Appointment, AppointmentStatus, Doctor, Hospital } from '../types.ts';
import { mergeSort } from '../dsa/structures.ts';
import { AppointmentStatusBadge } from './StatusBadge.tsx';

interface AppointmentsViewProps {
  appointments: Appointment[];
  hospitals: Hospital[];
  doctors: Doctor[];
  onRefresh: () => Promise<void>;
  onNavigateToBook: () => void;
}

export function AppointmentsView({
  appointments,
  hospitals,
  doctors,
  onRefresh,
  onNavigateToBook,
}: AppointmentsViewProps) {
  const [searchPatientId, setSearchPatientId] = useState('');
  const [filterHospitalId, setFilterHospitalId] = useState('');
  const [filterDoctorId, setFilterDoctorId] = useState('');
  const [sortField, setSortField] = useState<'date' | 'patient' | 'status'>('date');
  const [bannerMsg, setBannerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const doctorsForFilter = useMemo(() => {
    if (!filterHospitalId) return doctors;
    return doctors.filter((d) => String(d.hospitalId) === filterHospitalId);
  }, [doctors, filterHospitalId]);

  const filteredAndSorted = useMemo(() => {
    const q = searchPatientId.trim().toLowerCase();
    const filtered = appointments.filter((a) => {
      if (q && !a.patientId.toLowerCase().includes(q) && !a.patientName.toLowerCase().includes(q)) {
        return false;
      }
      if (filterHospitalId && String(a.hospitalId) !== filterHospitalId) return false;
      if (filterDoctorId && a.doctorId !== filterDoctorId) return false;
      return true;
    });

    if (sortField === 'patient') {
      return mergeSort(filtered, (a, b) => a.patientId.localeCompare(b.patientId));
    }
    if (sortField === 'status') {
      return mergeSort(filtered, (a, b) => a.appointmentStatus.localeCompare(b.appointmentStatus));
    }
    return mergeSort(filtered, (a, b) => {
      const dateCmp = a.appointmentDate.localeCompare(b.appointmentDate);
      if (dateCmp !== 0) return dateCmp;
      return a.appointmentTime.localeCompare(b.appointmentTime);
    });
  }, [appointments, searchPatientId, filterHospitalId, filterDoctorId, sortField]);

  const updateStatus = async (appointmentId: string, status: AppointmentStatus) => {
    setBannerMsg(null);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(appointmentId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerMsg({ type: 'error', text: data.error || 'Could not update status.' });
        return;
      }
      setBannerMsg({
        type: 'success',
        text:
          status === 'Cancelled'
            ? `Appointment ${appointmentId} cancelled — time slot ${data.appointmentTime} on ${data.appointmentDate} is now released.`
            : `Appointment ${appointmentId} marked as ${status}.`,
      });
      await onRefresh();
    } catch {
      setBannerMsg({ type: 'error', text: 'Failed to update appointment status.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#1976D2] to-[#009688] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Appointment Management</h2>
            <p className="text-xs text-blue-100 mt-0.5">
              Search by Patient ID, filter by hospital or doctor, and cancel to release time slots immediately
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToBook}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-white text-[#1976D2] hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            New Appointment
          </button>
        </div>

        <div className="p-6 space-y-4">
          {bannerMsg && (
            <div
              role="alert"
              className={`p-3.5 rounded-lg text-sm font-medium border ${
                bannerMsg.type === 'success'
                  ? 'bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/25'
                  : 'bg-[#FFEBEE] text-[#D32F2F] border-[#D32F2F]/25'
              }`}
            >
              {bannerMsg.text}
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Patient ID or name..."
                value={searchPatientId}
                onChange={(e) => setSearchPatientId(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              />
            </div>

            <select
              value={filterHospitalId}
              onChange={(e) => {
                setFilterHospitalId(e.target.value);
                setFilterDoctorId('');
              }}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
            >
              <option value="">All Hospitals</option>
              {hospitals.map((h) => (
                <option key={h.hospitalId} value={h.hospitalId}>
                  {h.hospitalName}
                </option>
              ))}
            </select>

            <select
              value={filterDoctorId}
              onChange={(e) => setFilterDoctorId(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
            >
              <option value="">All Doctors</option>
              {doctorsForFilter.map((d) => (
                <option key={d.doctorId} value={d.doctorId}>
                  {d.doctorName} ({d.specialization})
                </option>
              ))}
            </select>

            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as 'date' | 'patient' | 'status')}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
            >
              <option value="date">MergeSort · Date & Time</option>
              <option value="patient">MergeSort · Patient ID</option>
              <option value="status">MergeSort · Status</option>
            </select>
          </div>
        </div>

        {filteredAndSorted.length === 0 ? (
          <div className="p-10 text-center border-t border-slate-100">
            <p className="text-sm font-semibold text-slate-700">
              {appointments.length === 0 ? 'No appointments scheduled yet' : 'No matching appointments found'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {appointments.length === 0
                ? 'Book an appointment to reserve a doctor time slot.'
                : 'Try adjusting your hospital, doctor, or Patient ID filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                  <th className="py-3 px-4">Appointment ID</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Hospital & Doctor</th>
                  <th className="py-3 px-4">Date & Time Slot</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAndSorted.map((apt) => (
                  <tr key={apt.appointmentId} className="hover:bg-[#F0F7FF]/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-[#1976D2] whitespace-nowrap">
                      {apt.appointmentId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{apt.patientName}</div>
                      <div className="font-mono text-xs text-slate-500">{apt.patientId}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{apt.doctorName}</div>
                      <div className="text-xs text-slate-500">
                        {apt.hospitalName} · {apt.specialization}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      <div>{apt.appointmentDate}</div>
                      <div className="text-slate-500">{apt.appointmentTime}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-[180px] truncate">{apt.reason}</td>
                    <td className="py-3 px-4">
                      <AppointmentStatusBadge status={apt.appointmentStatus} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {apt.appointmentStatus === 'Confirmed' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateStatus(apt.appointmentId, 'Completed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#E8F5E9] text-[#2E7D32] hover:bg-[#2E7D32] hover:text-white transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(apt.appointmentId, 'Cancelled')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#FFEBEE] text-[#D32F2F] hover:bg-[#D32F2F] hover:text-white transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Closed</span>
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
