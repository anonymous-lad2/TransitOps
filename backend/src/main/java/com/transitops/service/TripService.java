package com.transitops.service;

import com.transitops.dao.DriverDao;
import com.transitops.dao.TripDao;
import com.transitops.dao.VehicleDao;
import com.transitops.dao.customQuery.TripJpaQueries;
import com.transitops.dto.TripDto;
import com.transitops.dto.TripListFilterDto;
import com.transitops.entity.Driver;
import com.transitops.entity.DriverStatus;
import com.transitops.entity.Trip;
import com.transitops.entity.TripStatus;
import com.transitops.entity.Vehicle;
import com.transitops.entity.status.VehicleStatus;
import com.transitops.exception.ResourceNotFoundException;
import com.transitops.mapper.TripMapper;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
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
    private final VehicleDao vehicleDao;
    private final DriverDao driverDao;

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

        Vehicle vehicle = requireVehicle(dto.getVehicleId(), dto.getOrganizationId());
        Driver driver = requireDriver(dto.getDriverId(), dto.getOrganizationId());

        validateCargo(dto.getCargoWeight(), vehicle);
        boolean dispatching = dto.getStatus() == TripStatus.DISPATCHED;
        validateAssignable(vehicle, driver, dispatching);

        if (dispatching) {
            dto.setDispatchedAt(new Date());
            if (dto.getStartOdometer() == null) {
                dto.setStartOdometer(vehicle.getOdometer());
            }
        }

        Trip saved = tripDao.save(tripMapper.toEntity(dto, vehicle, driver));
        if (dispatching) {
            markOnTrip(vehicle, driver);
        }
        return tripMapper.toDto(findEntity(saved.getId(), dto.getOrganizationId()));
    }

    public TripDto update(String id, TripDto dto) {
        if (!StringUtils.hasText(dto.getOrganizationId())) {
            throw new IllegalArgumentException("organizationId is required");
        }
        Trip entity = findEntity(id, dto.getOrganizationId());
        TripStatus previous = entity.getStatus();
        TripStatus next = dto.getStatus() != null ? dto.getStatus() : previous;

        String vehicleId = StringUtils.hasText(dto.getVehicleId())
                ? dto.getVehicleId()
                : (entity.getVehicle() != null ? entity.getVehicle().getId() : null);
        String driverId = StringUtils.hasText(dto.getDriverId())
                ? dto.getDriverId()
                : (entity.getDriver() != null ? entity.getDriver().getId() : null);

        Vehicle vehicle = requireVehicle(vehicleId, dto.getOrganizationId());
        Driver driver = requireDriver(driverId, dto.getOrganizationId());

        BigDecimal cargo = dto.getCargoWeight() != null ? dto.getCargoWeight() : entity.getCargoWeight();
        validateCargo(cargo, vehicle);

        if (previous != next) {
            applyStatusTransition(entity, previous, next, vehicle, driver, dto);
        } else if (previous == TripStatus.DRAFT) {
            validateAssignable(vehicle, driver, false);
        }

        // Preserve transition timestamps if dto omitted them
        Date dispatchedAt = dto.getDispatchedAt() != null ? dto.getDispatchedAt() : entity.getDispatchedAt();
        Date completedAt = dto.getCompletedAt() != null ? dto.getCompletedAt() : entity.getCompletedAt();

        tripMapper.apply(dto, entity, vehicle, driver);
        entity.setStatus(next);
        entity.setDispatchedAt(dispatchedAt);
        entity.setCompletedAt(completedAt);
        tripDao.save(entity);
        return tripMapper.toDto(findEntity(id, dto.getOrganizationId()));
    }

    public void delete(String id, String organizationId) {
        Trip trip = findEntity(id, organizationId);
        if (trip.getStatus() == TripStatus.DISPATCHED) {
            restoreAvailable(trip.getVehicle(), trip.getDriver());
        }
        tripDao.deleteByIdAndOrganizationId(id, organizationId);
    }

    public Trip findEntity(String id, String organizationId) {
        return tripDao.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found: " + id));
    }

    private void applyStatusTransition(
            Trip entity,
            TripStatus previous,
            TripStatus next,
            Vehicle vehicle,
            Driver driver,
            TripDto dto
    ) {
        if (previous == TripStatus.DRAFT && next == TripStatus.DISPATCHED) {
            validateAssignable(vehicle, driver, true);
            entity.setDispatchedAt(new Date());
            if (entity.getStartOdometer() == null) {
                entity.setStartOdometer(
                        dto.getStartOdometer() != null ? dto.getStartOdometer() : vehicle.getOdometer()
                );
            }
            markOnTrip(vehicle, driver);
            return;
        }
        if (previous == TripStatus.DISPATCHED && next == TripStatus.COMPLETED) {
            entity.setCompletedAt(new Date());
            if (dto.getEndOdometer() != null) {
                vehicleService.updateOdometerIfHigher(
                        vehicle.getId(), entity.getOrganizationId(), dto.getEndOdometer()
                );
                BigDecimal start = dto.getStartOdometer() != null
                        ? dto.getStartOdometer()
                        : entity.getStartOdometer();
                if (dto.getActualDistance() == null && start != null) {
                    dto.setActualDistance(dto.getEndOdometer().subtract(start).max(BigDecimal.ZERO));
                }
            }
            restoreAvailable(vehicle, driver);
            return;
        }
        if (previous == TripStatus.DISPATCHED && next == TripStatus.CANCELLED) {
            restoreAvailable(vehicle, driver);
            return;
        }
        if (previous == TripStatus.DRAFT && next == TripStatus.CANCELLED) {
            return;
        }
        throw new IllegalArgumentException("Invalid trip transition: " + previous + " → " + next);
    }

    private void validateCargo(BigDecimal cargoWeight, Vehicle vehicle) {
        if (cargoWeight == null || vehicle.getMaxLoadCapacity() == null) {
            return;
        }
        if (cargoWeight.compareTo(vehicle.getMaxLoadCapacity()) > 0) {
            throw new IllegalArgumentException(
                    "Cargo weight " + cargoWeight + " kg exceeds vehicle capacity "
                            + vehicle.getMaxLoadCapacity() + " kg"
            );
        }
    }

    private void validateAssignable(Vehicle vehicle, Driver driver, boolean forDispatch) {
        if (vehicle.getStatus() == VehicleStatus.RETIRED || vehicle.getStatus() == VehicleStatus.IN_SHOP) {
            throw new IllegalArgumentException(
                    "Vehicle is " + vehicle.getStatus() + " and cannot be assigned to a trip"
            );
        }
        if (forDispatch) {
            if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
                throw new IllegalArgumentException("Only Available vehicles can be dispatched");
            }
        } else if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw new IllegalArgumentException("Only Available vehicles can be assigned to a draft trip");
        }

        if (driver.getStatus() == DriverStatus.SUSPENDED) {
            throw new IllegalArgumentException("Suspended drivers cannot be assigned to trips");
        }
        if (driver.getLicenseExpiryDate() != null && driver.getLicenseExpiryDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Driver license is expired");
        }
        if (forDispatch) {
            if (driver.getStatus() != DriverStatus.AVAILABLE) {
                throw new IllegalArgumentException("Only Available drivers can be dispatched");
            }
        } else if (driver.getStatus() != DriverStatus.AVAILABLE) {
            throw new IllegalArgumentException("Only Available drivers can be assigned to a draft trip");
        }
    }

    private void markOnTrip(Vehicle vehicle, Driver driver) {
        vehicle.setStatus(VehicleStatus.ON_TRIP);
        driver.setStatus(DriverStatus.ON_TRIP);
        vehicleDao.save(vehicle);
        driverDao.save(driver);
    }

    private void restoreAvailable(Vehicle vehicle, Driver driver) {
        if (vehicle != null && vehicle.getStatus() != VehicleStatus.RETIRED
                && vehicle.getStatus() != VehicleStatus.IN_SHOP) {
            vehicle.setStatus(VehicleStatus.AVAILABLE);
            vehicleDao.save(vehicle);
        }
        if (driver != null && driver.getStatus() != DriverStatus.SUSPENDED) {
            driver.setStatus(DriverStatus.AVAILABLE);
            driverDao.save(driver);
        }
    }

    private Vehicle requireVehicle(String vehicleId, String organizationId) {
        if (!StringUtils.hasText(vehicleId)) {
            throw new IllegalArgumentException("vehicleId is required");
        }
        return vehicleService.findEntity(vehicleId, organizationId);
    }

    private Driver requireDriver(String driverId, String organizationId) {
        if (!StringUtils.hasText(driverId)) {
            throw new IllegalArgumentException("driverId is required");
        }
        return driverService.findEntity(driverId, organizationId);
    }
}
