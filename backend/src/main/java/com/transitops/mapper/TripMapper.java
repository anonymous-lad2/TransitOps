package com.transitops.mapper;

import com.transitops.dto.TripDto;
import com.transitops.entity.Driver;
import com.transitops.entity.Trip;
import com.transitops.entity.TripStatus;
import com.transitops.entity.Vehicle;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
public class TripMapper {

    public TripDto toDto(Trip entity) {
        if (entity == null) {
            return null;
        }
        TripDto dto = new TripDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setOrganizationId(entity.getOrganizationId());
        dto.setCreatedByUserId(entity.getCreatedByUserId());
        dto.setSource(entity.getSource());
        dto.setDestination(entity.getDestination());
        dto.setCargoWeight(entity.getCargoWeight());
        dto.setPlannedDistance(entity.getPlannedDistance());
        dto.setActualDistance(entity.getActualDistance());
        dto.setStatus(entity.getStatus());
        dto.setStartOdometer(entity.getStartOdometer());
        dto.setEndOdometer(entity.getEndOdometer());
        dto.setFuelConsumed(entity.getFuelConsumed());
        dto.setRevenue(entity.getRevenue());
        dto.setDispatchedAt(entity.getDispatchedAt());
        dto.setCompletedAt(entity.getCompletedAt());

        if (entity.getVehicle() != null) {
            dto.setVehicleId(entity.getVehicle().getId());
            dto.setVehicleName(entity.getVehicle().getName());
            dto.setVehicleRegistrationNumber(entity.getVehicle().getRegistrationNumber());
        }
        if (entity.getDriver() != null) {
            dto.setDriverId(entity.getDriver().getId());
            dto.setDriverName(entity.getDriver().getName());
            dto.setDriverLicenseNumber(entity.getDriver().getLicenseNumber());
        }
        return dto;
    }

    public Trip toEntity(TripDto dto, Vehicle vehicle, Driver driver) {
        Trip entity = new Trip();
        apply(dto, entity, vehicle, driver);
        entity.setOrganizationId(dto.getOrganizationId());
        entity.setCreatedByUserId(dto.getCreatedByUserId());
        return entity;
    }

    public void apply(TripDto dto, Trip entity, Vehicle vehicle, Driver driver) {
        entity.setSource(dto.getSource());
        entity.setDestination(dto.getDestination());
        entity.setVehicle(vehicle);
        entity.setDriver(driver);
        entity.setCargoWeight(dto.getCargoWeight());
        entity.setPlannedDistance(dto.getPlannedDistance());
        entity.setActualDistance(dto.getActualDistance());
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : TripStatus.DRAFT);
        entity.setStartOdometer(dto.getStartOdometer());
        entity.setEndOdometer(dto.getEndOdometer());
        entity.setFuelConsumed(dto.getFuelConsumed());
        entity.setRevenue(dto.getRevenue() != null ? dto.getRevenue() : BigDecimal.ZERO);
        entity.setDispatchedAt(dto.getDispatchedAt());
        entity.setCompletedAt(dto.getCompletedAt());
    }
}
