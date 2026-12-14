package com.smarthospital;

import java.util.ArrayList;
import java.util.LinkedList;
import java.util.List;
import java.util.Queue;

/**
 * NormalQueue implements a standard First-In-First-Out (FIFO) Queue
 * for non-emergency outpatient waiting lines.
 */
public class NormalQueue {
    public static class WaitingEntry {
        public final String queueId;
        public final String patientId;
        public final String patientName;
        public final String phone;
        public final String reason;

        public WaitingEntry(String queueId, String patientId, String patientName, String phone, String reason) {
            this.queueId = queueId;
            this.patientId = patientId;
            this.patientName = patientName;
            this.phone = phone;
            this.reason = reason;
        }
    }

    private final Queue<WaitingEntry> queue = new LinkedList<>();

    public void enqueue(WaitingEntry entry) {
        queue.offer(entry);
    }

    public WaitingEntry dequeue() {
        return queue.poll();
    }

    public WaitingEntry peek() {
        return queue.peek();
    }

    public int size() {
        return queue.size();
    }

    public List<WaitingEntry> getWaitingList() {
        return new ArrayList<>(queue);
    }
}
