import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  CalendarPlus,
  Code2,
  FileText,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Siren,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  Appointment,
  DashboardData,
  Doctor,
  EmergencyPatient,
  Hospital,
  NormalQueueEntry,
  Patient,
  PatientRecord,
} from './types.ts';
import { DashboardView } from './components/DashboardView.tsx';
import { PatientsView } from './components/PatientsView.tsx';
import { HospitalsDoctorsView } from './components/HospitalsDoctorsView.tsx';
import { BookAppointmentView } from './components/BookAppointmentView.tsx';
import { AppointmentsView } from './components/AppointmentsView.tsx';
import { EmergencyQueueView } from './components/EmergencyQueueView.tsx';
import { NormalQueueView } from './components/NormalQueueView.tsx';
import { PatientRecordsView } from './components/PatientRecordsView.tsx';
import { DsaCodeView } from './components/DsaCodeView.tsx';

type NavTabId =
  | 'dashboard'
  | 'patients'
  | 'hospitals'
  | 'book'
  | 'appointments'
  | 'emergency'
  | 'normal-queue'
  | 'records'
  | 'dsa-code';

const NAV_ITEMS: Array<{ id: NavTabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'patients', label: 'Patient Registration', icon: UserPlus },
  { id: 'hospitals', label: 'Hospitals & Doctors', icon: Building2 },
  { id: 'book', label: 'Book Appointment', icon: CalendarPlus },
  { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
  { id: 'emergency', label: 'Emergency Queue', icon: Siren },
  { id: 'normal-queue', label: 'Normal Waiting Queue', icon: Users },
  { id: 'records', label: 'Patient Records', icon: FileText },
  { id: 'dsa-code', label: 'Java & SQL Source', icon: Code2 },
];

const TAB_TITLES: Record<NavTabId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Hospital Command Dashboard',
    subtitle: 'Real-time overview of patients, appointments, slots, and active queues',
  },
  patients: {
    title: 'Patient Registration & Directory',
    subtitle: 'Register, search via HashMap / Binary Search, update, and manage patient profiles',
  },
  hospitals: {
    title: 'Hospitals & Specialist Doctors',
    subtitle: 'Select a hospital to view assigned specialists across 8 medical departments',
  },
  book: {
    title: 'Appointment Slot Booking',
    subtitle: 'Atomic time-slot reservation with automatic double-booking prevention',
  },
  appointments: {
    title: 'Appointment Management',
    subtitle: 'Search, filter, complete, or cancel scheduled doctor appointments',
  },
  emergency: {
    title: 'Emergency Triage Priority Queue',
    subtitle: 'Binary Min-Heap scheduling prioritizing Critical, High, Medium, and Low cases',
  },
  'normal-queue': {
    title: 'Normal Outpatient Waiting Queue',
    subtitle: 'First-In, First-Out (FIFO) waiting line separate from emergency intake',
  },
  records: {
    title: 'Clinical Patient Visit Records',
    subtitle: 'Track patient diagnoses, treatment plans, and hospital visit history',
  },
  'dsa-code': {
    title: 'DSA Implementation & Java / MySQL Code',
    subtitle: 'Complete modular Java JDBC classes and HospitalDB.sql script',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [emergencyWaiting, setEmergencyWaiting] = useState<EmergencyPatient[]>([]);
  const [emergencyServed, setEmergencyServed] = useState<EmergencyPatient[]>([]);
  const [normalWaiting, setNormalWaiting] = useState<NormalQueueEntry[]>([]);
  const [normalServed, setNormalServed] = useState<NormalQueueEntry[]>([]);
  const [records, setRecords] = useState<PatientRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [preselectedPatientId, setPreselectedPatientId] = useState<string | undefined>(undefined);
  const [preselectedHospitalId, setPreselectedHospitalId] = useState<number | undefined>(undefined);
  const [preselectedDoctorId, setPreselectedDoctorId] = useState<string | undefined>(undefined);

  const fetchAllData = useCallback(async () => {
    try {
      const [dashRes, patRes, hospRes, docRes, aptRes, emgRes, normRes, recRes] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/patients'),
        fetch('/api/hospitals'),
        fetch('/api/doctors'),
        fetch('/api/appointments'),
        fetch('/api/emergency'),
        fetch('/api/normal-queue'),
        fetch('/api/records'),
      ]);

      const [dashData, patData, hospData, docData, aptData, emgData, normData, recData] = await Promise.all([
        dashRes.json(),
        patRes.json(),
        hospRes.json(),
        docRes.json(),
        aptRes.json(),
        emgRes.json(),
        normRes.json(),
        recRes.json(),
      ]);

      setDashboard(dashData);
      setPatients(patData);
      setHospitals(hospData);
      setDoctors(docData);
      setAppointments(aptData);
      setEmergencyWaiting(emgData.waiting || []);
      setEmergencyServed(emgData.served || []);
      setNormalWaiting(normData.waiting || []);
      setNormalServed(normData.served || []);
      setRecords(recData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const navigateTo = (tab: string) => {
    setActiveTab(tab as NavTabId);
    setMobileMenuOpen(false);
  };

  const handleBookForPatient = (patientId: string) => {
    setPreselectedPatientId(patientId);
    setActiveTab('book');
  };

  const handleBookWithDoctor = (hospitalId: number, doctorId: string) => {
    setPreselectedHospitalId(hospitalId);
    setPreselectedDoctorId(doctorId);
    setActiveTab('book');
  };

  const headerInfo = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-[#F0F7FF] text-slate-900 flex">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar (#102A43) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[264px] shrink-0 bg-[#102A43] text-white flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1976D2] to-[#009688] flex items-center justify-center shadow-sm shrink-0">
              <HeartPulse className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-display text-sm font-bold leading-tight text-white">Smart Hospital</div>
              <div className="text-[11px] text-blue-200">Management System</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-blue-200 hover:bg-white/10 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badgeCount =
              item.id === 'emergency'
                ? emergencyWaiting.length
                : item.id === 'normal-queue'
                ? normalWaiting.length
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1976D2] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#4DD0E1]'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {badgeCount !== null && badgeCount > 0 && (
                  <span
                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                      item.id === 'emergency' ? 'bg-[#D32F2F] text-white' : 'bg-[#009688] text-white'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-white/10 text-xs text-slate-400">
          <div>6 Network Hospitals · 24 Doctors</div>
          <div className="mt-0.5 text-slate-500">DSA & Atomic Slot Booking</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Blue Gradient Header */}
        <header className="bg-gradient-to-r from-[#1976D2] via-[#1565C0] to-[#009688] text-white shadow-sm">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors cursor-pointer shrink-0"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold truncate">{headerInfo.title}</h1>
                <p className="text-xs sm:text-sm text-blue-100 truncate">{headerInfo.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTo('book')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-white text-[#1976D2] hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              Book Appointment
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'dashboard' && (
            <DashboardView data={dashboard} loading={loading} onNavigate={navigateTo} />
          )}
          {activeTab === 'patients' && (
            <PatientsView
              patients={patients}
              onRefresh={fetchAllData}
              onBookForPatient={handleBookForPatient}
            />
          )}
          {activeTab === 'hospitals' && (
            <HospitalsDoctorsView
              hospitals={hospitals}
              doctors={doctors}
              onBookWithDoctor={handleBookWithDoctor}
            />
          )}
          {activeTab === 'book' && (
            <BookAppointmentView
              patients={patients}
              hospitals={hospitals}
              doctors={doctors}
              preselectedPatientId={preselectedPatientId}
              preselectedHospitalId={preselectedHospitalId}
              preselectedDoctorId={preselectedDoctorId}
              onRefresh={fetchAllData}
              onNavigate={navigateTo}
            />
          )}
          {activeTab === 'appointments' && (
            <AppointmentsView
              appointments={appointments}
              hospitals={hospitals}
              doctors={doctors}
              onRefresh={fetchAllData}
              onNavigateToBook={() => navigateTo('book')}
            />
          )}
          {activeTab === 'emergency' && (
            <EmergencyQueueView
              waiting={emergencyWaiting}
              served={emergencyServed}
              onRefresh={fetchAllData}
            />
          )}
          {activeTab === 'normal-queue' && (
            <NormalQueueView
              patients={patients}
              waiting={normalWaiting}
              served={normalServed}
              onRefresh={fetchAllData}
            />
          )}
          {activeTab === 'records' && (
            <PatientRecordsView
              patients={patients}
              hospitals={hospitals}
              doctors={doctors}
              records={records}
              onRefresh={fetchAllData}
              onNavigate={navigateTo}
            />
          )}
          {activeTab === 'dsa-code' && <DsaCodeView />}
        </main>
      </div>
    </div>
  );
}
