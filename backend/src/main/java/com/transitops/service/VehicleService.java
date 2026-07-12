package com.transitops.service;

import com.transitops.dao.VehicleDao;
import com.transitops.dto.VehicleCreateRequest;
import com.transitops.dto.VehicleDto;
import com.transitops.dto.VehicleUpdateRequest;
import com.transitops.entity.Vehicle;
import com.transitops.exception.DuplicateRegistrationException;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.VehicleMapper;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class VehicleService {

    private final VehicleDao vehicleDao;

    @Transactional
    public VehicleDto create(VehicleCreateRequest request, Long orgId, Long userId) {
        if (vehicleDao.existsByOrgIdAndRegistrationNumber(orgId, request.getRegistrationNumber())) {
            throw new DuplicateRegistrationException(request.getRegistrationNumber());
        }
        Vehicle saved = vehicleDao.save(VehicleMapper.toEntity(request, orgId, userId));
        return VehicleMapper.toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<VehicleDto> findAll(Long orgId) {
        return vehicleDao.findByOrgId(orgId).stream()
                .map(VehicleMapper::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public VehicleDto findById(Long id, Long orgId) {
        Vehicle vehicle = vehicleDao.findByIdAndOrgId(id, orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle", id));
        return VehicleMapper.toDto(vehicle);
    }

    @Transactional
    public VehicleDto update(Long id, VehicleUpdateRequest request, Long orgId) {
        Vehicle vehicle = vehicleDao.findByIdAndOrgId(id, orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle", id));

        if (request.getRegistrationNumber() != null
                && !request.getRegistrationNumber().equals(vehicle.getRegistrationNumber())
                && vehicleDao.existsByOrgIdAndRegistrationNumber(orgId, request.getRegistrationNumber())) {
            throw new DuplicateRegistrationException(request.getRegistrationNumber());
        }

        VehicleMapper.applyUpdate(vehicle, request);
        return VehicleMapper.toDto(vehicleDao.save(vehicle));
    }

    @Transactional
    public void delete(Long id, Long orgId) {
        if (vehicleDao.findByIdAndOrgId(id, orgId).isEmpty()) {
            throw new ResourceNotFoundException("Vehicle", id);
        }
        vehicleDao.deleteByIdAndOrgId(id, orgId);
    }
}
