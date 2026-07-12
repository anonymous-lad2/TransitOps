package com.transitops.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(
        name = "drivers",
        uniqueConstraints = @UniqueConstraint(columnNames = {"organization_id", "license_number"})
)
@Getter
@Setter
public class Driver extends OrgScopedEntity {

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "license_number", nullable = false, length = 50)
    private String licenseNumber;

    @Column(name = "license_category", nullable = false, length = 20)
    private String licenseCategory;

    @Column(name = "license_expiry_date", nullable = false)
    private LocalDate licenseExpiryDate;

    @Column(name = "contact_number", length = 20)
    private String contactNumber;

    @Column(name = "safety_score", precision = 5, scale = 2)
    private BigDecimal safetyScore = new BigDecimal("100.00");

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DriverStatus status = DriverStatus.AVAILABLE;
}
