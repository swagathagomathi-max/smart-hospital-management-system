-- =============================================================================
-- SMART HOSPITAL MANAGEMENT SYSTEM - MYSQL DATABASE SCRIPT
-- Database: HospitalDB
-- Note: Predefined hospitals and fictional sample doctors are inserted.
--       Patients, Appointments, PatientRecords, and EmergencyPatients start empty.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS HospitalDB;
USE HospitalDB;

-- 1. Hospitals Table
CREATE TABLE IF NOT EXISTS Hospitals (
    hospitalId INT AUTO_INCREMENT PRIMARY KEY,
    hospitalCode VARCHAR(20) NOT NULL UNIQUE,
    hospitalName VARCHAR(120) NOT NULL UNIQUE,
    location VARCHAR(150) NOT NULL,
    specializations VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- 2. Doctors Table (Fictional sample doctors for demonstration)
CREATE TABLE IF NOT EXISTS Doctors (
    doctorId VARCHAR(20) PRIMARY KEY,
    doctorName VARCHAR(100) NOT NULL,
    specialization VARCHAR(80) NOT NULL,
    hospitalId INT NOT NULL,
    availability VARCHAR(100) NOT NULL,
    CONSTRAINT fk_doctor_hospital
        FOREIGN KEY (hospitalId) REFERENCES Hospitals(hospitalId)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Patients Table (Initially empty)
CREATE TABLE IF NOT EXISTS Patients (
    patientId VARCHAR(20) PRIMARY KEY,
    fullName VARCHAR(100) NOT NULL,
    age INT NOT NULL CHECK (age > 0 AND age <= 130),
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(120) NOT NULL,
    address VARCHAR(255) NOT NULL,
    healthProblem VARCHAR(255) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Appointments Table (Initially empty)
-- Uses a generated column `activeDoctorId` that is non-NULL ONLY when
-- appointmentStatus = 'Confirmed'. This enforces a strict MySQL UNIQUE
-- constraint preventing double-booking while automatically releasing slots
-- when an appointment is Cancelled or Completed.
CREATE TABLE IF NOT EXISTS Appointments (
    appointmentId VARCHAR(20) PRIMARY KEY,
    patientId VARCHAR(20) NOT NULL,
    hospitalId INT NOT NULL,
    doctorId VARCHAR(20) NOT NULL,
    appointmentDate DATE NOT NULL,
    appointmentTime VARCHAR(30) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    appointmentStatus ENUM('Confirmed', 'Cancelled', 'Completed') NOT NULL DEFAULT 'Confirmed',
    activeDoctorId VARCHAR(20) GENERATED ALWAYS AS (
        IF(appointmentStatus = 'Confirmed', doctorId, NULL)
    ) STORED,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_appt_patient FOREIGN KEY (patientId) REFERENCES Patients(patientId) ON DELETE CASCADE,
    CONSTRAINT fk_appt_hospital FOREIGN KEY (hospitalId) REFERENCES Hospitals(hospitalId) ON DELETE CASCADE,
    CONSTRAINT fk_appt_doctor FOREIGN KEY (doctorId) REFERENCES Doctors(doctorId) ON DELETE CASCADE,
    CONSTRAINT uq_active_doctor_slot UNIQUE (activeDoctorId, appointmentDate, appointmentTime)
) ENGINE=InnoDB;

-- 5. PatientRecords Table (Initially empty)
CREATE TABLE IF NOT EXISTS PatientRecords (
    recordId VARCHAR(20) PRIMARY KEY,
    patientId VARCHAR(20) NOT NULL,
    hospitalName VARCHAR(120) NOT NULL,
    doctorName VARCHAR(100) NOT NULL,
    appointmentDate DATE NOT NULL,
    diagnosis VARCHAR(255) NOT NULL,
    treatmentDetails TEXT NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_record_patient FOREIGN KEY (patientId) REFERENCES Patients(patientId) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. EmergencyPatients Table (Initially empty)
CREATE TABLE IF NOT EXISTS EmergencyPatients (
    emergencyId VARCHAR(20) PRIMARY KEY,
    patientName VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    phone VARCHAR(20) NOT NULL,
    symptoms VARCHAR(255) NOT NULL,
    priority ENUM('Critical', 'High', 'Medium', 'Low') NOT NULL,
    priorityLevel INT NOT NULL,
    arrivalOrder INT NOT NULL,
    status ENUM('Waiting', 'Served') NOT NULL DEFAULT 'Waiting',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =============================================================================
-- PREDEFINED HOSPITAL DATA (6 Hospitals)
-- =============================================================================
INSERT INTO Hospitals (hospitalCode, hospitalName, location, specializations) VALUES
('HOSP-101', 'Apollo Hospitals', 'Greams Road, Chennai', 'Cardiologist, Neurologist, Orthopedic, Dermatologist'),
('HOSP-102', 'KMCH Hospital', 'Avinashi Road, Coimbatore', 'Cardiologist, Pediatrician, Gynecologist, ENT Specialist'),
('HOSP-103', 'Ganga Hospital', 'Mettupalayam Road, Coimbatore', 'Orthopedic, Neurologist, General Physician, Cardiologist'),
('HOSP-104', 'PSG Hospitals', 'Peelamedu, Coimbatore', 'Pediatrician, Gynecologist, Dermatologist, ENT Specialist'),
('HOSP-105', 'Kovai Medical Center', 'Sitra, Coimbatore', 'Cardiologist, Orthopedic, ENT Specialist, Pediatrician'),
('HOSP-106', 'Government Medical College Hospital', 'Trichy Road, Coimbatore', 'General Physician, Gynecologist, Neurologist, Dermatologist');

-- =============================================================================
-- PREDEFINED SAMPLE DOCTORS (Fictional Names for Demonstration)
-- =============================================================================
INSERT INTO Doctors (doctorId, doctorName, specialization, hospitalId, availability) VALUES
-- Apollo Hospitals (hospitalId = 1)
('DOC-101', 'Dr. Arun Kumar', 'Cardiologist', 1, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-102', 'Dr. Meera Nair', 'Neurologist', 1, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-103', 'Dr. Vikram Rao', 'Orthopedic', 1, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-104', 'Dr. Sneha Iyer', 'Dermatologist', 1, 'Mon - Sat · 09:00 AM - 04:00 PM'),

-- KMCH Hospital (hospitalId = 2)
('DOC-201', 'Dr. Karthik Subramanian', 'Cardiologist', 2, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-202', 'Dr. Priya Menon', 'Pediatrician', 2, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-203', 'Dr. Ananya Krishnan', 'Gynecologist', 2, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-204', 'Dr. Rajeshwari Devi', 'ENT Specialist', 2, 'Mon - Sat · 09:00 AM - 04:00 PM'),

-- Ganga Hospital (hospitalId = 3)
('DOC-301', 'Dr. Siddharth Verma', 'Orthopedic', 3, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-302', 'Dr. Deepak Sharma', 'Neurologist', 3, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-303', 'Dr. Kavitha Balaji', 'General Physician', 3, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-304', 'Dr. Arvind Narayan', 'Cardiologist', 3, 'Mon - Sat · 09:00 AM - 04:00 PM'),

-- PSG Hospitals (hospitalId = 4)
('DOC-401', 'Dr. Nithya Sundaram', 'Pediatrician', 4, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-402', 'Dr. Lakshmi Narayanan', 'Gynecologist', 4, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-403', 'Dr. Hari Prasad', 'Dermatologist', 4, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-404', 'Dr. Sanjay Raghavan', 'ENT Specialist', 4, 'Mon - Sat · 09:00 AM - 04:00 PM'),

-- Kovai Medical Center (hospitalId = 5)
('DOC-501', 'Dr. Vivek Natarajan', 'Cardiologist', 5, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-502', 'Dr. Divya Sridhar', 'Orthopedic', 5, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-503', 'Dr. Mohan Raj', 'ENT Specialist', 5, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-504', 'Dr. Keerthana Prakash', 'Pediatrician', 5, 'Mon - Sat · 09:00 AM - 04:00 PM'),

-- Government Medical College Hospital (hospitalId = 6)
('DOC-601', 'Dr. Senthil Nathan', 'General Physician', 6, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-602', 'Dr. Revathi Mohan', 'Gynecologist', 6, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-603', 'Dr. Bharath Kumar', 'Neurologist', 6, 'Mon - Sat · 09:00 AM - 04:00 PM'),
('DOC-604', 'Dr. Janani Murugan', 'Dermatologist', 6, 'Mon - Sat · 09:00 AM - 04:00 PM');
