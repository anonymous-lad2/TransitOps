package com.transitops.dto;

import com.transitops.entity.VehicleStatus;
import jakarta.validation.constraints.DecimalMin;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VehicleUpdateRequest {

    private String registrationNumber;

    private String name;

    private String type;

    @DecimalMin("0.01")
    private BigDecimal maxLoadCapacity;

    @DecimalMin("0")
    private BigDecimal odometer;

    @DecimalMin("0")
    private BigDecimal acquisitionCost;

    private VehicleStatus status;

    private String region;
}
