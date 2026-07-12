package com.transitops.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "organization")
@Getter
@Setter
public class Organization extends BaseEntity {

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(length = 64)
    private String timezone = "Asia/Kolkata";

    @Column(length = 8)
    private String country = "IN";

    @Column(name = "mobile_number", length = 20)
    private String mobileNumber;

    @Column(length = 8)
    private String currency = "INR";

    @Column(name = "distance_unit", length = 8)
    private String distanceUnit = "km";
}
