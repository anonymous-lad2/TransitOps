package com.transitops.mapper;

import com.transitops.dto.FuelLogDto;
import com.transitops.entity.FuelLog;
import org.springframework.stereotype.Component;

@Component
public class FuelLogMapper {

    public FuelLogDto toDto(FuelLog entity) {
        if (entity == null) {
            return null;
        }
        FuelLogDto dto = new FuelLogDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setOrganizationId(entity.getOrganizationId());
        dto.setCreatedByUserId(entity.getCreatedByUserId());
        dto.setVehicleId(entity.getVehicleId());
        dto.setTripId(entity.getTripId());
        dto.setLiters(entity.getLiters());
        dto.setCostPerLiter(entity.getCostPerLiter());
        dto.setTotalCost(entity.getTotalCost());
        dto.setOdometerReading(entity.getOdometerReading());
        dto.setFuelDate(entity.getFuelDate());
        dto.setNotes(entity.getNotes());
        return dto;
    }

    public FuelLog toEntity(FuelLogDto dto) {
        FuelLog entity = new FuelLog();
        apply(dto, entity);
        entity.setOrganizationId(dto.getOrganizationId());
        entity.setCreatedByUserId(dto.getCreatedByUserId());
        return entity;
    }

    public void apply(FuelLogDto dto, FuelLog entity) {
        entity.setVehicleId(dto.getVehicleId());
        entity.setTripId(dto.getTripId());
        entity.setLiters(dto.getLiters());
        entity.setCostPerLiter(dto.getCostPerLiter());
        entity.setTotalCost(dto.getTotalCost());
        entity.setOdometerReading(dto.getOdometerReading());
        entity.setFuelDate(dto.getFuelDate());
        entity.setNotes(dto.getNotes());
    }
}
