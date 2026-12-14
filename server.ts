import express from 'express';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { createServer as createViteServer } from 'vite';
import { APPOINTMENT_TIME_SLOTS, PRIORITY_WEIGHT } from './src/types.ts';
import type { EmergencyPriority } from './src/types.ts';

const PORT = 3000;
const DB_PATH = path.resolve(process.cwd(), 'hospital.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Hospitals (
      hospitalId INTEGER PRIMARY KEY AUTOINCREMENT,
      hospitalCode TEXT NOT NULL UNIQUE,
      hospitalName TEXT NOT NULL UNIQUE,
      location TEXT NOT NULL,
      specializations TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Doctors (
      doctorId TEXT PRIMARY KEY,
      doctorName TEXT NOT NULL,
      specialization TEXT NOT NULL,
      hospitalId INTEGER NOT NULL,
      availability TEXT NOT NULL,
      FOREIGN KEY (hospitalId) REFERENCES Hospitals(hospitalId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Patients (
      patientId TEXT PRIMARY KEY,
      fullName TEXT NOT NULL,
      age INTEGER NOT NULL CHECK(age > 0 AND age <= 130),
      gender TEXT NOT NULL CHECK(gender IN ('Male', 'Female', 'Other')),
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      address TEXT NOT NULL,
      healthProblem TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Appointments (
      appointmentId TEXT PRIMARY KEY,
      patientId TEXT NOT NULL,
      hospitalId INTEGER NOT NULL,
      doctorId TEXT NOT NULL,
      appointmentDate TEXT NOT NULL,
      appointmentTime TEXT NOT NULL,
      reason TEXT NOT NULL,
      appointmentStatus TEXT NOT NULL DEFAULT 'Confirmed' CHECK(appointmentStatus IN ('Confirmed', 'Cancelled', 'Completed')),
      createdAt TEXT NOT NULL,
      FOREIGN KEY (patientId) REFERENCES Patients(patientId) ON DELETE CASCADE,
      FOREIGN KEY (hospitalId) REFERENCES Hospitals(hospitalId) ON DELETE CASCADE,
      FOREIGN KEY (doctorId) REFERENCES Doctors(doctorId) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_active_doctor_slot
      ON Appointments(doctorId, appointmentDate, appointmentTime)
      WHERE appointmentStatus = 'Confirmed';

    CREATE TABLE IF NOT EXISTS PatientRecords (
      recordId TEXT PRIMARY KEY,
      patientId TEXT NOT NULL,
      hospitalName TEXT NOT NULL,
      doctorName TEXT NOT NULL,
      appointmentDate TEXT NOT NULL,
      diagnosis TEXT NOT NULL,
      treatmentDetails TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (patientId) REFERENCES Patients(patientId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS EmergencyPatients (
      emergencyId TEXT PRIMARY KEY,
      patientName TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      phone TEXT NOT NULL,
      symptoms TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('Critical', 'High', 'Medium', 'Low')),
      priorityLevel INTEGER NOT NULL,
      arrivalOrder INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Waiting' CHECK(status IN ('Waiting', 'Served')),
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS NormalQueue (
      queueId TEXT PRIMARY KEY,
      patientId TEXT,
      patientName TEXT NOT NULL,
      phone TEXT NOT NULL,
      reason TEXT NOT NULL,
      arrivalOrder INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Waiting' CHECK(status IN ('Waiting', 'Served')),
      createdAt TEXT NOT NULL,
      FOREIGN KEY (patientId) REFERENCES Patients(patientId) ON DELETE SET NULL
    );
  `);

  // Seed ONLY Hospitals and fictional sample Doctors when Hospitals table is empty.
  // Patients, Appointments, Records, and Queues remain strictly empty initially.
  const hospitalCountRow = db.prepare('SELECT COUNT(*) AS count FROM Hospitals').get() as { count: number };
  if (hospitalCountRow.count === 0) {
    const hospitals = [
      {
        hospitalCode: 'HOSP-101',
        hospitalName: 'Apollo Hospitals',
        location: 'Greams Road, Chennai',
        specializations: 'Cardiologist, Neurologist, Orthopedic, Dermatologist',
      },
      {
        hospitalCode: 'HOSP-102',
        hospitalName: 'KMCH Hospital',
        location: 'Avinashi Road, Coimbatore',
        specializations: 'Cardiologist, Pediatrician, Gynecologist, ENT Specialist',
      },
      {
        hospitalCode: 'HOSP-103',
        hospitalName: 'Ganga Hospital',
        location: 'Mettupalayam Road, Coimbatore',
        specializations: 'Orthopedic, Neurologist, General Physician, Cardiologist',
      },
      {
        hospitalCode: 'HOSP-104',
        hospitalName: 'PSG Hospitals',
        location: 'Peelamedu, Coimbatore',
        specializations: 'Pediatrician, Gynecologist, Dermatologist, ENT Specialist',
      },
      {
        hospitalCode: 'HOSP-105',
        hospitalName: 'Kovai Medical Center',
        location: 'Sitra, Coimbatore',
        specializations: 'Cardiologist, Orthopedic, ENT Specialist, Pediatrician',
      },
      {
        hospitalCode: 'HOSP-106',
        hospitalName: 'Government Medical College Hospital',
        location: 'Trichy Road, Coimbatore',
        specializations: 'General Physician, Gynecologist, Neurologist, Dermatologist',
      },
    ];

    const insertHospital = db.prepare(
      'INSERT INTO Hospitals (hospitalCode, hospitalName, location, specializations) VALUES (?, ?, ?, ?)'
    );
    const insertDoctor = db.prepare(
      'INSERT INTO Doctors (doctorId, doctorName, specialization, hospitalId, availability) VALUES (?, ?, ?, ?, ?)'
    );

    const sampleDoctorsByHospitalCode: Record<string, Array<{ id: string; name: string; spec: string }>> = {
      'HOSP-101': [
        { id: 'DOC-101', name: 'Dr. Arun Kumar', spec: 'Cardiologist' },
        { id: 'DOC-102', name: 'Dr. Meera Nair', spec: 'Neurologist' },
        { id: 'DOC-103', name: 'Dr. Vikram Rao', spec: 'Orthopedic' },
        { id: 'DOC-104', name: 'Dr. Sneha Iyer', spec: 'Dermatologist' },
      ],
      'HOSP-102': [
        { id: 'DOC-201', name: 'Dr. Karthik Subramanian', spec: 'Cardiologist' },
        { id: 'DOC-202', name: 'Dr. Priya Menon', spec: 'Pediatrician' },
        { id: 'DOC-203', name: 'Dr. Ananya Krishnan', spec: 'Gynecologist' },
        { id: 'DOC-204', name: 'Dr. Rajeshwari Devi', spec: 'ENT Specialist' },
      ],
      'HOSP-103': [
        { id: 'DOC-301', name: 'Dr. Siddharth Verma', spec: 'Orthopedic' },
        { id: 'DOC-302', name: 'Dr. Deepak Sharma', spec: 'Neurologist' },
        { id: 'DOC-303', name: 'Dr. Kavitha Balaji', spec: 'General Physician' },
        { id: 'DOC-304', name: 'Dr. Arvind Narayan', spec: 'Cardiologist' },
      ],
      'HOSP-104': [
        { id: 'DOC-401', name: 'Dr. Nithya Sundaram', spec: 'Pediatrician' },
        { id: 'DOC-402', name: 'Dr. Lakshmi Narayanan', spec: 'Gynecologist' },
        { id: 'DOC-403', name: 'Dr. Hari Prasad', spec: 'Dermatologist' },
        { id: 'DOC-404', name: 'Dr. Sanjay Raghavan', spec: 'ENT Specialist' },
      ],
      'HOSP-105': [
        { id: 'DOC-501', name: 'Dr. Vivek Natarajan', spec: 'Cardiologist' },
        { id: 'DOC-502', name: 'Dr. Divya Sridhar', spec: 'Orthopedic' },
        { id: 'DOC-503', name: 'Dr. Mohan Raj', spec: 'ENT Specialist' },
        { id: 'DOC-504', name: 'Dr. Keerthana Prakash', spec: 'Pediatrician' },
      ],
      'HOSP-106': [
        { id: 'DOC-601', name: 'Dr. Senthil Nathan', spec: 'General Physician' },
        { id: 'DOC-602', name: 'Dr. Revathi Mohan', spec: 'Gynecologist' },
        { id: 'DOC-603', name: 'Dr. Bharath Kumar', spec: 'Neurologist' },
        { id: 'DOC-604', name: 'Dr. Janani Murugan', spec: 'Dermatologist' },
      ],
    };

    db.exec('BEGIN IMMEDIATE');
    try {
      for (const h of hospitals) {
        const result = insertHospital.run(h.hospitalCode, h.hospitalName, h.location, h.specializations);
        const hospitalId = Number(result.lastInsertRowid);
        const docs = sampleDoctorsByHospitalCode[h.hospitalCode] || [];
        for (const d of docs) {
          insertDoctor.run(d.id, d.name, d.spec, hospitalId, 'Mon - Sat · 09:00 AM - 04:00 PM');
        }
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}

initDatabase();

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function generateNextId(prefix: string, tableName: string, columnName: string, startNum: number): string {
  const rows = db.prepare(`SELECT ${columnName} AS id FROM ${tableName}`).all() as Array<{ id: string }>;
  let maxNum = startNum - 1;
  for (const row of rows) {
    const match = row.id.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

function getSlotStatusesForDoctorDate(doctorId: string, appointmentDate: string) {
  const bookedRows = db
    .prepare(
      `SELECT appointmentId, appointmentTime
       FROM Appointments
       WHERE doctorId = ? AND appointmentDate = ? AND appointmentStatus = 'Confirmed'`
    )
    .all(doctorId, appointmentDate) as Array<{ appointmentId: string; appointmentTime: string }>;

  const bookedMap = new Map<string, string>();
  for (const r of bookedRows) {
    bookedMap.set(r.appointmentTime, r.appointmentId);
  }

  const slots = APPOINTMENT_TIME_SLOTS.map((slot) => {
    const bookedId = bookedMap.get(slot);
    return {
      timeSlot: slot,
      available: !bookedId,
      status: bookedId ? ('Booked' as const) : ('Available' as const),
      bookedByAppointmentId: bookedId,
    };
  });

  const availableSlots = slots.filter((s) => s.available);
  return {
    slots,
    availableCount: availableSlots.length,
    totalCount: APPOINTMENT_TIME_SLOTS.length,
    allBooked: availableSlots.length === 0,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string): boolean {
  return /^[0-9+\-\s()]{7,18}$/.test(phone);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // 1. Dashboard Stats
  app.get('/api/dashboard', (req, res) => {
    const todayDate = typeof req.query.date === 'string' && req.query.date ? req.query.date : getTodayDateString();
    const totalPatients = (db.prepare('SELECT COUNT(*) AS c FROM Patients').get() as { c: number }).c;
    const totalHospitals = (db.prepare('SELECT COUNT(*) AS c FROM Hospitals').get() as { c: number }).c;
    const totalDoctors = (db.prepare('SELECT COUNT(*) AS c FROM Doctors').get() as { c: number }).c;
    const totalAppointments = (db.prepare('SELECT COUNT(*) AS c FROM Appointments').get() as { c: number }).c;
    const confirmedAppointments = (
      db.prepare("SELECT COUNT(*) AS c FROM Appointments WHERE appointmentStatus = 'Confirmed'").get() as { c: number }
    ).c;
    const bookedToday = (
      db
        .prepare("SELECT COUNT(*) AS c FROM Appointments WHERE appointmentDate = ? AND appointmentStatus = 'Confirmed'")
        .get(todayDate) as { c: number }
    ).c;
    const totalSlotsToday = totalDoctors * APPOINTMENT_TIME_SLOTS.length;
    const availableSlotsToday = Math.max(0, totalSlotsToday - bookedToday);

    const emergencyWaiting = (
      db.prepare("SELECT COUNT(*) AS c FROM EmergencyPatients WHERE status = 'Waiting'").get() as { c: number }
    ).c;
    const normalWaiting = (
      db.prepare("SELECT COUNT(*) AS c FROM NormalQueue WHERE status = 'Waiting'").get() as { c: number }
    ).c;

    const recentPatients = db
      .prepare('SELECT * FROM Patients ORDER BY createdAt DESC LIMIT 5')
      .all();

    const recentAppointments = db
      .prepare(
        `SELECT a.*, p.fullName AS patientName, h.hospitalName, d.doctorName, d.specialization
         FROM Appointments a
         JOIN Patients p ON a.patientId = p.patientId
         JOIN Hospitals h ON a.hospitalId = h.hospitalId
         JOIN Doctors d ON a.doctorId = d.doctorId
         ORDER BY a.createdAt DESC
         LIMIT 5`
      )
      .all();

    res.json({
      stats: {
        totalPatients,
        totalHospitals,
        totalDoctors,
        totalAppointments,
        confirmedAppointments,
        availableSlotsToday,
        totalSlotsToday,
        emergencyWaiting,
        normalWaiting,
      },
      todayDate,
      recentPatients,
      recentAppointments,
    });
  });

  // 2. Hospitals & Doctors
  app.get('/api/hospitals', (_req, res) => {
    const hospitals = db.prepare('SELECT * FROM Hospitals ORDER BY hospitalId ASC').all();
    res.json(hospitals);
  });

  app.get('/api/hospitals/:hospitalId/doctors', (req, res) => {
    const hospitalId = Number(req.params.hospitalId);
    const doctors = db
      .prepare(
        `SELECT d.*, h.hospitalName
         FROM Doctors d
         JOIN Hospitals h ON d.hospitalId = h.hospitalId
         WHERE d.hospitalId = ?
         ORDER BY d.doctorId ASC`
      )
      .all(hospitalId);
    res.json(doctors);
  });

  app.get('/api/doctors', (_req, res) => {
    const doctors = db
      .prepare(
        `SELECT d.*, h.hospitalName
         FROM Doctors d
         JOIN Hospitals h ON d.hospitalId = h.hospitalId
         ORDER BY h.hospitalId ASC, d.doctorId ASC`
      )
      .all();
    res.json(doctors);
  });

  // 3. Patients CRUD
  app.get('/api/patients', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const like = `%${search}%`;
      const rows = db
        .prepare(
          `SELECT * FROM Patients
           WHERE UPPER(patientId) LIKE UPPER(?) OR UPPER(fullName) LIKE UPPER(?)
           ORDER BY createdAt DESC`
        )
        .all(like, like);
      res.json(rows);
      return;
    }
    const rows = db.prepare('SELECT * FROM Patients ORDER BY createdAt DESC').all();
    res.json(rows);
  });

  app.get('/api/patients/:patientId', (req, res) => {
    const row = db
      .prepare('SELECT * FROM Patients WHERE UPPER(patientId) = UPPER(?)')
      .get(req.params.patientId.trim());
    if (!row) {
      res.status(404).json({ error: `Patient ID "${req.params.patientId}" was not found.` });
      return;
    }
    res.json(row);
  });

  app.post('/api/patients', (req, res) => {
    const { fullName, age, gender, phone, email, address, healthProblem } = req.body ?? {};
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Full Name must be at least 2 characters.' });
      return;
    }
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 130) {
      res.status(400).json({ error: 'Age must be a valid whole number between 1 and 130.' });
      return;
    }
    if (!['Male', 'Female', 'Other'].includes(gender)) {
      res.status(400).json({ error: 'Please select a valid Gender (Male, Female, or Other).' });
      return;
    }
    if (!phone || !isValidPhone(String(phone).trim())) {
      res.status(400).json({ error: 'Please enter a valid Phone Number (7–18 digits).' });
      return;
    }
    if (!email || !isValidEmail(String(email).trim())) {
      res.status(400).json({ error: 'Please enter a valid Email Address.' });
      return;
    }
    if (!address || String(address).trim().length < 4) {
      res.status(400).json({ error: 'Address must be at least 4 characters.' });
      return;
    }
    if (!healthProblem || String(healthProblem).trim().length < 2) {
      res.status(400).json({ error: 'Please specify the patient Health Problem.' });
      return;
    }

    const patientId = generateNextId('PAT', 'Patients', 'patientId', 1001);
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO Patients (patientId, fullName, age, gender, phone, email, address, healthProblem, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      patientId,
      fullName.trim(),
      parsedAge,
      gender,
      String(phone).trim(),
      String(email).trim(),
      String(address).trim(),
      String(healthProblem).trim(),
      createdAt
    );

    const created = db.prepare('SELECT * FROM Patients WHERE patientId = ?').get(patientId);
    res.status(201).json(created);
  });

  app.put('/api/patients/:patientId', (req, res) => {
    const patientId = req.params.patientId.trim();
    const existing = db.prepare('SELECT * FROM Patients WHERE patientId = ?').get(patientId);
    if (!existing) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }

    const { fullName, age, gender, phone, email, address, healthProblem } = req.body ?? {};
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Full Name must be at least 2 characters.' });
      return;
    }
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 130) {
      res.status(400).json({ error: 'Age must be between 1 and 130.' });
      return;
    }
    if (!['Male', 'Female', 'Other'].includes(gender)) {
      res.status(400).json({ error: 'Please select a valid Gender.' });
      return;
    }
    if (!phone || !isValidPhone(String(phone).trim())) {
      res.status(400).json({ error: 'Please enter a valid Phone Number.' });
      return;
    }
    if (!email || !isValidEmail(String(email).trim())) {
      res.status(400).json({ error: 'Please enter a valid Email Address.' });
      return;
    }
    if (!address || String(address).trim().length < 4) {
      res.status(400).json({ error: 'Address must be at least 4 characters.' });
      return;
    }
    if (!healthProblem || String(healthProblem).trim().length < 2) {
      res.status(400).json({ error: 'Please specify the patient Health Problem.' });
      return;
    }

    db.prepare(
      `UPDATE Patients
       SET fullName = ?, age = ?, gender = ?, phone = ?, email = ?, address = ?, healthProblem = ?
       WHERE patientId = ?`
    ).run(
      fullName.trim(),
      parsedAge,
      gender,
      String(phone).trim(),
      String(email).trim(),
      String(address).trim(),
      String(healthProblem).trim(),
      patientId
    );

    const updated = db.prepare('SELECT * FROM Patients WHERE patientId = ?').get(patientId);
    res.json(updated);
  });

  app.delete('/api/patients/:patientId', (req, res) => {
    const patientId = req.params.patientId.trim();
    const info = db.prepare('DELETE FROM Patients WHERE patientId = ?').run(patientId);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    res.json({ deleted: true, patientId });
  });

  // 4. Appointment Slot Availability & Booking
  app.get('/api/appointments/slots', (req, res) => {
    const doctorId = typeof req.query.doctorId === 'string' ? req.query.doctorId.trim() : '';
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    if (!doctorId || !date) {
      res.status(400).json({ error: 'doctorId and date query parameters are required.' });
      return;
    }
    const doctor = db.prepare('SELECT * FROM Doctors WHERE doctorId = ?').get(doctorId);
    if (!doctor) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }

    const result = getSlotStatusesForDoctorDate(doctorId, date);
    res.json({
      doctorId,
      appointmentDate: date,
      ...result,
      message: result.allBooked
        ? 'No appointments available for this doctor on the selected date. Please choose another date or doctor.'
        : null,
    });
  });

  app.get('/api/appointments', (req, res) => {
    const patientId = typeof req.query.patientId === 'string' ? req.query.patientId.trim() : '';
    const hospitalId = typeof req.query.hospitalId === 'string' && req.query.hospitalId ? Number(req.query.hospitalId) : null;
    const doctorId = typeof req.query.doctorId === 'string' ? req.query.doctorId.trim() : '';

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (patientId) {
      conditions.push('UPPER(a.patientId) LIKE UPPER(?)');
      params.push(`%${patientId}%`);
    }
    if (hospitalId) {
      conditions.push('a.hospitalId = ?');
      params.push(hospitalId);
    }
    if (doctorId) {
      conditions.push('a.doctorId = ?');
      params.push(doctorId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT a.*, p.fullName AS patientName, h.hospitalName, d.doctorName, d.specialization
         FROM Appointments a
         JOIN Patients p ON a.patientId = p.patientId
         JOIN Hospitals h ON a.hospitalId = h.hospitalId
         JOIN Doctors d ON a.doctorId = d.doctorId
         ${whereClause}
         ORDER BY a.appointmentDate ASC, a.createdAt DESC`
      )
      .all(...params);

    res.json(rows);
  });

  app.post('/api/appointments', (req, res) => {
    const { patientId, hospitalId, doctorId, appointmentDate, appointmentTime, reason } = req.body ?? {};

    if (!patientId || !hospitalId || !doctorId || !appointmentDate || !appointmentTime) {
      res.status(400).json({ error: 'Please complete Patient, Hospital, Doctor, Date, and Time Slot fields.' });
      return;
    }
    if (!reason || String(reason).trim().length < 2) {
      res.status(400).json({ error: 'Please enter a valid Reason for Appointment.' });
      return;
    }
    if (!APPOINTMENT_TIME_SLOTS.includes(appointmentTime)) {
      res.status(400).json({ error: 'Please select a valid predefined appointment time slot.' });
      return;
    }

    const parsedHospitalId = Number(hospitalId);

    // Atomic transaction with BEGIN IMMEDIATE to prevent concurrent double-booking
    db.exec('BEGIN IMMEDIATE');
    try {
      const patient = db
        .prepare('SELECT patientId, fullName FROM Patients WHERE patientId = ?')
        .get(String(patientId).trim()) as { patientId: string; fullName: string } | undefined;

      if (!patient) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: 'Only registered patients can book appointments. Please register the patient first.' });
        return;
      }

      const doctor = db
        .prepare(
          `SELECT d.doctorId, d.doctorName, d.specialization, d.hospitalId, h.hospitalName
           FROM Doctors d
           JOIN Hospitals h ON d.hospitalId = h.hospitalId
           WHERE d.doctorId = ?`
        )
        .get(String(doctorId).trim()) as
        | { doctorId: string; doctorName: string; specialization: string; hospitalId: number; hospitalName: string }
        | undefined;

      if (!doctor || doctor.hospitalId !== parsedHospitalId) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: 'Selected doctor is not assigned to the selected hospital.' });
        return;
      }

      const slotState = getSlotStatusesForDoctorDate(doctor.doctorId, String(appointmentDate).trim());
      if (slotState.allBooked) {
        db.exec('ROLLBACK');
        res.status(409).json({
          error: 'No appointments available for this doctor on the selected date. Please choose another date or doctor.',
          slots: slotState.slots,
          allBooked: true,
        });
        return;
      }

      const conflict = db
        .prepare(
          `SELECT appointmentId FROM Appointments
           WHERE doctorId = ? AND appointmentDate = ? AND appointmentTime = ? AND appointmentStatus = 'Confirmed'`
        )
        .get(doctor.doctorId, String(appointmentDate).trim(), appointmentTime);

      if (conflict) {
        db.exec('ROLLBACK');
        res.status(409).json({
          error: 'Sorry! This appointment slot is already booked. Please select another available time.',
          slots: slotState.slots,
          allBooked: slotState.allBooked,
        });
        return;
      }

      const appointmentId = generateNextId('APT', 'Appointments', 'appointmentId', 5001);
      const createdAt = new Date().toISOString();

      db.prepare(
        `INSERT INTO Appointments
         (appointmentId, patientId, hospitalId, doctorId, appointmentDate, appointmentTime, reason, appointmentStatus, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)`
      ).run(
        appointmentId,
        patient.patientId,
        parsedHospitalId,
        doctor.doctorId,
        String(appointmentDate).trim(),
        appointmentTime,
        String(reason).trim(),
        createdAt
      );

      db.exec('COMMIT');

      const created = db
        .prepare(
          `SELECT a.*, p.fullName AS patientName, h.hospitalName, d.doctorName, d.specialization
           FROM Appointments a
           JOIN Patients p ON a.patientId = p.patientId
           JOIN Hospitals h ON a.hospitalId = h.hospitalId
           JOIN Doctors d ON a.doctorId = d.doctorId
           WHERE a.appointmentId = ?`
        )
        .get(appointmentId);

      res.status(201).json(created);
    } catch (err: unknown) {
      db.exec('ROLLBACK');
      const message = err instanceof Error ? err.message : '';
      if (message.includes('UNIQUE') || message.includes('idx_active_doctor_slot')) {
        const slotState = getSlotStatusesForDoctorDate(String(doctorId).trim(), String(appointmentDate).trim());
        res.status(409).json({
          error: 'Sorry! This appointment slot is already booked. Please select another available time.',
          slots: slotState.slots,
          allBooked: slotState.allBooked,
        });
        return;
      }
      console.error('Booking error:', err);
      res.status(500).json({ error: 'Failed to book appointment due to a server error.' });
    }
  });

  app.patch('/api/appointments/:appointmentId/status', (req, res) => {
    const appointmentId = req.params.appointmentId.trim();
    const { status } = req.body ?? {};
    if (!['Confirmed', 'Cancelled', 'Completed'].includes(status)) {
      res.status(400).json({ error: 'Invalid appointment status.' });
      return;
    }

    const existing = db
      .prepare('SELECT * FROM Appointments WHERE appointmentId = ?')
      .get(appointmentId) as
      | { doctorId: string; appointmentDate: string; appointmentTime: string; appointmentStatus: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    try {
      db.prepare('UPDATE Appointments SET appointmentStatus = ? WHERE appointmentId = ?').run(status, appointmentId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        res.status(409).json({
          error: 'Sorry! This appointment slot is already booked. Please select another available time.',
        });
        return;
      }
      throw err;
    }

    const updated = db
      .prepare(
        `SELECT a.*, p.fullName AS patientName, h.hospitalName, d.doctorName, d.specialization
         FROM Appointments a
         JOIN Patients p ON a.patientId = p.patientId
         JOIN Hospitals h ON a.hospitalId = h.hospitalId
         JOIN Doctors d ON a.doctorId = d.doctorId
         WHERE a.appointmentId = ?`
      )
      .get(appointmentId);
    res.json(updated);
  });

  // 5. Emergency Patient Priority Queue (Min-Heap ordered)
  app.get('/api/emergency', (_req, res) => {
    const waiting = db
      .prepare(
        `SELECT * FROM EmergencyPatients
         WHERE status = 'Waiting'
         ORDER BY priorityLevel ASC, arrivalOrder ASC`
      )
      .all();
    const served = db
      .prepare(
        `SELECT * FROM EmergencyPatients
         WHERE status = 'Served'
         ORDER BY createdAt DESC
         LIMIT 15`
      )
      .all();
    res.json({ waiting, served });
  });

  app.post('/api/emergency', (req, res) => {
    const { patientName, age, gender, phone, symptoms, priority } = req.body ?? {};
    if (!patientName || String(patientName).trim().length < 2) {
      res.status(400).json({ error: 'Emergency patient name is required.' });
      return;
    }
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 130) {
      res.status(400).json({ error: 'Age must be between 1 and 130.' });
      return;
    }
    if (!['Male', 'Female', 'Other'].includes(gender)) {
      res.status(400).json({ error: 'Please select Gender.' });
      return;
    }
    if (!phone || !isValidPhone(String(phone).trim())) {
      res.status(400).json({ error: 'Please enter a valid Phone Number.' });
      return;
    }
    if (!symptoms || String(symptoms).trim().length < 2) {
      res.status(400).json({ error: 'Please describe the emergency symptoms.' });
      return;
    }
    if (!['Critical', 'High', 'Medium', 'Low'].includes(priority)) {
      res.status(400).json({ error: 'Please select a valid Emergency Priority.' });
      return;
    }

    const typedPriority = priority as EmergencyPriority;
    const priorityLevel = PRIORITY_WEIGHT[typedPriority];
    const maxOrderRow = db
      .prepare('SELECT COALESCE(MAX(arrivalOrder), 0) AS maxOrder FROM EmergencyPatients')
      .get() as { maxOrder: number };
    const arrivalOrder = maxOrderRow.maxOrder + 1;
    const emergencyId = generateNextId('EMG', 'EmergencyPatients', 'emergencyId', 101);
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO EmergencyPatients
       (emergencyId, patientName, age, gender, phone, symptoms, priority, priorityLevel, arrivalOrder, status, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Waiting', ?)`
    ).run(
      emergencyId,
      String(patientName).trim(),
      parsedAge,
      gender,
      String(phone).trim(),
      String(symptoms).trim(),
      typedPriority,
      priorityLevel,
      arrivalOrder,
      createdAt
    );

    const inserted = db.prepare('SELECT * FROM EmergencyPatients WHERE emergencyId = ?').get(emergencyId);
    res.status(201).json(inserted);
  });

  app.post('/api/emergency/serve', (_req, res) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const next = db
        .prepare(
          `SELECT * FROM EmergencyPatients
           WHERE status = 'Waiting'
           ORDER BY priorityLevel ASC, arrivalOrder ASC
           LIMIT 1`
        )
        .get() as { emergencyId: string } | undefined;

      if (!next) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'No emergency patients are currently waiting in the priority queue.' });
        return;
      }

      db.prepare("UPDATE EmergencyPatients SET status = 'Served' WHERE emergencyId = ?").run(next.emergencyId);
      const servedPatient = db
        .prepare('SELECT * FROM EmergencyPatients WHERE emergencyId = ?')
        .get(next.emergencyId);
      db.exec('COMMIT');
      res.json(servedPatient);
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  });

  // 6. Normal Patient Waiting Queue (FIFO)
  app.get('/api/normal-queue', (_req, res) => {
    const waiting = db
      .prepare(
        `SELECT * FROM NormalQueue
         WHERE status = 'Waiting'
         ORDER BY arrivalOrder ASC`
      )
      .all();
    const served = db
      .prepare(
        `SELECT * FROM NormalQueue
         WHERE status = 'Served'
         ORDER BY arrivalOrder DESC
         LIMIT 15`
      )
      .all();
    res.json({ waiting, served });
  });

  app.post('/api/normal-queue', (req, res) => {
    const { patientId, patientName, phone, reason } = req.body ?? {};
    let resolvedName = typeof patientName === 'string' ? patientName.trim() : '';
    let resolvedPhone = typeof phone === 'string' ? phone.trim() : '';
    let resolvedPatientId: string | null = null;

    if (patientId && String(patientId).trim()) {
      const found = db
        .prepare('SELECT * FROM Patients WHERE patientId = ?')
        .get(String(patientId).trim()) as { patientId: string; fullName: string; phone: string } | undefined;
      if (!found) {
        res.status(404).json({ error: 'Selected registered Patient ID was not found.' });
        return;
      }
      resolvedPatientId = found.patientId;
      resolvedName = found.fullName;
      resolvedPhone = found.phone;
    }

    if (!resolvedName || resolvedName.length < 2) {
      res.status(400).json({ error: 'Patient Name is required.' });
      return;
    }
    if (!resolvedPhone || !isValidPhone(resolvedPhone)) {
      res.status(400).json({ error: 'Please provide a valid Phone Number.' });
      return;
    }
    if (!reason || String(reason).trim().length < 2) {
      res.status(400).json({ error: 'Please enter the Visit Reason.' });
      return;
    }

    const maxOrderRow = db
      .prepare('SELECT COALESCE(MAX(arrivalOrder), 0) AS maxOrder FROM NormalQueue')
      .get() as { maxOrder: number };
    const arrivalOrder = maxOrderRow.maxOrder + 1;
    const queueId = generateNextId('QUE', 'NormalQueue', 'queueId', 101);
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO NormalQueue (queueId, patientId, patientName, phone, reason, arrivalOrder, status, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, 'Waiting', ?)`
    ).run(queueId, resolvedPatientId, resolvedName, resolvedPhone, String(reason).trim(), arrivalOrder, createdAt);

    const created = db.prepare('SELECT * FROM NormalQueue WHERE queueId = ?').get(queueId);
    res.status(201).json(created);
  });

  app.post('/api/normal-queue/serve', (_req, res) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const next = db
        .prepare(
          `SELECT * FROM NormalQueue
           WHERE status = 'Waiting'
           ORDER BY arrivalOrder ASC
           LIMIT 1`
        )
        .get() as { queueId: string } | undefined;

      if (!next) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'Normal waiting queue is empty.' });
        return;
      }

      db.prepare("UPDATE NormalQueue SET status = 'Served' WHERE queueId = ?").run(next.queueId);
      const servedEntry = db.prepare('SELECT * FROM NormalQueue WHERE queueId = ?').get(next.queueId);
      db.exec('COMMIT');
      res.json(servedEntry);
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  });

  // 7. Patient Records (Visit History)
  app.get('/api/records', (req, res) => {
    const patientId = typeof req.query.patientId === 'string' ? req.query.patientId.trim() : '';
    if (patientId) {
      const rows = db
        .prepare(
          `SELECT r.*, p.fullName AS patientName
           FROM PatientRecords r
           JOIN Patients p ON r.patientId = p.patientId
           WHERE UPPER(r.patientId) LIKE UPPER(?)
           ORDER BY r.appointmentDate DESC, r.createdAt DESC`
        )
        .all(`%${patientId}%`);
      res.json(rows);
      return;
    }
    const rows = db
      .prepare(
        `SELECT r.*, p.fullName AS patientName
         FROM PatientRecords r
         JOIN Patients p ON r.patientId = p.patientId
         ORDER BY r.appointmentDate DESC, r.createdAt DESC`
      )
      .all();
    res.json(rows);
  });

  app.post('/api/records', (req, res) => {
    const { patientId, hospitalName, doctorName, appointmentDate, diagnosis, treatmentDetails } = req.body ?? {};
    if (!patientId || !hospitalName || !doctorName || !appointmentDate || !diagnosis || !treatmentDetails) {
      res.status(400).json({ error: 'All patient record fields are required.' });
      return;
    }

    const patient = db
      .prepare('SELECT patientId, fullName FROM Patients WHERE patientId = ?')
      .get(String(patientId).trim()) as { patientId: string; fullName: string } | undefined;

    if (!patient) {
      res.status(404).json({ error: 'Patient ID not found. Please register the patient first.' });
      return;
    }

    const recordId = generateNextId('REC', 'PatientRecords', 'recordId', 3001);
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO PatientRecords
       (recordId, patientId, hospitalName, doctorName, appointmentDate, diagnosis, treatmentDetails, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      recordId,
      patient.patientId,
      String(hospitalName).trim(),
      String(doctorName).trim(),
      String(appointmentDate).trim(),
      String(diagnosis).trim(),
      String(treatmentDetails).trim(),
      createdAt
    );

    const created = db
      .prepare(
        `SELECT r.*, p.fullName AS patientName
         FROM PatientRecords r
         JOIN Patients p ON r.patientId = p.patientId
         WHERE r.recordId = ?`
      )
      .get(recordId);

    res.status(201).json(created);
  });

  // 8. Exportable Java + MySQL Source Files Explorer Endpoint
  app.get('/api/source-files', (_req, res) => {
    const files: Array<{
      path: string;
      category: 'Database' | 'Java Backend';
      language: 'sql' | 'java';
      content: string;
    }> = [];

    const sqlPath = path.resolve(process.cwd(), 'database/HospitalDB.sql');
    if (fs.existsSync(sqlPath)) {
      files.push({
        path: 'database/HospitalDB.sql',
        category: 'Database',
        language: 'sql',
        content: fs.readFileSync(sqlPath, 'utf-8'),
      });
    }

    const javaDir = path.resolve(process.cwd(), 'java-backend/src/com/smarthospital');
    if (fs.existsSync(javaDir)) {
      const entries = fs.readdirSync(javaDir).sort();
      for (const file of entries) {
        if (file.endsWith('.java')) {
          files.push({
            path: `java-backend/src/com/smarthospital/${file}`,
            category: 'Java Backend',
            language: 'java',
            content: fs.readFileSync(path.join(javaDir, file), 'utf-8'),
          });
        }
      }
    }

    res.json(files);
  });

  // Vite middleware for dev, static serving for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Hospital Management System running at http://localhost:${PORT}`);
  });
}

startServer();
