package com.transitops.mapper;

import com.transitops.dto.MaintenanceLogDto;
import com.transitops.entity.MaintenanceLog;
import com.transitops.entity.MaintenanceStatus;
import com.transitops.entity.Vehicle;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
public class MaintenanceLogMapper {

    public MaintenanceLogDto toDto(MaintenanceLog entity) {
        if (entity == null) {
            return null;
        }
        MaintenanceLogDto dto = new MaintenanceLogDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setOrganizationId(entity.getOrganizationId());
        dto.setCreatedByUserId(entity.getCreatedByUserId());
        dto.setMaintenanceType(entity.getMaintenanceType());
        dto.setDescription(entity.getDescription());
        dto.setCost(entity.getCost());
        dto.setStatus(entity.getStatus());
        dto.setStartDate(entity.getStartDate());
        dto.setEndDate(entity.getEndDate());

        if (entity.getVehicle() != null) {
            dto.setVehicleId(entity.getVehicle().getId());
            dto.setVehicleName(entity.getVehicle().getName());
            dto.setVehicleRegistrationNumber(entity.getVehicle().getRegistrationNumber());
        }
        return dto;
    }

    public MaintenanceLog toEntity(MaintenanceLogDto dto, Vehicle vehicle) {
        MaintenanceLog entity = new MaintenanceLog();
        apply(dto, entity, vehicle);
        entity.setOrganizationId(dto.getOrganizationId());
        entity.setCreatedByUserId(dto.getCreatedByUserId());
        return entity;
    }

    public void apply(MaintenanceLogDto dto, MaintenanceLog entity, Vehicle vehicle) {
        entity.setVehicle(vehicle);
        entity.setMaintenanceType(dto.getMaintenanceType());
        entity.setDescription(dto.getDescription());
        entity.setCost(dto.getCost() != null ? dto.getCost() : BigDecimal.ZERO);
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : MaintenanceStatus.OPEN);
        entity.setStartDate(dto.getStartDate());
        entity.setEndDate(dto.getEndDate());
    }
}
