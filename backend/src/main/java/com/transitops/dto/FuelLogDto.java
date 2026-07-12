package com.transitops.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FuelLogDto extends OrgScopedDto {

    @NotBlank
    private String vehicleId;

    private String tripId;

    @NotNull
    @DecimalMin("0.01")
    private BigDecimal liters;

    @DecimalMin("0")
    private BigDecimal costPerLiter;

    @NotNull
    @DecimalMin("0")
    private BigDecimal totalCost;

    @DecimalMin("0")
    private BigDecimal odometerReading;

    @NotNull
    private LocalDate fuelDate;

    private String notes;
}
