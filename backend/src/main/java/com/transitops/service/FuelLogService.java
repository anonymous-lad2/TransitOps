package com.transitops.service;

import com.transitops.dao.FuelLogDao;
import com.transitops.dao.customQuery.FuelLogJpaQueries;
import com.transitops.dto.FuelLogDto;
import com.transitops.dto.FuelLogListFilterDto;
import com.transitops.entity.FuelLog;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.FuelLogMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional
public class FuelLogService {

    private static final BigDecimal COST_TOLERANCE = new BigDecimal("0.01");

    private final FuelLogDao fuelLogDao;
    private final FuelLogJpaQueries fuelLogJpaQueries;
    private final FuelLogMapper fuelLogMapper;
    private final VehicleService vehicleService;

    @Transactional(readOnly = true)
    public FuelLogDto get(String id, String organizationId) {
        return fuelLogMapper.toDto(findEntity(id, organizationId));
    }

    @Transactional(readOnly = true)
    public Page<FuelLogDto> getList(FuelLogListFilterDto filter, Pageable pageable) {
        if (!StringUtils.hasText(filter.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        return fuelLogJpaQueries.getList(filter, pageable).map(fuelLogMapper::toDto);
    }

    public FuelLogDto create(FuelLogDto dto) {
        validateDto(dto);
        normalizeCosts(dto);
        vehicleService.findEntity(dto.getVehicleId(), dto.getOrganizationId());

        FuelLog saved = fuelLogDao.save(fuelLogMapper.toEntity(dto));
        vehicleService.updateOdometerIfHigher(
                dto.getVehicleId(), dto.getOrganizationId(), dto.getOdometerReading());
        return fuelLogMapper.toDto(saved);
    }

    public FuelLogDto update(String id, FuelLogDto dto) {
        validateDto(dto);
        normalizeCosts(dto);
        FuelLog entity = findEntity(id, dto.getOrganizationId());
        vehicleService.findEntity(dto.getVehicleId(), dto.getOrganizationId());

        fuelLogMapper.apply(dto, entity);
        FuelLog saved = fuelLogDao.save(entity);
        vehicleService.updateOdometerIfHigher(
                dto.getVehicleId(), dto.getOrganizationId(), dto.getOdometerReading());
        return fuelLogMapper.toDto(saved);
    }

    public void delete(String id, String organizationId) {
        if (fuelLogDao.findByIdAndOrganizationId(id, organizationId).isEmpty()) {
            throw new ResourceNotFoundException("Fuel log not found: " + id);
        }
        fuelLogDao.deleteByIdAndOrganizationId(id, organizationId);
    }

    public FuelLog findEntity(String id, String organizationId) {
        return fuelLogDao.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Fuel log not found: " + id));
    }

    private void validateDto(FuelLogDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        if (!StringUtils.hasText(dto.getVehicleId())) {
            throw new IllegalArgumentException("vehicleId is required");
        }
        if (dto.getFuelDate() == null) {
            throw new IllegalArgumentException("fuelDate is required");
        }
        if (dto.getLiters() == null || dto.getLiters().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("liters must be greater than zero");
        }
        if (dto.getTotalCost() == null || dto.getTotalCost().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("totalCost is required");
        }
        validateCostConsistency(dto);
    }

    private void normalizeCosts(FuelLogDto dto) {
        if (dto.getCostPerLiter() != null && dto.getTotalCost() == null) {
            dto.setTotalCost(dto.getCostPerLiter()
                    .multiply(dto.getLiters())
                    .setScale(2, RoundingMode.HALF_UP));
        }
    }

    private void validateCostConsistency(FuelLogDto dto) {
        if (dto.getCostPerLiter() == null || dto.getTotalCost() == null) {
            return;
        }
        BigDecimal expected = dto.getCostPerLiter()
                .multiply(dto.getLiters())
                .setScale(2, RoundingMode.HALF_UP);
        if (expected.subtract(dto.getTotalCost()).abs().compareTo(COST_TOLERANCE) > 0) {
            throw new IllegalArgumentException(
                    "totalCost must equal liters × costPerLiter (expected " + expected + ")"
            );
        }
    }

}
