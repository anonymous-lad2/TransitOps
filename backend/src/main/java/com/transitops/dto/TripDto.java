package com.transitops.dto;

import com.transitops.entity.TripStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.Date;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TripDto extends OrgScopedDto {

    @NotBlank
    private String source;

    @NotBlank
    private String destination;

    private String vehicleId;
    private String vehicleName;
    private String vehicleRegistrationNumber;

    private String driverId;
    private String driverName;
    private String driverLicenseNumber;

    @NotNull
    @DecimalMin("0.01")
    private BigDecimal cargoWeight;

    @DecimalMin("0")
    private BigDecimal plannedDistance;

    @DecimalMin("0")
    private BigDecimal actualDistance;

    private TripStatus status;

    @DecimalMin("0")
    private BigDecimal startOdometer;

    @DecimalMin("0")
    private BigDecimal endOdometer;

    @DecimalMin("0")
    private BigDecimal fuelConsumed;

    @DecimalMin("0")
    private BigDecimal revenue;

    private Date dispatchedAt;
    private Date completedAt;
}
