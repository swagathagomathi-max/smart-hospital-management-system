package com.smarthospital;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * EmergencyQueue implements a Priority Queue using a Binary Min-Heap.
 * Priority levels:
 *   1 = Critical (Highest)
 *   2 = High
 *   3 = Medium
 *   4 = Low
 * Ties are resolved by earlier arrivalOrder (FIFO within the same priority).
 */
public class EmergencyQueue {
    public static class EmergencyPatient {
        public final String emergencyId;
        public final String patientName;
        public final int age;
        public final String gender;
        public final String phone;
        public final String symptoms;
        public final String priority;
        public final int priorityLevel;
        public final int arrivalOrder;
        public String status;

        public EmergencyPatient(String emergencyId, String patientName, int age, String gender,
                                String phone, String symptoms, String priority,
                                int priorityLevel, int arrivalOrder, String status) {
            this.emergencyId = emergencyId;
            this.patientName = patientName;
            this.age = age;
            this.gender = gender;
            this.phone = phone;
            this.symptoms = symptoms;
            this.priority = priority;
            this.priorityLevel = priorityLevel;
            this.arrivalOrder = arrivalOrder;
            this.status = status;
        }
    }

    private final ArrayList<EmergencyPatient> heap = new ArrayList<>();

    private int compare(EmergencyPatient a, EmergencyPatient b) {
        if (a.priorityLevel != b.priorityLevel) {
            return Integer.compare(a.priorityLevel, b.priorityLevel);
        }
        return Integer.compare(a.arrivalOrder, b.arrivalOrder);
    }

    public void insert(EmergencyPatient patient) {
        heap.add(patient);
        heapifyUp(heap.size() - 1);
    }

    public EmergencyPatient extractMin() {
        if (heap.isEmpty()) return null;
        if (heap.size() == 1) return heap.remove(0);
        EmergencyPatient root = heap.get(0);
        heap.set(0, heap.remove(heap.size() - 1));
        heapifyDown(0);
        return root;
    }

    private void heapifyUp(int idx) {
        while (idx > 0) {
            int parent = (idx - 1) / 2;
            if (compare(heap.get(idx), heap.get(parent)) < 0) {
                swap(idx, parent);
                idx = parent;
            } else {
                break;
            }
        }
    }

    private void heapifyDown(int idx) {
        int n = heap.size();
        while (true) {
            int smallest = idx;
            int left = 2 * idx + 1;
            int right = 2 * idx + 2;
            if (left < n && compare(heap.get(left), heap.get(smallest)) < 0) {
                smallest = left;
            }
            if (right < n && compare(heap.get(right), heap.get(smallest)) < 0) {
                smallest = right;
            }
            if (smallest != idx) {
                swap(idx, smallest);
                idx = smallest;
            } else {
                break;
            }
        }
    }

    private void swap(int i, int j) {
        EmergencyPatient temp = heap.get(i);
        heap.set(i, heap.get(j));
        heap.set(j, temp);
    }

    public void loadWaitingFromDatabase() throws SQLException {
        heap.clear();
        String sql = "SELECT * FROM EmergencyPatients WHERE status='Waiting'";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                insert(new EmergencyPatient(
                    rs.getString("emergencyId"),
                    rs.getString("patientName"),
                    rs.getInt("age"),
                    rs.getString("gender"),
                    rs.getString("phone"),
                    rs.getString("symptoms"),
                    rs.getString("priority"),
                    rs.getInt("priorityLevel"),
                    rs.getInt("arrivalOrder"),
                    rs.getString("status")
                ));
            }
        }
    }

    public EmergencyPatient serveHighestPriority() throws SQLException {
        loadWaitingFromDatabase();
        EmergencyPatient next = extractMin();
        if (next == null) return null;
        String sql = "UPDATE EmergencyPatients SET status='Served' WHERE emergencyId=?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, next.emergencyId);
            ps.executeUpdate();
        }
        next.status = "Served";
        return next;
    }

    public List<EmergencyPatient> getOrderedSnapshot() {
        ArrayList<EmergencyPatient> copy = new ArrayList<>(heap);
        EmergencyQueue temp = new EmergencyQueue();
        for (EmergencyPatient p : copy) temp.insert(p);
        List<EmergencyPatient> ordered = new ArrayList<>();
        while (!temp.heap.isEmpty()) {
            ordered.add(temp.extractMin());
        }
        return ordered;
    }
}
