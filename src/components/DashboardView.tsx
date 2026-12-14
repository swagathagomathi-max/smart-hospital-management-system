import {
  Activity,
  Building2,
  CalendarCheck,
  Clock,
  Siren,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import type { DashboardData } from '../types.ts';
import { AppointmentStatusBadge } from './StatusBadge.tsx';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  onNavigate: (tab: string) => void;
}

export function DashboardView({ data, loading, onNavigate }: DashboardViewProps) {
  const stats = data?.stats ?? {
    totalPatients: 0,
    totalHospitals: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    confirmedAppointments: 0,
    availableSlotsToday: 0,
    totalSlotsToday: 0,
    emergencyWaiting: 0,
    normalWaiting: 0,
  };

  const statCards = [
    {
      label: 'Registered Patients',
      value: stats.totalPatients,
      sub: 'Stored in database',
      icon: Users,
      iconBg: 'bg-[#E3F2FD] text-[#1976D2]',
      accentText: 'text-[#1976D2]',
      target: 'patients',
    },
    {
      label: 'Network Hospitals',
      value: stats.totalHospitals,
      sub: 'Regional medical centers',
      icon: Building2,
      iconBg: 'bg-[#E0F2F1] text-[#009688]',
      accentText: 'text-[#009688]',
      target: 'hospitals',
    },
    {
      label: 'Specialist Doctors',
      value: stats.totalDoctors,
      sub: 'Across 8 specializations',
      icon: Stethoscope,
      iconBg: 'bg-[#EDE7F6] text-[#5E35B1]',
      accentText: 'text-[#5E35B1]',
      target: 'hospitals',
    },
    {
      label: 'Total Appointments',
      value: stats.totalAppointments,
      sub: `${stats.confirmedAppointments} active confirmed`,
      icon: CalendarCheck,
      iconBg: 'bg-[#E8F5E9] text-[#2E7D32]',
      accentText: 'text-[#2E7D32]',
      target: 'appointments',
    },
    {
      label: 'Available Slots Today',
      value: stats.availableSlotsToday,
      sub: `of ${stats.totalSlotsToday} daily slots (${data?.todayDate ?? 'Today'})`,
      icon: Clock,
      iconBg: 'bg-[#FFF8E1] text-[#E65100]',
      accentText: 'text-[#E65100]',
      target: 'book',
    },
    {
      label: 'Emergency Queue',
      value: stats.emergencyWaiting,
      sub: 'Min-Heap priority waiting',
      icon: Siren,
      iconBg: 'bg-[#FFEBEE] text-[#D32F2F]',
      accentText: 'text-[#D32F2F]',
      target: 'emergency',
    },
    {
      label: 'Normal Waiting Queue',
      value: stats.normalWaiting,
      sub: 'FIFO outpatient line',
      icon: Activity,
      iconBg: 'bg-[#E0F7FA] text-[#00838F]',
      accentText: 'text-[#00838F]',
      target: 'normal-queue',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Action Banner */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Hospital Operations Overview</h2>
          <p className="text-sm text-slate-600 mt-1">
            Live database metrics across patient registration, atomic appointment slots, emergency triage heap, and FIFO waiting queues.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('patients')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#009688] text-white hover:bg-[#00796B] transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Register Patient
          </button>
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#1976D2] text-white hover:bg-[#1565C0] transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            Book Appointment
          </button>
          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#D32F2F] text-white hover:bg-[#B71C1C] transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
          >
            <Siren className="w-4 h-4" />
            Emergency Intake
          </button>
        </div>
      </div>

      {/* Statistic Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className="text-left bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 hover:shadow-md hover:border-[#1976D2]/40 transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                  <p className={`text-3xl font-bold mt-2 tabular-nums ${card.accentText}`}>
                    {loading ? '—' : card.value}
                  </p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3 group-hover:text-slate-700 transition-colors">
                {card.sub}
              </p>
            </button>
          );
        })}
      </div>

      {/* Recent Registrations & Recent Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Patient Registrations</h3>
              <p className="text-xs text-slate-500">Latest registered patients in database</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="text-xs font-semibold text-[#1976D2] hover:underline whitespace-nowrap cursor-pointer"
            >
              Manage Patients
            </button>
          </div>
          {!data || data.recentPatients.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700">No patients registered yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Patient records start empty. Register a patient to begin booking appointments.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('patients')}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1976D2] text-white hover:bg-[#1565C0] transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Register First Patient
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                    <th className="py-3 px-4">Patient ID</th>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Age / Gender</th>
                    <th className="py-3 px-4">Concern</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.recentPatients.map((p) => (
                    <tr key={p.patientId} className="hover:bg-[#F0F7FF]/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1976D2] tabular-nums whitespace-nowrap">
                        {p.patientId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{p.fullName}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {p.age} yrs · {p.gender}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[180px] truncate">{p.healthProblem}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Appointments */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Appointments</h3>
              <p className="text-xs text-slate-500">Latest scheduled doctor consultations</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="text-xs font-semibold text-[#1976D2] hover:underline whitespace-nowrap cursor-pointer"
            >
              View All
            </button>
          </div>
          {!data || data.recentAppointments.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700">No appointments booked yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Book an appointment for a registered patient to reserve a doctor time slot.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#009688] text-white hover:bg-[#00796B] transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                Book First Appointment
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Doctor & Slot</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.recentAppointments.map((a) => (
                    <tr key={a.appointmentId} className="hover:bg-[#F0F7FF]/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1976D2] tabular-nums whitespace-nowrap">
                        {a.appointmentId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{a.patientName}</div>
                        <div className="text-xs text-slate-500 font-mono">{a.patientId}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{a.doctorName}</div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {a.appointmentDate} · {a.appointmentTime}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <AppointmentStatusBadge status={a.appointmentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
