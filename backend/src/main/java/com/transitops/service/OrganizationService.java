package com.transitops.service;

import com.transitops.dao.OrganizationDao;
import com.transitops.dao.customQuery.OrganizationJpaQueries;
import com.transitops.dto.OrganizationDto;
import com.transitops.dto.OrganizationListFilterDto;
import com.transitops.entity.Organization;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.OrganizationMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class OrganizationService {

    private final OrganizationDao organizationDao;
    private final OrganizationJpaQueries organizationJpaQueries;
    private final OrganizationMapper organizationMapper;

    @Transactional(readOnly = true)
    public OrganizationDto get(String id) {
        return organizationMapper.toDto(findEntity(id));
    }

    @Transactional(readOnly = true)
    public Page<OrganizationDto> getList(OrganizationListFilterDto filter, Pageable pageable) {
        return organizationJpaQueries.getList(filter, pageable).map(organizationMapper::toDto);
    }

    public OrganizationDto create(OrganizationDto dto) {
        Organization entity = organizationMapper.toEntity(dto);
        return organizationMapper.toDto(organizationDao.save(entity));
    }

    public OrganizationDto update(String id, OrganizationDto dto) {
        Organization entity = findEntity(id);
        organizationMapper.apply(dto, entity);
        return organizationMapper.toDto(organizationDao.save(entity));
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
