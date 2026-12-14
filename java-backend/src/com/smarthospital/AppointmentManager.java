package com.smarthospital;

import java.sql.*;
import java.util.*;

/**
 * AppointmentManager enforces atomic transactional booking using JDBC
 * + database-level UNIQUE constraint on active confirmed slots so two
 * patients can never double-book the same doctor at the same date & time.
 */
public class AppointmentManager {
    public static final List<String> TIME_SLOTS = List.of(
        "09:00 AM - 09:30 AM",
        "09:30 AM - 10:00 AM",
        "10:00 AM - 10:30 AM",
        "10:30 AM - 11:00 AM",
        "11:00 AM - 11:30 AM",
        "11:30 AM - 12:00 PM",
        "02:00 PM - 02:30 PM",
        "02:30 PM - 03:00 PM",
        "03:00 PM - 03:30 PM",
        "03:30 PM - 04:00 PM"
    );

    public Map<String, Boolean> getSlotAvailability(String doctorId, String date) throws SQLException {
        Map<String, Boolean> availability = new LinkedHashMap<>();
        for (String slot : TIME_SLOTS) {
            availability.put(slot, true);
        }

        String sql = "SELECT appointmentTime FROM Appointments WHERE doctorId=? AND appointmentDate=? AND appointmentStatus='Confirmed'";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, doctorId);
            ps.setString(2, date);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    availability.put(rs.getString("appointmentTime"), false);
                }
            }
        }
        return availability;
    }

    public Appointment bookAppointment(String patientId, int hospitalId, String doctorId,
                                       String date, String timeSlot, String reason) throws SQLException {
        if (!TIME_SLOTS.contains(timeSlot)) {
            throw new IllegalArgumentException("Invalid appointment time slot.");
        }

        try (Connection conn = DatabaseConnection.getConnection()) {
            conn.setAutoCommit(false);
            conn.setTransactionIsolation(Connection.TRANSACTION_SERIALIZABLE);
            try {
                // Verify patient is registered
                String pCheck = "SELECT fullName FROM Patients WHERE patientId=?";
                try (PreparedStatement ps = conn.prepareStatement(pCheck)) {
                    ps.setString(1, patientId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) {
                            throw new IllegalStateException("Only registered patients can book appointments.");
                        }
                    }
                }

                // Verify doctor belongs to selected hospital
                String dCheck = "SELECT hospitalId FROM Doctors WHERE doctorId=?";
                try (PreparedStatement ps = conn.prepareStatement(dCheck)) {
                    ps.setString(1, doctorId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next() || rs.getInt("hospitalId") != hospitalId) {
                            throw new IllegalStateException("Selected doctor is not assigned to the selected hospital.");
                        }
                    }
                }

                // Lock and check existing active booking for this doctor/date/time
                String slotLockSql = """
                    SELECT appointmentId FROM Appointments
                    WHERE doctorId=? AND appointmentDate=? AND appointmentTime=? AND appointmentStatus='Confirmed'
                    FOR UPDATE
                    """;
                try (PreparedStatement ps = conn.prepareStatement(slotLockSql)) {
                    ps.setString(1, doctorId);
                    ps.setString(2, date);
                    ps.setString(3, timeSlot);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) {
                            throw new IllegalStateException("Sorry! This appointment slot is already booked. Please select another available time.");
                        }
                    }
                }

                String appointmentId = "APT-" + (5000 + new Random().nextInt(4999));
                String insertSql = """
                    INSERT INTO Appointments
                    (appointmentId, patientId, hospitalId, doctorId, appointmentDate, appointmentTime, reason, appointmentStatus)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'Confirmed')
                    """;
                try (PreparedStatement ps = conn.prepareStatement(insertSql)) {
                    ps.setString(1, appointmentId);
                    ps.setString(2, patientId);
                    ps.setInt(3, hospitalId);
                    ps.setString(4, doctorId);
                    ps.setString(5, date);
                    ps.setString(6, timeSlot);
                    ps.setString(7, reason);
                    ps.executeUpdate();
                }

                conn.commit();
                return getAppointmentById(appointmentId);
            } catch (SQLException e) {
                conn.rollback();
                if (e.getErrorCode() == 1062) {
                    throw new IllegalStateException("Sorry! This appointment slot is already booked. Please select another available time.");
                }
                throw e;
            } catch (RuntimeException e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public boolean cancelAppointment(String appointmentId) throws SQLException {
        String sql = "UPDATE Appointments SET appointmentStatus='Cancelled' WHERE appointmentId=?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, appointmentId);
            return ps.executeUpdate() > 0;
        }
    }

    public Appointment getAppointmentById(String appointmentId) throws SQLException {
        String sql = """
            SELECT a.*, p.fullName AS patientName, h.hospitalName, d.doctorName, d.specialization
            FROM Appointments a
            JOIN Patients p ON a.patientId = p.patientId
            JOIN Hospitals h ON a.hospitalId = h.hospitalId
            JOIN Doctors d ON a.doctorId = d.doctorId
            WHERE a.appointmentId = ?
            """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, appointmentId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapAppointment(rs);
                }
            }
        }
        return null;
    }

    public ArrayList<Appointment> getAllAppointmentsSortedByDate() throws SQLException {
        ArrayList<Appointment> list = new ArrayList<>();
        String sql = """
            SELECT a.*, p.fullName AS patientName, h.hospitalName, d.doctorName, d.specialization
            FROM Appointments a
            JOIN Patients p ON a.patientId = p.patientId
            JOIN Hospitals h ON a.hospitalId = h.hospitalId
            JOIN Doctors d ON a.doctorId = d.doctorId
            """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapAppointment(rs));
            }
        }
        list.sort(Comparator.comparing(Appointment::getAppointmentDate)
            .thenComparing(Appointment::getAppointmentTime));
        return list;
    }

    private Appointment mapAppointment(ResultSet rs) throws SQLException {
        return new Appointment(
            rs.getString("appointmentId"),
            rs.getString("patientId"),
            rs.getString("patientName"),
            rs.getInt("hospitalId"),
            rs.getString("hospitalName"),
            rs.getString("doctorId"),
            rs.getString("doctorName"),
            rs.getString("specialization"),
            rs.getString("appointmentDate"),
            rs.getString("appointmentTime"),
            rs.getString("reason"),
            rs.getString("appointmentStatus")
        );
    }
}
