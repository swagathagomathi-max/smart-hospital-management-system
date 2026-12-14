import { useMemo, useState } from 'react';
import { Building2, CalendarCheck, MapPin, Search, Stethoscope } from 'lucide-react';
import type { Doctor, Hospital } from '../types.ts';

interface HospitalsDoctorsViewProps {
  hospitals: Hospital[];
  doctors: Doctor[];
  onBookWithDoctor: (hospitalId: number, doctorId: string) => void;
}

export function HospitalsDoctorsView({
  hospitals,
  doctors,
  onBookWithDoctor,
}: HospitalsDoctorsViewProps) {
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(
    hospitals[0] ? String(hospitals[0].hospitalId) : ''
  );
  const [selectedSpec, setSelectedSpec] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const activeHospital = useMemo(
    () => hospitals.find((h) => String(h.hospitalId) === selectedHospitalId) ?? null,
    [hospitals, selectedHospitalId]
  );

  const specializations = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => set.add(d.specialization));
    return ['All', ...Array.from(set).sort()];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((d) => {
      if (selectedHospitalId && String(d.hospitalId) !== selectedHospitalId) return false;
      if (selectedSpec !== 'All' && d.specialization !== selectedSpec) return false;
      if (
        q &&
        !d.doctorName.toLowerCase().includes(q) &&
        !d.specialization.toLowerCase().includes(q) &&
        !d.doctorId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [doctors, selectedHospitalId, selectedSpec, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Hospital Selector Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#1976D2] to-[#009688] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Hospital Selection & Doctor Directory</h2>
            <p className="text-xs text-blue-100 mt-0.5">
              Select a hospital to dynamically view only doctors assigned to that facility
            </p>
          </div>
          <span className="text-xs font-medium text-blue-50">
            Sample doctor profiles are fictional for demonstration
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Hospital
              </label>
              <select
                value={selectedHospitalId}
                onChange={(e) => {
                  setSelectedHospitalId(e.target.value);
                  setSelectedSpec('All');
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white font-medium focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              >
                {hospitals.map((h) => (
                  <option key={h.hospitalId} value={h.hospitalId}>
                    {h.hospitalName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Filter by Specialization
              </label>
              <select
                value={selectedSpec}
                onChange={(e) => setSelectedSpec(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
              >
                {specializations.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Search Doctor
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Name, Doctor ID, or specialty..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                />
              </div>
            </div>
          </div>

          {/* Hospital Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {hospitals.map((h) => {
              const isSelected = String(h.hospitalId) === selectedHospitalId;
              const docCount = doctors.filter((d) => d.hospitalId === h.hospitalId).length;
              return (
                <button
                  key={h.hospitalId}
                  type="button"
                  onClick={() => {
                    setSelectedHospitalId(String(h.hospitalId));
                    setSelectedSpec('All');
                  }}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#E3F2FD]/60 border-[#1976D2] shadow-sm'
                      : 'bg-slate-50/70 border-slate-200 hover:border-[#1976D2]/50 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-[#1976D2] text-white' : 'bg-white text-[#1976D2] border border-slate-200'
                        }`}
                      >
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{h.hospitalName}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          {h.location}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#009688] tabular-nums whitespace-nowrap">
                      {docCount} Doctors
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                    <span className="font-semibold text-slate-700">Specializations: </span>
                    {h.specializations}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filtered Doctors Table / Cards */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {activeHospital ? `${activeHospital.hospitalName} · Assigned Doctors` : 'Doctors Directory'}
            </h3>
            <p className="text-xs text-slate-500">
              Showing {filteredDoctors.length} {filteredDoctors.length === 1 ? 'doctor' : 'doctors'} assigned exclusively to this hospital
            </p>
          </div>
        </div>

        {filteredDoctors.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No doctors match your current specialization or search filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.doctorId}
                className="p-4 rounded-xl border border-slate-200 hover:border-[#1976D2]/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#E0F2F1] text-[#009688] flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[#1976D2]">{doc.doctorId}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-xs font-semibold text-[#009688]">{doc.specialization}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5">{doc.doctorName}</h4>
                    <p className="text-xs text-slate-500 mt-1">{doc.availability}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onBookWithDoctor(doc.hospitalId, doc.doctorId)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1976D2] text-white hover:bg-[#1565C0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  Book Slot
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
