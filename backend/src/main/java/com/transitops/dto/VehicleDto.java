package com.transitops.dto;

<<<<<<< HEAD
import com.transitops.entity.VehicleStatus;
=======
import com.transitops.entity.status.VehicleStatus;
>>>>>>> origin/dev-uat
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VehicleDto extends OrgScopedDto {

    @NotBlank
    private String registrationNumber;

    @NotBlank
    private String name;

    @NotBlank
    private String type;

    @NotNull
    @DecimalMin("0.01")
    private BigDecimal maxLoadCapacity;

    @DecimalMin("0")
    private BigDecimal odometer;

    @NotNull
    @DecimalMin("0")
    private BigDecimal acquisitionCost;

    private VehicleStatus status;

    private String region;
}
