package com.transitops.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "fuel_logs")
@Getter
@Setter
public class FuelLog extends OrgScopedEntity {

    @Column(name = "vehicle_id", nullable = false, length = 36)
    private String vehicleId;

    /** Optional link when fuel is recorded during trip completion. */
    @Column(name = "trip_id", length = 36)
    private String tripId;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal liters;

    @Column(name = "cost_per_liter", precision = 8, scale = 2)
    private BigDecimal costPerLiter;

    @Column(name = "total_cost", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalCost;

    @Column(name = "odometer_reading", precision = 10, scale = 2)
    private BigDecimal odometerReading;

    @Column(name = "fuel_date", nullable = false)
    private LocalDate fuelDate;

    @Column(length = 500)
    private String notes;
}
