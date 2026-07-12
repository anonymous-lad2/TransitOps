package com.transitops.mapper;

import com.transitops.dto.DriverDto;
import com.transitops.entity.Driver;
import com.transitops.entity.DriverStatus;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
public class DriverMapper {

    public DriverDto toDto(Driver entity) {
        if (entity == null) {
            return null;
        }
        DriverDto dto = new DriverDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setOrganizationId(entity.getOrganizationId());
        dto.setCreatedByUserId(entity.getCreatedByUserId());
        dto.setName(entity.getName());
        dto.setLicenseNumber(entity.getLicenseNumber());
        dto.setLicenseCategory(entity.getLicenseCategory());
        dto.setLicenseExpiryDate(entity.getLicenseExpiryDate());
        dto.setContactNumber(entity.getContactNumber());
        dto.setSafetyScore(entity.getSafetyScore());
        dto.setStatus(entity.getStatus());
        return dto;
    }

    public Driver toEntity(DriverDto dto) {
        Driver entity = new Driver();
        apply(dto, entity);
        entity.setOrganizationId(dto.getOrganizationId());
        entity.setCreatedByUserId(dto.getCreatedByUserId());
        return entity;
    }

    public void apply(DriverDto dto, Driver entity) {
        entity.setName(dto.getName());
        entity.setLicenseNumber(dto.getLicenseNumber());
        entity.setLicenseCategory(dto.getLicenseCategory());
        entity.setLicenseExpiryDate(dto.getLicenseExpiryDate());
        entity.setContactNumber(dto.getContactNumber());
        entity.setSafetyScore(
                dto.getSafetyScore() != null ? dto.getSafetyScore() : new BigDecimal("100.00")
        );
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : DriverStatus.AVAILABLE);
    }
}
