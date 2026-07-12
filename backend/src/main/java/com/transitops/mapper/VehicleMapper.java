package com.transitops.mapper;

import com.transitops.dto.VehicleCreateRequest;
import com.transitops.dto.VehicleDto;
import com.transitops.dto.VehicleUpdateRequest;
import com.transitops.entity.Vehicle;
import com.transitops.entity.VehicleStatus;
import java.math.BigDecimal;

public final class VehicleMapper {

    private VehicleMapper() {}

    public static VehicleDto toDto(Vehicle entity) {
        VehicleDto dto = new VehicleDto();
        dto.setId(entity.getId());
        dto.setOrgId(entity.getOrgId());
        dto.setUserId(entity.getUserId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setRegistrationNumber(entity.getRegistrationNumber());
        dto.setName(entity.getName());
        dto.setType(entity.getType());
        dto.setMaxLoadCapacity(entity.getMaxLoadCapacity());
        dto.setOdometer(entity.getOdometer());
        dto.setAcquisitionCost(entity.getAcquisitionCost());
        dto.setStatus(entity.getStatus());
        dto.setRegion(entity.getRegion());
        return dto;
    }

    public static Vehicle toEntity(VehicleCreateRequest request, Long orgId, Long userId) {
        Vehicle vehicle = new Vehicle();
        vehicle.setOrgId(orgId);
        vehicle.setUserId(userId);
        vehicle.setRegistrationNumber(request.getRegistrationNumber());
        vehicle.setName(request.getName());
        vehicle.setType(request.getType());
        vehicle.setMaxLoadCapacity(request.getMaxLoadCapacity());
        vehicle.setOdometer(request.getOdometer() != null ? request.getOdometer() : BigDecimal.ZERO);
        vehicle.setAcquisitionCost(request.getAcquisitionCost());
        vehicle.setStatus(request.getStatus() != null ? request.getStatus() : VehicleStatus.AVAILABLE);
        vehicle.setRegion(request.getRegion());
        return vehicle;
    }

    public static void applyUpdate(Vehicle entity, VehicleUpdateRequest request) {
        if (request.getRegistrationNumber() != null) {
            entity.setRegistrationNumber(request.getRegistrationNumber());
        }
        if (request.getName() != null) {
            entity.setName(request.getName());
        }
        if (request.getType() != null) {
            entity.setType(request.getType());
        }
        if (request.getMaxLoadCapacity() != null) {
            entity.setMaxLoadCapacity(request.getMaxLoadCapacity());
        }
        if (request.getOdometer() != null) {
            entity.setOdometer(request.getOdometer());
        }
        if (request.getAcquisitionCost() != null) {
            entity.setAcquisitionCost(request.getAcquisitionCost());
        }
        if (request.getStatus() != null) {
            entity.setStatus(request.getStatus());
        }
        if (request.getRegion() != null) {
            entity.setRegion(request.getRegion());
        }
    }
}
