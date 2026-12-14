package com.smarthospital;

import java.sql.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

/**
 * Manages Patients using:
 * 1. ArrayList<Patient> for ordered storage and traversal
 * 2. HashMap<String, Patient> for O(1) lookup by Patient ID
 * 3. Merge Sort & Binary Search on Patient ID
 * 4. JDBC persistence to MySQL HospitalDB.Patients
 */
public class PatientManager {
    private final ArrayList<Patient> patientList = new ArrayList<>();
    private final HashMap<String, Patient> patientIndex = new HashMap<>();

    public void loadFromDatabase() throws SQLException {
        patientList.clear();
        patientIndex.clear();
        String sql = "SELECT patientId, fullName, age, gender, phone, email, address, healthProblem FROM Patients ORDER BY createdAt DESC";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Patient p = new Patient(
                    rs.getString("patientId"),
                    rs.getString("fullName"),
                    rs.getInt("age"),
                    rs.getString("gender"),
                    rs.getString("phone"),
                    rs.getString("email"),
                    rs.getString("address"),
                    rs.getString("healthProblem")
                );
                patientList.add(p);
                patientIndex.put(p.getPatientId().toUpperCase(), p);
            }
        }
    }

    public Patient registerPatient(String fullName, int age, String gender, String phone,
                                   String email, String address, String healthProblem) throws SQLException {
        loadFromDatabase();
        String patientId = generateNextPatientId();
        String sql = "INSERT INTO Patients (patientId, fullName, age, gender, phone, email, address, healthProblem) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, patientId);
            ps.setString(2, fullName);
            ps.setInt(3, age);
            ps.setString(4, gender);
            ps.setString(5, phone);
            ps.setString(6, email);
            ps.setString(7, address);
            ps.setString(8, healthProblem);
            ps.executeUpdate();
        }
        Patient patient = new Patient(patientId, fullName, age, gender, phone, email, address, healthProblem);
        patientList.add(0, patient);
        patientIndex.put(patientId.toUpperCase(), patient);
        return patient;
    }

    public Patient searchByIdHashMap(String patientId) throws SQLException {
        if (patientIndex.isEmpty()) loadFromDatabase();
        return patientIndex.get(patientId.trim().toUpperCase());
    }

    /**
     * Binary Search over Merge-Sorted ArrayList by Patient ID
     */
    public Patient binarySearchById(String targetId) throws SQLException {
        if (patientList.isEmpty()) loadFromDatabase();
        List<Patient> sorted = mergeSortById(new ArrayList<>(patientList));
        String key = targetId.trim().toUpperCase();
        int low = 0, high = sorted.size() - 1;
        while (low <= high) {
            int mid = (low + high) >>> 1;
            int cmp = sorted.get(mid).getPatientId().toUpperCase().compareTo(key);
            if (cmp == 0) return sorted.get(mid);
            if (cmp < 0) low = mid + 1;
            else high = mid - 1;
        }
        return null;
    }

    public List<Patient> mergeSortById(List<Patient> list) {
        if (list.size() <= 1) return list;
        int mid = list.size() / 2;
        List<Patient> left = mergeSortById(new ArrayList<>(list.subList(0, mid)));
        List<Patient> right = mergeSortById(new ArrayList<>(list.subList(mid, list.size())));
        return merge(left, right);
    }

    private List<Patient> merge(List<Patient> left, List<Patient> right) {
        List<Patient> merged = new ArrayList<>();
        int i = 0, j = 0;
        while (i < left.size() && j < right.size()) {
            if (left.get(i).getPatientId().compareToIgnoreCase(right.get(j).getPatientId()) <= 0) {
                merged.add(left.get(i++));
            } else {
                merged.add(right.get(j++));
            }
        }
        while (i < left.size()) merged.add(left.get(i++));
        while (j < right.size()) merged.add(right.get(j++));
        return merged;
    }

    public boolean updatePatient(Patient updated) throws SQLException {
        String sql = "UPDATE Patients SET fullName=?, age=?, gender=?, phone=?, email=?, address=?, healthProblem=? WHERE patientId=?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, updated.getFullName());
            ps.setInt(2, updated.getAge());
            ps.setString(3, updated.getGender());
            ps.setString(4, updated.getPhone());
            ps.setString(5, updated.getEmail());
            ps.setString(6, updated.getAddress());
            ps.setString(7, updated.getHealthProblem());
            ps.setString(8, updated.getPatientId());
            int rows = ps.executeUpdate();
            if (rows > 0) {
                loadFromDatabase();
                return true;
            }
            return false;
        }
    }

    public boolean deletePatient(String patientId) throws SQLException {
        String sql = "DELETE FROM Patients WHERE patientId=?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, patientId);
            int rows = ps.executeUpdate();
            if (rows > 0) {
                loadFromDatabase();
                return true;
            }
            return false;
        }
    }

    private String generateNextPatientId() {
        int max = 1000;
        for (Patient p : patientList) {
            String digits = p.getPatientId().replaceAll("\\D+", "");
            if (!digits.isEmpty()) {
                max = Math.max(max, Integer.parseInt(digits));
            }
        }
        return "PAT-" + (max + 1);
    }

    public ArrayList<Patient> getAllPatients() throws SQLException {
        loadFromDatabase();
        return new ArrayList<>(patientList);
    }
}
