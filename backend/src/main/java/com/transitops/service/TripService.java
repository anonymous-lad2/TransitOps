package com.transitops.service;

import com.transitops.dao.TripDao;
import com.transitops.dao.customQuery.TripJpaQueries;
import com.transitops.dto.TripDto;
import com.transitops.dto.TripListFilterDto;
import com.transitops.entity.Driver;
import com.transitops.entity.Trip;
import com.transitops.entity.TripStatus;
import com.transitops.entity.Vehicle;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.TripMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional
public class TripService {

    private final TripDao tripDao;
    private final TripJpaQueries tripJpaQueries;
    private final TripMapper tripMapper;
    private final VehicleService vehicleService;
    private final DriverService driverService;

    @Transactional(readOnly = true)
    public TripDto get(String id, String organizationId) {
        return tripMapper.toDto(findEntity(id, organizationId));
    }

    @Transactional(readOnly = true)
    public Page<TripDto> getList(TripListFilterDto filter, Pageable pageable) {
        if (!StringUtils.hasText(filter.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        return tripJpaQueries.getList(filter, pageable).map(tripMapper::toDto);
    }

    public TripDto create(TripDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        if (dto.getStatus() == null) {
            dto.setStatus(TripStatus.DRAFT);
        }

        Vehicle vehicle = resolveVehicle(dto.getVehicleId(), dto.getOrganizationId());
        Driver driver = resolveDriver(dto.getDriverId(), dto.getOrganizationId());

        Trip saved = tripDao.save(tripMapper.toEntity(dto, vehicle, driver));
        return tripMapper.toDto(findEntity(saved.getId(), dto.getOrganizationId()));
    }

    public TripDto update(String id, TripDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        Trip entity = findEntity(id, dto.getOrganizationId());

        Vehicle vehicle = resolveVehicle(dto.getVehicleId(), dto.getOrganizationId());
        Driver driver = resolveDriver(dto.getDriverId(), dto.getOrganizationId());

        tripMapper.apply(dto, entity, vehicle, driver);
        tripDao.save(entity);
        return tripMapper.toDto(findEntity(id, dto.getOrganizationId()));
    }

    public void delete(String id, String organizationId) {
        if (tripDao.findByIdAndOrganizationId(id, organizationId).isEmpty()) {
            throw new ResourceNotFoundException("Trip not found: " + id);
        }
        tripDao.deleteByIdAndOrganizationId(id, organizationId);
    }

    public Trip findEntity(String id, String organizationId) {
        return tripDao.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found: " + id));
    }

    private Vehicle resolveVehicle(String vehicleId, String organizationId) {
        if (!StringUtils.hasText(vehicleId)) {
            return null;
        }
        return vehicleService.findEntity(vehicleId, organizationId);
    }

    private Driver resolveDriver(String driverId, String organizationId) {
        if (!StringUtils.hasText(driverId)) {
            return null;
        }
        return driverService.findEntity(driverId, organizationId);
    }
}
