package com.transitops.service;

import com.transitops.dao.MaintenanceLogDao;
import com.transitops.dao.VehicleDao;
import com.transitops.dao.customQuery.MaintenanceLogJpaQueries;
import com.transitops.dto.MaintenanceLogDto;
import com.transitops.dto.MaintenanceLogListFilterDto;
import com.transitops.entity.MaintenanceLog;
import com.transitops.entity.MaintenanceStatus;
import com.transitops.entity.Vehicle;
import com.transitops.entity.status.VehicleStatus;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.MaintenanceLogMapper;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional
public class MaintenanceLogService {

    private final MaintenanceLogDao maintenanceLogDao;
    private final MaintenanceLogJpaQueries maintenanceLogJpaQueries;
    private final MaintenanceLogMapper maintenanceLogMapper;
    private final VehicleService vehicleService;
    private final VehicleDao vehicleDao;

    @Transactional(readOnly = true)
    public MaintenanceLogDto get(String id, String organizationId) {
        return maintenanceLogMapper.toDto(findEntity(id, organizationId));
    }

    @Transactional(readOnly = true)
    public Page<MaintenanceLogDto> getList(MaintenanceLogListFilterDto filter, Pageable pageable) {
        if (!StringUtils.hasText(filter.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        return maintenanceLogJpaQueries.getList(filter, pageable).map(maintenanceLogMapper::toDto);
    }

    public MaintenanceLogDto create(MaintenanceLogDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        if (!StringUtils.hasText(dto.getVehicleId())) {
            throw new IllegalArgumentException("vehicleId is required");
        }
        if (dto.getStatus() == null) {
            dto.setStatus(MaintenanceStatus.OPEN);
        }

        Vehicle vehicle = vehicleService.findEntity(dto.getVehicleId(), dto.getOrganizationId());
        MaintenanceLog saved = maintenanceLogDao.save(maintenanceLogMapper.toEntity(dto, vehicle));

        if (saved.getStatus() == MaintenanceStatus.OPEN) {
            markVehicleInShop(vehicle);
        }

        return maintenanceLogMapper.toDto(findEntity(saved.getId(), dto.getOrganizationId()));
    }

    public MaintenanceLogDto update(String id, MaintenanceLogDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        MaintenanceLog entity = findEntity(id, dto.getOrganizationId());
        MaintenanceStatus previousStatus = entity.getStatus();

        Vehicle vehicle = vehicleService.findEntity(dto.getVehicleId(), dto.getOrganizationId());
        maintenanceLogMapper.apply(dto, entity, vehicle);

        if (entity.getStatus() == MaintenanceStatus.CLOSED && entity.getEndDate() == null) {
            entity.setEndDate(LocalDate.now());
        }

        MaintenanceLog saved = maintenanceLogDao.save(entity);
        applyVehicleStatusTransition(vehicle, previousStatus, saved.getStatus());

        return maintenanceLogMapper.toDto(findEntity(id, dto.getOrganizationId()));
    }

    public void delete(String id, String organizationId) {
        MaintenanceLog entity = findEntity(id, organizationId);
        Vehicle vehicle = entity.getVehicle();
        MaintenanceStatus status = entity.getStatus();

        maintenanceLogDao.deleteByIdAndOrganizationId(id, organizationId);

        if (status == MaintenanceStatus.OPEN && vehicle != null) {
            restoreVehicleIfIdle(vehicle);
        }
    }

    public MaintenanceLog findEntity(String id, String organizationId) {
        return maintenanceLogDao.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance log not found: " + id));
    }

    private void applyVehicleStatusTransition(
            Vehicle vehicle,
            MaintenanceStatus previousStatus,
            MaintenanceStatus newStatus
    ) {
        if (previousStatus == newStatus) {
            return;
        }
        if (newStatus == MaintenanceStatus.OPEN) {
            markVehicleInShop(vehicle);
        } else if (newStatus == MaintenanceStatus.CLOSED && previousStatus == MaintenanceStatus.OPEN) {
            restoreVehicleIfIdle(vehicle);
        }
    }

    private void markVehicleInShop(Vehicle vehicle) {
        if (vehicle.getStatus() != VehicleStatus.RETIRED) {
            vehicle.setStatus(VehicleStatus.IN_SHOP);
            vehicleDao.save(vehicle);
        }
    }

    private void restoreVehicleIfIdle(Vehicle vehicle) {
        if (vehicle.getStatus() == VehicleStatus.RETIRED) {
            return;
        }
        boolean hasOtherOpen = !maintenanceLogDao
                .findByOrganizationIdAndVehicle_IdAndStatus(
                        vehicle.getOrganizationId(),
                        vehicle.getId(),
                        MaintenanceStatus.OPEN
                )
                .isEmpty();
        if (!hasOtherOpen) {
            vehicle.setStatus(VehicleStatus.AVAILABLE);
            vehicleDao.save(vehicle);
        }
    }
}
