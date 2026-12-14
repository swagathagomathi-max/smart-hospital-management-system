package com.smarthospital;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * JDBC Database Connection Helper for MySQL HospitalDB.
 */
public class DatabaseConnection {
    private static final String URL = System.getenv().getOrDefault(
        "HOSPITAL_DB_URL",
        "jdbc:mysql://localhost:3306/HospitalDB?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
    );
    private static final String USER = System.getenv().getOrDefault("HOSPITAL_DB_USER", "root");
    private static final String PASSWORD = System.getenv().getOrDefault("HOSPITAL_DB_PASSWORD", "your_mysql_password");

    static {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            throw new RuntimeException("MySQL JDBC Driver not found. Add mysql-connector-j JAR to classpath.", e);
        }
    }

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}
