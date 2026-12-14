package com.smarthospital;

public class Appointment {
    private String appointmentId;
    private String patientId;
    private String patientName;
    private int hospitalId;
    private String hospitalName;
    private String doctorId;
    private String doctorName;
    private String specialization;
    private String appointmentDate;
    private String appointmentTime;
    private String reason;
    private String appointmentStatus;

    public Appointment(String appointmentId, String patientId, String patientName,
                       int hospitalId, String hospitalName, String doctorId,
                       String doctorName, String specialization, String appointmentDate,
                       String appointmentTime, String reason, String appointmentStatus) {
        this.appointmentId = appointmentId;
        this.patientId = patientId;
        this.patientName = patientName;
        this.hospitalId = hospitalId;
        this.hospitalName = hospitalName;
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.specialization = specialization;
        this.appointmentDate = appointmentDate;
        this.appointmentTime = appointmentTime;
        this.reason = reason;
        this.appointmentStatus = appointmentStatus;
    }

    public String getAppointmentId() { return appointmentId; }
    public String getPatientId() { return patientId; }
    public String getPatientName() { return patientName; }
    public int getHospitalId() { return hospitalId; }
    public String getHospitalName() { return hospitalName; }
    public String getDoctorId() { return doctorId; }
    public String getDoctorName() { return doctorName; }
    public String getSpecialization() { return specialization; }
    public String getAppointmentDate() { return appointmentDate; }
    public String getAppointmentTime() { return appointmentTime; }
    public String getReason() { return reason; }
    public String getAppointmentStatus() { return appointmentStatus; }
    public void setAppointmentStatus(String status) { this.appointmentStatus = status; }
}
