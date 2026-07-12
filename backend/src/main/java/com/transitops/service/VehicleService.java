package com.transitops.service;

import com.transitops.dao.VehicleDao;
import com.transitops.dao.customQuery.VehicleJpaQueries;
import com.transitops.dto.VehicleDto;
import com.transitops.dto.VehicleListFilterDto;
import com.transitops.entity.Vehicle;
<<<<<<< HEAD
import com.transitops.entity.VehicleStatus;
=======
import com.transitops.entity.status.VehicleStatus;
>>>>>>> origin/dev-uat
import com.transitops.exception.DuplicateRegistrationException;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.VehicleMapper;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional
public class VehicleService {

    private final VehicleDao vehicleDao;
    private final VehicleJpaQueries vehicleJpaQueries;
    private final VehicleMapper vehicleMapper;

    @Transactional(readOnly = true)
    public VehicleDto get(String id, String organizationId) {
        return vehicleMapper.toDto(findEntity(id, organizationId));
    }

    @Transactional(readOnly = true)
    public Page<VehicleDto> getList(VehicleListFilterDto filter, Pageable pageable) {
        if (!StringUtils.hasText(filter.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        return vehicleJpaQueries.getList(filter, pageable).map(vehicleMapper::toDto);
    }

    public VehicleDto create(VehicleDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        if (vehicleDao.existsByOrganizationIdAndRegistrationNumber(
                dto.getOrganizationId(), dto.getRegistrationNumber())) {
            throw new DuplicateRegistrationException(dto.getRegistrationNumber());
        }
        if (dto.getStatus() == null) {
            dto.setStatus(VehicleStatus.AVAILABLE);
        }
        Vehicle saved = vehicleDao.save(vehicleMapper.toEntity(dto));
        return vehicleMapper.toDto(saved);
    }

    public VehicleDto update(String id, VehicleDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        Vehicle entity = findEntity(id, dto.getOrganizationId());

        if (!entity.getRegistrationNumber().equals(dto.getRegistrationNumber())
                && vehicleDao.existsByOrganizationIdAndRegistrationNumber(
                        dto.getOrganizationId(), dto.getRegistrationNumber())) {
            throw new DuplicateRegistrationException(dto.getRegistrationNumber());
        }

        vehicleMapper.apply(dto, entity);
        return vehicleMapper.toDto(vehicleDao.save(entity));
    }

    public void delete(String id, String organizationId) {
        if (vehicleDao.findByIdAndOrganizationId(id, organizationId).isEmpty()) {
            throw new ResourceNotFoundException("Vehicle not found: " + id);
        }
        vehicleDao.deleteByIdAndOrganizationId(id, organizationId);
    }

    public Vehicle findEntity(String id, String organizationId) {
        return vehicleDao.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found: " + id));
    }

    public void updateOdometerIfHigher(String vehicleId, String organizationId, BigDecimal odometerReading) {
        if (odometerReading == null) {
            return;
        }
        Vehicle vehicle = findEntity(vehicleId, organizationId);
        BigDecimal current = vehicle.getOdometer() != null ? vehicle.getOdometer() : BigDecimal.ZERO;
        if (odometerReading.compareTo(current) > 0) {
            vehicle.setOdometer(odometerReading);
            vehicleDao.save(vehicle);
        }
    }
}
