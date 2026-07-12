package com.transitops.mapper;

import com.transitops.dto.OrganizationDto;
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
    }
}
