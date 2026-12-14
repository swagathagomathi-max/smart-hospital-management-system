export const APPOINTMENT_TIME_SLOTS = [
  '09:00 AM - 09:30 AM',
  '09:30 AM - 10:00 AM',
  '10:00 AM - 10:30 AM',
  '10:30 AM - 11:00 AM',
  '11:00 AM - 11:30 AM',
  '11:30 AM - 12:00 PM',
  '02:00 PM - 02:30 PM',
  '02:30 PM - 03:00 PM',
  '03:00 PM - 03:30 PM',
  '03:30 PM - 04:00 PM',
] as const;

export type AppointmentTimeSlot = (typeof APPOINTMENT_TIME_SLOTS)[number];

export type AppointmentStatus = 'Confirmed' | 'Cancelled' | 'Completed';

export type EmergencyPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export const PRIORITY_WEIGHT: Record<EmergencyPriority, number> = {
  Critical: 1,
  High: 2,
  Medium: 3,
  Low: 4,
};

export interface Patient {
  patientId: string;
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  healthProblem: string;
  createdAt: string;
}

export interface Hospital {
  hospitalId: number;
  hospitalCode: string;
  hospitalName: string;
  location: string;
  specializations: string;
}

export interface Doctor {
  doctorId: string;
  doctorName: string;
  specialization: string;
  hospitalId: number;
  hospitalName?: string;
  availability: string;
}

export interface SlotStatus {
  timeSlot: string;
  available: boolean;
  status: 'Available' | 'Booked';
  bookedByAppointmentId?: string;
}

export interface Appointment {
  appointmentId: string;
  patientId: string;
  patientName: string;
  hospitalId: number;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  specialization: string;
  appointmentDate: string;
  appointmentTime: string;
  reason: string;
  appointmentStatus: AppointmentStatus;
  createdAt: string;
}

export interface EmergencyPatient {
  emergencyId: string;
  patientName: string;
  age: number;
  gender: string;
  phone: string;
  symptoms: string;
  priority: EmergencyPriority;
  priorityLevel: number;
  arrivalOrder: number;
  status: 'Waiting' | 'Served';
  createdAt: string;
}

export interface NormalQueueEntry {
  queueId: string;
  patientId: string | null;
  patientName: string;
  phone: string;
  reason: string;
  arrivalOrder: number;
  status: 'Waiting' | 'Served';
  createdAt: string;
}

export interface PatientRecord {
  recordId: string;
  patientId: string;
  patientName: string;
  hospitalName: string;
  doctorName: string;
  appointmentDate: string;
  diagnosis: string;
  treatmentDetails: string;
  createdAt: string;
}

export interface DashboardData {
  stats: {
    totalPatients: number;
    totalHospitals: number;
    totalDoctors: number;
    totalAppointments: number;
    confirmedAppointments: number;
    availableSlotsToday: number;
    totalSlotsToday: number;
    emergencyWaiting: number;
    normalWaiting: number;
  };
  todayDate: string;
  recentPatients: Patient[];
  recentAppointments: Appointment[];
}

export interface SourceFileEntry {
  path: string;
  category: 'Database' | 'Java Backend' | 'Frontend' | 'Documentation';
  language: 'sql' | 'java' | 'markdown' | 'typescript';
  content: string;
}
