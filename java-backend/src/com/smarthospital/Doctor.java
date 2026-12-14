package com.smarthospital;

public class Doctor {
    private String doctorId;
    private String doctorName;
    private String specialization;
    private int hospitalId;
    private String hospitalName;
    private String availability;

    public Doctor(String doctorId, String doctorName, String specialization,
                  int hospitalId, String hospitalName, String availability) {
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.specialization = specialization;
        this.hospitalId = hospitalId;
        this.hospitalName = hospitalName;
        this.availability = availability;
    }

    public String getDoctorId() { return doctorId; }
    public String getDoctorName() { return doctorName; }
    public String getSpecialization() { return specialization; }
    public int getHospitalId() { return hospitalId; }
    public String getHospitalName() { return hospitalName; }
    public String getAvailability() { return availability; }
}
