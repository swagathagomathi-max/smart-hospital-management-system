package com.smarthospital;

import java.sql.*;
import java.util.ArrayList;
import java.util.HashMap;

public class HospitalManager {
    private final ArrayList<Hospital> hospitals = new ArrayList<>();
    private final HashMap<Integer, Hospital> hospitalMap = new HashMap<>();

    public ArrayList<Hospital> getAllHospitals() throws SQLException {
        hospitals.clear();
        hospitalMap.clear();
        String sql = "SELECT hospitalId, hospitalCode, hospitalName, location, specializations FROM Hospitals ORDER BY hospitalId ASC";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Hospital h = new Hospital(
                    rs.getInt("hospitalId"),
                    rs.getString("hospitalCode"),
                    rs.getString("hospitalName"),
                    rs.getString("location"),
                    rs.getString("specializations")
                );
                hospitals.add(h);
                hospitalMap.put(h.getHospitalId(), h);
            }
        }
        return new ArrayList<>(hospitals);
    }

    public Hospital getHospitalById(int hospitalId) throws SQLException {
        if (hospitalMap.isEmpty()) getAllHospitals();
        return hospitalMap.get(hospitalId);
    }
}
