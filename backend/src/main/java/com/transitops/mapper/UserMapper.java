package com.transitops.mapper;

import com.transitops.dto.UserDto;
import com.transitops.dto.UserOrganizationDto;
import com.transitops.entity.User;
import com.transitops.entity.UserOrganization;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserDto toDto(User entity) {
        if (entity == null) {
            return null;
        }
        UserDto dto = new UserDto();
        dto.setId(entity.getId());
        dto.setDateCreated(entity.getDateCreated());
        dto.setLastUpdated(entity.getLastUpdated());
        dto.setFirstName(entity.getFirstName());
        dto.setLastName(entity.getLastName());
        dto.setEmail(entity.getEmail());
        dto.setPhone(entity.getPhone());
        dto.setEnabled(entity.isEnabled());
        dto.setPassword(null);
        dto.setMemberships(toMembershipDtos(entity.getMemberships()));
        return dto;
    }

    public User toEntity(UserDto dto, String passwordHash) {
        User entity = new User();
        apply(dto, entity);
        entity.setPasswordHash(passwordHash);
        return entity;
    }

    public void apply(UserDto dto, User entity) {
        entity.setFirstName(dto.getFirstName());
        entity.setLastName(dto.getLastName());
        entity.setEmail(dto.getEmail().trim().toLowerCase());
        entity.setPhone(dto.getPhone());
        entity.setEnabled(dto.isEnabled());
    }

    private Set<UserOrganizationDto> toMembershipDtos(Set<UserOrganization> memberships) {
        if (memberships == null || memberships.isEmpty()) {
            return new LinkedHashSet<>();
        }
        return memberships.stream().map(this::toMembershipDto).collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private UserOrganizationDto toMembershipDto(UserOrganization membership) {
        UserOrganizationDto dto = new UserOrganizationDto();
        dto.setId(membership.getId());
        dto.setDateCreated(membership.getDateCreated());
        dto.setLastUpdated(membership.getLastUpdated());
        dto.setEnabled(membership.isEnabled());
        dto.setRole(membership.getRole());
        if (membership.getUser() != null) {
            dto.setUserId(membership.getUser().getId());
            dto.setUserEmail(membership.getUser().getEmail());
            String fullName = membership.getUser().getFirstName();
            if (membership.getUser().getLastName() != null && !membership.getUser().getLastName().isBlank()) {
                fullName = fullName + " " + membership.getUser().getLastName();
            }
            dto.setUserFullName(fullName);
        }
        if (membership.getOrganization() != null) {
            dto.setOrganizationId(membership.getOrganization().getId());
            dto.setOrganizationName(membership.getOrganization().getName());
        }
        return dto;
    }
}
