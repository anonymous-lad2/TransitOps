package com.transitops.service;

import com.transitops.dao.DriverDao;
import com.transitops.dao.customQuery.DriverJpaQueries;
import com.transitops.dto.DriverDto;
import com.transitops.dto.DriverListFilterDto;
import com.transitops.entity.Driver;
import com.transitops.entity.DriverStatus;
import com.transitops.exception.DuplicateLicenseException;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.DriverMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional
public class DriverService {

    private final DriverDao driverDao;
    private final DriverJpaQueries driverJpaQueries;
    private final DriverMapper driverMapper;

    @Transactional(readOnly = true)
    public DriverDto get(String id, String organizationId) {
        return driverMapper.toDto(findEntity(id, organizationId));
    }

    @Transactional(readOnly = true)
    public Page<DriverDto> getList(DriverListFilterDto filter, Pageable pageable) {
        if (!StringUtils.hasText(filter.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        return driverJpaQueries.getList(filter, pageable).map(driverMapper::toDto);
    }

    public DriverDto create(DriverDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        if (driverDao.existsByOrganizationIdAndLicenseNumber(
                dto.getOrganizationId(), dto.getLicenseNumber())) {
            throw new DuplicateLicenseException(dto.getLicenseNumber());
        }
        if (dto.getStatus() == null) {
            dto.setStatus(DriverStatus.AVAILABLE);
        }
        Driver saved = driverDao.save(driverMapper.toEntity(dto));
        return driverMapper.toDto(saved);
    }

    public DriverDto update(String id, DriverDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        Driver entity = findEntity(id, dto.getOrganizationId());

        if (!entity.getLicenseNumber().equals(dto.getLicenseNumber())
                && driverDao.existsByOrganizationIdAndLicenseNumber(
                        dto.getOrganizationId(), dto.getLicenseNumber())) {
            throw new DuplicateLicenseException(dto.getLicenseNumber());
        }

        driverMapper.apply(dto, entity);
        return driverMapper.toDto(driverDao.save(entity));
    }

    public void delete(String id, String organizationId) {
        if (driverDao.findByIdAndOrganizationId(id, organizationId).isEmpty()) {
            throw new ResourceNotFoundException("Driver not found: " + id);
        }
        driverDao.deleteByIdAndOrganizationId(id, organizationId);
    }

    public Driver findEntity(String id, String organizationId) {
        return driverDao.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver not found: " + id));
    }
}
