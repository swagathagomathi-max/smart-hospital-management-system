package com.smarthospital;

import java.sql.*;
import java.util.ArrayList;

public class DoctorManager {
    private final ArrayList<Doctor> doctorList = new ArrayList<>();

    public ArrayList<Doctor> getAllDoctors() throws SQLException {
        doctorList.clear();
        String sql = """
            SELECT d.doctorId, d.doctorName, d.specialization, d.hospitalId, h.hospitalName, d.availability
            FROM Doctors d
            JOIN Hospitals h ON d.hospitalId = h.hospitalId
            ORDER BY h.hospitalId ASC, d.doctorId ASC
            """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                doctorList.add(new Doctor(
                    rs.getString("doctorId"),
                    rs.getString("doctorName"),
                    rs.getString("specialization"),
                    rs.getInt("hospitalId"),
                    rs.getString("hospitalName"),
                    rs.getString("availability")
                ));
            }
        }
        return new ArrayList<>(doctorList);
    }

    /**
     * Dynamically filters doctors assigned exclusively to the selected hospital.
     */
    public ArrayList<Doctor> getDoctorsByHospital(int hospitalId) throws SQLException {
        if (doctorList.isEmpty()) getAllDoctors();
        ArrayList<Doctor> filtered = new ArrayList<>();
        for (Doctor d : doctorList) {
            if (d.getHospitalId() == hospitalId) {
                filtered.add(d);
            }
        }
        return filtered;
    }

    public Doctor findDoctorById(String doctorId) throws SQLException {
        if (doctorList.isEmpty()) getAllDoctors();
        for (Doctor d : doctorList) {
            if (d.getDoctorId().equalsIgnoreCase(doctorId)) {
                return d;
            }
        }
        return null;
    }
}
