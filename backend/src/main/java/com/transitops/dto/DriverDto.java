package com.transitops.dto;

import com.transitops.entity.DriverStatus;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DriverDto extends OrgScopedDto {

    @NotBlank
    private String name;

    @NotBlank
    private String licenseNumber;

    @NotBlank
    private String licenseCategory;

    @NotNull
    private LocalDate licenseExpiryDate;

    private String contactNumber;

    @DecimalMin("0.00")
    @DecimalMax("100.00")
    private BigDecimal safetyScore;

    private DriverStatus status;
}
