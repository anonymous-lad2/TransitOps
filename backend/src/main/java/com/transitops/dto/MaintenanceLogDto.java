package com.transitops.dto;

import com.transitops.entity.MaintenanceStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MaintenanceLogDto extends OrgScopedDto {

    @NotBlank
    private String vehicleId;

    private String vehicleName;
    private String vehicleRegistrationNumber;

    private String maintenanceType;

    private String description;

    @DecimalMin("0")
    private BigDecimal cost;

    private MaintenanceStatus status;

    @NotNull
    private LocalDate startDate;

    private LocalDate endDate;
}
