package com.transitops.entity;

<<<<<<< HEAD
=======
import com.transitops.entity.status.VehicleStatus;
>>>>>>> origin/dev-uat
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(
        name = "vehicles",
        uniqueConstraints = @UniqueConstraint(columnNames = {"organization_id", "registration_number"})
)
@Getter
@Setter
public class Vehicle extends OrgScopedEntity {

    @Column(name = "registration_number", nullable = false, length = 50)
    private String registrationNumber;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 50)
    private String type;

    @Column(name = "max_load_capacity", nullable = false, precision = 10, scale = 2)
    private BigDecimal maxLoadCapacity;

    @Column(precision = 10, scale = 2)
    private BigDecimal odometer = BigDecimal.ZERO;

    @Column(name = "acquisition_cost", nullable = false, precision = 12, scale = 2)
    private BigDecimal acquisitionCost;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VehicleStatus status = VehicleStatus.AVAILABLE;

    @Column(length = 100)
    private String region;
}
