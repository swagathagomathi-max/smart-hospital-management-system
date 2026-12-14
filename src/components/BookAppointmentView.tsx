import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarCheck, CheckCircle2, Clock, Lock, UserPlus } from 'lucide-react';
import type { Appointment, Doctor, Hospital, Patient, SlotStatus } from '../types.ts';
import { APPOINTMENT_TIME_SLOTS } from '../types.ts';
import { AppointmentStatusBadge } from './StatusBadge.tsx';

interface BookAppointmentViewProps {
  patients: Patient[];
  hospitals: Hospital[];
  doctors: Doctor[];
  preselectedPatientId?: string;
  preselectedHospitalId?: number;
  preselectedDoctorId?: string;
  onRefresh: () => Promise<void>;
  onNavigate: (tab: string) => void;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function BookAppointmentView({
  patients,
  hospitals,
  doctors,
  preselectedPatientId,
  preselectedHospitalId,
  preselectedDoctorId,
  onRefresh,
  onNavigate,
}: BookAppointmentViewProps) {
  const [patientId, setPatientId] = useState(preselectedPatientId || '');
  const [hospitalId, setHospitalId] = useState(preselectedHospitalId ? String(preselectedHospitalId) : '');
  const [doctorId, setDoctorId] = useState(preselectedDoctorId || '');
  const [appointmentDate, setAppointmentDate] = useState(getTodayIso());
  const [appointmentTime, setAppointmentTime] = useState('');
  const [reason, setReason] = useState('');

  const [slots, setSlots] = useState<SlotStatus[]>([]);
  const [allBooked, setAllBooked] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<Appointment | null>(null);

  useEffect(() => {
    if (preselectedPatientId) setPatientId(preselectedPatientId);
  }, [preselectedPatientId]);

  useEffect(() => {
    if (preselectedHospitalId) setHospitalId(String(preselectedHospitalId));
  }, [preselectedHospitalId]);

  useEffect(() => {
    if (preselectedDoctorId) setDoctorId(preselectedDoctorId);
  }, [preselectedDoctorId]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.patientId === patientId) ?? null,
    [patients, patientId]
  );

  // Dynamically filter doctors assigned ONLY to the selected hospital
  const hospitalDoctors = useMemo(() => {
    if (!hospitalId) return [];
    return doctors.filter((d) => String(d.hospitalId) === hospitalId);
  }, [doctors, hospitalId]);

  const selectedDoctor = useMemo(
    () => hospitalDoctors.find((d) => d.doctorId === doctorId) ?? null,
    [hospitalDoctors, doctorId]
  );

  const fetchSlots = useCallback(async (docId: string, date: string) => {
    if (!docId || !date) {
      setSlots([]);
      setAllBooked(false);
      return;
    }
    setLoadingSlots(true);
    try {
      const res = await fetch(
        `/api/appointments/slots?doctorId=${encodeURIComponent(docId)}&date=${encodeURIComponent(date)}`
      );
      if (res.ok) {
        const data = await res.json();
        setSlots(data.slots || []);
        setAllBooked(Boolean(data.allBooked));
      }
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    fetchSlots(doctorId, appointmentDate);
  }, [doctorId, appointmentDate, fetchSlots]);

  const handleHospitalChange = (newHospitalId: string) => {
    setHospitalId(newHospitalId);
    setDoctorId('');
    setAppointmentTime('');
    setSlots([]);
    setAllBooked(false);
    setErrorMessage(null);
  };

  const handleDoctorChange = (newDoctorId: string) => {
    setDoctorId(newDoctorId);
    setAppointmentTime('');
    setErrorMessage(null);
  };

  const handleTimeSelection = (selectedSlot: string) => {
    const slotInfo = slots.find((s) => s.timeSlot === selectedSlot);
    if (slotInfo && !slotInfo.available) {
      setErrorMessage('Sorry! This appointment slot is already booked. Please select another available time.');
      setAppointmentTime(selectedSlot);
      return;
    }
    setErrorMessage(null);
    setAppointmentTime(selectedSlot);
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setConfirmedReceipt(null);

    if (!patientId) {
      setErrorMessage('Only registered patients can book appointments. Please select a Patient ID.');
      return;
    }
    if (!hospitalId) {
      setErrorMessage('Please select a Hospital before choosing a doctor.');
      return;
    }
    if (!doctorId) {
      setErrorMessage('Please select a Doctor from the selected hospital.');
      return;
    }
    if (!appointmentDate) {
      setErrorMessage('Please select an Appointment Date.');
      return;
    }
    if (allBooked) {
      setErrorMessage(
        'No appointments available for this doctor on the selected date. Please choose another date or doctor.'
      );
      return;
    }
    if (!appointmentTime) {
      setErrorMessage('Please select an available Appointment Time Slot.');
      return;
    }
    if (reason.trim().length < 2) {
      setErrorMessage('Please enter the Reason for Appointment.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          hospitalId: Number(hospitalId),
          doctorId,
          appointmentDate,
          appointmentTime,
          reason: reason.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'Could not book appointment.');
        if (Array.isArray(data.slots)) {
          setSlots(data.slots);
          setAllBooked(Boolean(data.allBooked));
        } else {
          await fetchSlots(doctorId, appointmentDate);
        }
        return;
      }

      setConfirmedReceipt(data);
      setAppointmentTime('');
      setReason('');
      await fetchSlots(doctorId, appointmentDate);
      await onRefresh();
    } catch {
      setErrorMessage('Network error while booking appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const availableSlotsList = slots.filter((s) => s.available);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Booking Form */}
      <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#1976D2] to-[#009688] text-white">
          <h2 className="text-base font-bold">Book Doctor Appointment</h2>
          <p className="text-xs text-blue-100 mt-0.5">
            Real-time slot verification with transactional conflict prevention
          </p>
        </div>

        {patients.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#E3F2FD] text-[#1976D2] flex items-center justify-center mx-auto">
              <UserPlus className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No Registered Patients Available</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Only registered patients are permitted to book hospital appointments. Please register a patient first.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#1976D2] text-white hover:bg-[#1565C0] transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Go to Patient Registration
            </button>
          </div>
        ) : (
          <form onSubmit={handleBook} className="p-6 space-y-5">
            {errorMessage && (
              <div
                role="alert"
                className="p-4 rounded-lg bg-[#FFEBEE] border border-[#D32F2F]/30 text-[#D32F2F] text-sm font-medium flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p>{errorMessage}</p>
                  {availableSlotsList.length > 0 && doctorId && (
                    <p className="text-xs text-slate-700 mt-1.5">
                      Available times for {selectedDoctor?.doctorName}:{' '}
                      <span className="font-mono font-semibold text-[#2E7D32]">
                        {availableSlotsList.map((s) => s.timeSlot.split(' - ')[0]).join(', ')}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. Patient ID Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1. Registered Patient ID *
                </label>
                <select
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white font-mono focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                >
                  <option value="">-- Select Patient ID --</option>
                  {patients.map((p) => (
                    <option key={p.patientId} value={p.patientId}>
                      {p.patientId} — {p.fullName}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Auto-filled Patient Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  2. Patient Name (Auto-Displayed)
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedPatient ? `${selectedPatient.fullName} (${selectedPatient.age} yrs)` : ''}
                  placeholder="Select a Patient ID first"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700"
                />
              </div>

              {/* 3. Hospital Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  3. Hospital Name *
                </label>
                <select
                  required
                  value={hospitalId}
                  onChange={(e) => handleHospitalChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                >
                  <option value="">-- Select Hospital --</option>
                  {hospitals.map((h) => (
                    <option key={h.hospitalId} value={h.hospitalId}>
                      {h.hospitalName}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Doctor Dropdown (Filtered strictly by selected hospital) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  4. Doctor Name *
                </label>
                <select
                  required
                  disabled={!hospitalId}
                  value={doctorId}
                  onChange={(e) => handleDoctorChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                >
                  <option value="">
                    {hospitalId ? '-- Select Assigned Doctor --' : '-- Select Hospital First --'}
                  </option>
                  {hospitalDoctors.map((d) => (
                    <option key={d.doctorId} value={d.doctorId}>
                      {d.doctorName} ({d.specialization})
                    </option>
                  ))}
                </select>
              </div>

              {/* 5. Auto-displayed Specialization */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  5. Specialization (Auto-Displayed)
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedDoctor ? `${selectedDoctor.specialization} · ${selectedDoctor.availability}` : ''}
                  placeholder="Select a Doctor first"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-[#009688]"
                />
              </div>

              {/* 6. Appointment Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  6. Appointment Date *
                </label>
                <input
                  type="date"
                  required
                  value={appointmentDate}
                  onChange={(e) => {
                    setAppointmentDate(e.target.value);
                    setAppointmentTime('');
                    setErrorMessage(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                />
              </div>

              {/* 7. Appointment Time Dropdown */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  7. Appointment Time Slot *
                </label>
                <select
                  required
                  disabled={!doctorId || !appointmentDate}
                  value={appointmentTime}
                  onChange={(e) => handleTimeSelection(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white font-mono disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                >
                  <option value="">
                    {doctorId ? '-- Select Time Slot --' : '-- Select Doctor & Date First --'}
                  </option>
                  {(slots.length > 0
                    ? slots
                    : APPOINTMENT_TIME_SLOTS.map((t) => ({
                        timeSlot: t,
                        available: true,
                        status: 'Available' as const,
                      }))
                  ).map((s) => (
                    <option key={s.timeSlot} value={s.timeSlot}>
                      {s.timeSlot} — {s.available ? 'Available' : 'Booked'}
                    </option>
                  ))}
                </select>
              </div>

              {/* 8. Reason for Appointment */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  8. Reason for Appointment *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chest discomfort follow-up, routine cardiac check"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1976D2]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-bold bg-[#1976D2] text-white hover:bg-[#1565C0] disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" />
              {submitting ? 'Verifying Slot & Booking...' : 'Book Appointment'}
            </button>
          </form>
        )}
      </div>

      {/* Right Column: Live Slot Availability Board + Confirmation Receipt */}
      <div className="xl:col-span-5 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Live Doctor Slot Availability</h3>
              <p className="text-xs text-slate-500">
                {selectedDoctor
                  ? `${selectedDoctor.doctorName} · ${appointmentDate}`
                  : 'Select a hospital, doctor, and date to view slots'}
              </p>
            </div>
            {selectedDoctor && (
              <span className="text-xs font-mono font-bold text-[#2E7D32] tabular-nums whitespace-nowrap">
                {availableSlotsList.length}/{APPOINTMENT_TIME_SLOTS.length} Open
              </span>
            )}
          </div>

          <div className="p-6">
            {!selectedDoctor ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Choose a hospital and doctor on the left to inspect real-time slot availability.
              </div>
            ) : loadingSlots ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading live slot schedule...</div>
            ) : (
              <div className="space-y-4">
                {allBooked && (
                  <div className="p-3.5 rounded-lg bg-[#FFF8E1] border border-[#F9A825]/50 text-xs font-semibold text-[#8D5B00]">
                    No appointments available for this doctor on the selected date. Please choose another date or doctor.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {slots.map((slot) => {
                    const isPicked = appointmentTime === slot.timeSlot;
                    if (!slot.available) {
                      return (
                        <button
                          key={slot.timeSlot}
                          type="button"
                          onClick={() => handleTimeSelection(slot.timeSlot)}
                          className="p-3 rounded-lg border border-[#D32F2F]/25 bg-[#FFEBEE]/70 text-left flex items-center justify-between gap-2 cursor-not-allowed opacity-90"
                        >
                          <div>
                            <div className="font-mono text-xs font-semibold text-slate-700 line-through">
                              {slot.timeSlot}
                            </div>
                            <div className="text-[11px] font-bold text-[#D32F2F] mt-0.5">Booked</div>
                          </div>
                          <Lock className="w-4 h-4 text-[#D32F2F] shrink-0" />
                        </button>
                      );
                    }
                    return (
                      <button
                        key={slot.timeSlot}
                        type="button"
                        onClick={() => handleTimeSelection(slot.timeSlot)}
                        className={`p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          isPicked
                            ? 'border-[#1976D2] bg-[#E3F2FD] ring-2 ring-[#1976D2]/25'
                            : 'border-[#2E7D32]/25 bg-[#E8F5E9]/40 hover:bg-[#E8F5E9]/80'
                        }`}
                      >
                        <div>
                          <div className="font-mono text-xs font-semibold text-slate-900">{slot.timeSlot}</div>
                          <div
                            className={`text-[11px] font-bold mt-0.5 ${
                              isPicked ? 'text-[#1976D2]' : 'text-[#2E7D32]'
                            }`}
                          >
                            {isPicked ? 'Selected' : 'Available'}
                          </div>
                        </div>
                        <Clock className={`w-4 h-4 shrink-0 ${isPicked ? 'text-[#1976D2]' : 'text-[#2E7D32]'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Appointment Confirmation Receipt */}
        {confirmedReceipt && (
          <div className="bg-white rounded-xl border-2 border-[#2E7D32]/40 shadow-sm overflow-hidden">
            <div className="px-6 py-3.5 bg-[#2E7D32] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Appointment Confirmed
              </div>
              <span className="font-mono text-xs font-bold">{confirmedReceipt.appointmentId}</span>
            </div>
            <div className="p-6 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Appointment ID</span>
                <span className="font-mono font-bold text-[#1976D2]">{confirmedReceipt.appointmentId}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Patient Name</span>
                <span className="font-semibold text-slate-900">
                  {confirmedReceipt.patientName} ({confirmedReceipt.patientId})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Hospital</span>
                <span className="font-semibold text-slate-900">{confirmedReceipt.hospitalName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Doctor</span>
                <span className="font-semibold text-slate-900">{confirmedReceipt.doctorName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Specialization</span>
                <span className="font-semibold text-[#009688]">{confirmedReceipt.specialization}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Appointment Date</span>
                <span className="font-mono font-semibold text-slate-900">{confirmedReceipt.appointmentDate}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Appointment Time</span>
                <span className="font-mono font-semibold text-slate-900">{confirmedReceipt.appointmentTime}</span>
              </div>
              <div className="flex justify-between items-center gap-2 pt-2 border-t border-slate-100">
                <span className="text-slate-500">Booking Status</span>
                <AppointmentStatusBadge status={confirmedReceipt.appointmentStatus} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
