package com.smarthospital;

public class Patient {
    private String patientId;
    private String fullName;
    private int age;
    private String gender;
    private String phone;
    private String email;
    private String address;
    private String healthProblem;

    public Patient(String patientId, String fullName, int age, String gender,
                   String phone, String email, String address, String healthProblem) {
        this.patientId = patientId;
        this.fullName = fullName;
        this.age = age;
        this.gender = gender;
        this.phone = phone;
        this.email = email;
        this.address = address;
        this.healthProblem = healthProblem;
    }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public int getAge() { return age; }
    public void setAge(int age) { this.age = age; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getHealthProblem() { return healthProblem; }
    public void setHealthProblem(String healthProblem) { this.healthProblem = healthProblem; }
}
