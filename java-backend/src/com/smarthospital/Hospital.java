package com.smarthospital;

public class Hospital {
    private int hospitalId;
    private String hospitalCode;
    private String hospitalName;
    private String location;
    private String specializations;

    public Hospital(int hospitalId, String hospitalCode, String hospitalName,
                    String location, String specializations) {
        this.hospitalId = hospitalId;
        this.hospitalCode = hospitalCode;
        this.hospitalName = hospitalName;
        this.location = location;
        this.specializations = specializations;
    }

    public int getHospitalId() { return hospitalId; }
    public String getHospitalCode() { return hospitalCode; }
    public String getHospitalName() { return hospitalName; }
    public String getLocation() { return location; }
    public String getSpecializations() { return specializations; }
}
