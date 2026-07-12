package com.transitops.mapper;

import com.transitops.dto.OrganizationDto;
import com.transitops.dto.OrganizationSettingsDto;
import com.transitops.entity.Organization;
import org.springframework.stereotype.Component;

@Component
public class OrganizationMapper {

    public OrganizationDto toDto(Organization entity) {
        if (entity == null) {
            return null;
        }
        OrganizationDto dto = new OrganizationDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setName(entity.getName());
        dto.setEnabled(entity.isEnabled());
        dto.setTimezone(entity.getTimezone());
        dto.setCountry(entity.getCountry());
        dto.setMobileNumber(entity.getMobileNumber());
        dto.setCurrency(entity.getCurrency());
        dto.setDistanceUnit(entity.getDistanceUnit());
        return dto;
    }

    public Organization toEntity(OrganizationDto dto) {
        Organization entity = new Organization();
        apply(dto, entity);
        return entity;
    }

    public void apply(OrganizationDto dto, Organization entity) {
        entity.setName(dto.getName());
        entity.setEnabled(dto.isEnabled());
        if (dto.getTimezone() != null) {
            entity.setTimezone(dto.getTimezone());
        }
        if (dto.getCountry() != null) {
            entity.setCountry(dto.getCountry());
        }
        entity.setMobileNumber(dto.getMobileNumber());
        if (dto.getCurrency() != null) {
            entity.setCurrency(dto.getCurrency());
        }
        if (dto.getDistanceUnit() != null) {
            entity.setDistanceUnit(dto.getDistanceUnit());
        }
    }

    public OrganizationSettingsDto toSettingsDto(Organization entity) {
        OrganizationSettingsDto dto = new OrganizationSettingsDto();
        dto.setName(entity.getName());
        dto.setCurrency(entity.getCurrency() != null ? entity.getCurrency() : "INR");
        dto.setDistanceUnit(entity.getDistanceUnit() != null ? entity.getDistanceUnit() : "km");
        return dto;
    }

    public void applySettings(OrganizationSettingsDto dto, Organization entity) {
        entity.setName(dto.getName().trim());
        if (dto.getCurrency() != null && !dto.getCurrency().isBlank()) {
            entity.setCurrency(dto.getCurrency().trim().toUpperCase());
        }
        if (dto.getDistanceUnit() != null && !dto.getDistanceUnit().isBlank()) {
            entity.setDistanceUnit(dto.getDistanceUnit().trim().toLowerCase());
        }
    }
}
