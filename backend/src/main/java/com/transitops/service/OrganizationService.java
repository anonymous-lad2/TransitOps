package com.transitops.service;

import com.transitops.dao.OrganizationDao;
import com.transitops.dao.UserDao;
import com.transitops.dao.UserOrganizationDao;
import com.transitops.dao.customQuery.OrganizationJpaQueries;
import com.transitops.dto.OrganizationDto;
import com.transitops.dto.OrganizationListFilterDto;
import com.transitops.dto.OrganizationSettingsDto;
import com.transitops.entity.Organization;
import com.transitops.entity.User;
import com.transitops.entity.UserOrganization;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.OrganizationMapper;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional
public class OrganizationService {

    private final OrganizationDao organizationDao;
    private final OrganizationJpaQueries organizationJpaQueries;
    private final OrganizationMapper organizationMapper;
    private final UserDao userDao;
    private final UserOrganizationDao userOrganizationDao;

    @Transactional(readOnly = true)
    public OrganizationDto get(String id) {
        return organizationMapper.toDto(findEntity(id));
    }

    @Transactional(readOnly = true)
    public Page<OrganizationDto> getList(OrganizationListFilterDto filter, Pageable pageable) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof String userId) || !StringUtils.hasText(userId)) {
            return new PageImpl<>(List.of(), pageable, 0);
        }
        // Users only see organizations they belong to (not every org in the system)
        filter.setMemberUserId(userId);
        return organizationJpaQueries.getList(filter, pageable).map(organizationMapper::toDto);
    }

    public OrganizationDto create(OrganizationDto dto) {
        Organization entity = organizationMapper.toEntity(dto);
        Organization saved = organizationDao.save(entity);

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof String userId) {
            userDao.findById(userId).ifPresent(creator -> {
                UserOrganization membership = new UserOrganization();
                membership.setUser(creator);
                membership.setOrganization(saved);
                membership.setRole("admin");
                membership.setEnabled(true);
                userOrganizationDao.save(membership);
            });
        }

        return organizationMapper.toDto(organizationDao.save(saved));
    }

    public OrganizationDto update(String id, OrganizationDto dto) {
        Organization entity = findEntity(id);
        organizationMapper.apply(dto, entity);
        return organizationMapper.toDto(organizationDao.save(entity));
    }

    @Transactional(readOnly = true)
    public OrganizationSettingsDto getSettings(String id) {
        return organizationMapper.toSettingsDto(findEntity(id));
    }

    public OrganizationSettingsDto updateSettings(String id, OrganizationSettingsDto dto) {
        Organization entity = findEntity(id);
        organizationMapper.applySettings(dto, entity);
        return organizationMapper.toSettingsDto(organizationDao.save(entity));
    }

    public void delete(String id) {
        if (!organizationDao.existsById(id)) {
            throw new ResourceNotFoundException("Organization not found: " + id);
        }
        organizationDao.deleteById(id);
    }

    public Organization findEntity(String id) {
        return organizationDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + id));
    }
}
