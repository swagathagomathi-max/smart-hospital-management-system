package com.smarthospital;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

/**
 * Console runner demonstrating all DSA modules + JDBC MySQL slot-locking rules.
 * Compile in VS Code:
 *   javac -cp ".;lib/mysql-connector-j.jar" -d out java-backend/src/com/smarthospital/*.java
 * Run:
 *   java -cp "out;lib/mysql-connector-j.jar" com.smarthospital.SmartHospitalDemo
 */
public class SmartHospitalDemo {
    public static void main(String[] args) {
        System.out.println("=== SMART HOSPITAL MANAGEMENT SYSTEM (JAVA + JDBC + DSA) ===");
        PatientManager patientManager = new PatientManager();
        HospitalManager hospitalManager = new HospitalManager();
        DoctorManager doctorManager = new DoctorManager();
        AppointmentManager appointmentManager = new AppointmentManager();
        EmergencyQueue emergencyQueue = new EmergencyQueue();
        NormalQueue normalQueue = new NormalQueue();

        try {
            List<Hospital> hospitals = hospitalManager.getAllHospitals();
            System.out.println("Loaded Hospitals (ArrayList + HashMap): " + hospitals.size());

            // Demonstrate Hospital -> Doctor dynamic filtering
            List<Doctor> apolloDoctors = doctorManager.getDoctorsByHospital(1);
            System.out.println("Apollo Hospitals Doctors: " + apolloDoctors.size());
            for (Doctor d : apolloDoctors) {
                System.out.println("  - " + d.getDoctorId() + ": " + d.getDoctorName() + " (" + d.getSpecialization() + ")");
            }

            // Demonstrate Patient Registration + HashMap & Binary Search
            Patient p1 = patientManager.registerPatient("Aarav Sharma", 34, "Male", "9876543210",
                "aarav@example.com", "12 Anna Nagar, Chennai", "Chest tightness");
            Patient p2 = patientManager.registerPatient("Divya Krishnan", 29, "Female", "9876501234",
                "divya@example.com", "45 Race Course Rd, Coimbatore", "Routine cardiac checkup");

            System.out.println("HashMap O(1) Lookup for " + p1.getPatientId() + ": "
                + patientManager.searchByIdHashMap(p1.getPatientId()).getFullName());
            System.out.println("Binary Search Lookup for " + p2.getPatientId() + ": "
                + patientManager.binarySearchById(p2.getPatientId()).getFullName());

            // Demonstrate Slot Booking & Conflict Prevention
            String date = "2026-12-15";
            String doctorId = "DOC-101"; // Dr. Arun Kumar
            String slot = "10:00 AM - 10:30 AM";

            Appointment apt = appointmentManager.bookAppointment(
                p1.getPatientId(), 1, doctorId, date, slot, "Cardiac consultation"
            );
            System.out.println("Booked Slot: " + apt.getAppointmentId() + " for " + apt.getPatientName() + " at " + slot);

            try {
                appointmentManager.bookAppointment(p2.getPatientId(), 1, doctorId, date, slot, "Follow-up");
            } catch (IllegalStateException conflict) {
                System.out.println("Double-booking blocked: " + conflict.getMessage());
            }

            Map<String, Boolean> remaining = appointmentManager.getSlotAvailability(doctorId, date);
            System.out.println("Remaining slot status for " + doctorId + " on " + date + ":");
            remaining.forEach((time, available) ->
                System.out.println("  " + time + " -> " + (available ? "Available" : "Booked"))
            );

            // Demonstrate Binary Min-Heap Emergency Queue
            emergencyQueue.insert(new EmergencyQueue.EmergencyPatient("EMG-1", "Rohan Das", 52, "Male", "9998887771", "Mild fever", "Low", 4, 1, "Waiting"));
            emergencyQueue.insert(new EmergencyQueue.EmergencyPatient("EMG-2", "Latha Menon", 64, "Female", "9998887772", "Severe chest pain", "Critical", 1, 2, "Waiting"));
            emergencyQueue.insert(new EmergencyQueue.EmergencyPatient("EMG-3", "Kiran Patel", 40, "Male", "9998887773", "Fractured wrist", "High", 2, 3, "Waiting"));
            System.out.println("Serving Highest Priority Emergency Patient: " + emergencyQueue.extractMin().patientName);

            // Demonstrate FIFO Normal Queue
            normalQueue.enqueue(new NormalQueue.WaitingEntry("QUE-1", p1.getPatientId(), p1.getFullName(), p1.getPhone(), "Lab Report"));
            normalQueue.enqueue(new NormalQueue.WaitingEntry("QUE-2", p2.getPatientId(), p2.getFullName(), p2.getPhone(), "BP Check"));
            System.out.println("Serving FIFO Normal Queue Patient: " + normalQueue.dequeue().patientName);
        } catch (SQLException ex) {
            System.err.println("Database connection error: " + ex.getMessage());
        }
    }
}
