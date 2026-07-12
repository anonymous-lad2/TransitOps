package com.transitops.dto;

import com.transitops.entity.VehicleStatus;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VehicleDto extends BaseDto {

    private String registrationNumber;
    private String name;
    private String type;
    private BigDecimal maxLoadCapacity;
    private BigDecimal odometer;
    private BigDecimal acquisitionCost;
    private VehicleStatus status;
    private String region;
}
