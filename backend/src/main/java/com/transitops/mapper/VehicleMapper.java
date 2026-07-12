package com.transitops.mapper;

import com.transitops.dto.VehicleDto;
import com.transitops.entity.Vehicle;
<<<<<<< HEAD
import com.transitops.entity.VehicleStatus;
=======
import com.transitops.entity.status.VehicleStatus;
>>>>>>> origin/dev-uat
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
public class VehicleMapper {

    public VehicleDto toDto(Vehicle entity) {
        if (entity == null) {
            return null;
        }
        VehicleDto dto = new VehicleDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setOrganizationId(entity.getOrganizationId());
        dto.setCreatedByUserId(entity.getCreatedByUserId());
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

    public Vehicle toEntity(VehicleDto dto) {
        Vehicle entity = new Vehicle();
        apply(dto, entity);
        entity.setOrganizationId(dto.getOrganizationId());
        entity.setCreatedByUserId(dto.getCreatedByUserId());
        return entity;
    }

    public void apply(VehicleDto dto, Vehicle entity) {
        entity.setRegistrationNumber(dto.getRegistrationNumber());
        entity.setName(dto.getName());
        entity.setType(dto.getType());
        entity.setMaxLoadCapacity(dto.getMaxLoadCapacity());
        entity.setOdometer(dto.getOdometer() != null ? dto.getOdometer() : BigDecimal.ZERO);
        entity.setAcquisitionCost(dto.getAcquisitionCost());
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : VehicleStatus.AVAILABLE);
        entity.setRegion(dto.getRegion());
    }
}
