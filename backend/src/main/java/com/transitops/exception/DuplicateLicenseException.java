package com.transitops.exception;

public class DuplicateLicenseException extends RuntimeException {

    public DuplicateLicenseException(String licenseNumber) {
        super("Driver with license number already exists: " + licenseNumber);
    }
}
